#!/usr/bin/env python3
"""Run TLC and normalize its actual printed counterexamples to site evidence."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "models"
RAW = MODELS / "evidence"
SITE = ROOT / "site" / "evidence" / "formal.json"
VERSION = "1.7.4"
JAR_URL = f"https://github.com/tlaplus/tlaplus/releases/download/v{VERSION}/tla2tools.jar"
JAR_SHA256 = "936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88"
IMAGE = "eclipse-temurin:17-jre@sha256:710c41adfe43db895d5cdc41b78f2b0764223c33c6042a990e4522c317097754"
SCENARIOS = {"race": "SingleEffect", "lost-response": "SingleEffect", "crash": "SingleEffect"}
MAX_ATTEMPTS = 2


def check(scenario: str, corrected: bool, invariant: str, name: str, jar: Path) -> dict:
    with tempfile.TemporaryDirectory(prefix="verified-tlc-") as directory:
        work = Path(directory)
        (work / "Workflow.tla").write_bytes((MODELS / "Workflow.tla").read_bytes())
        config = (
            'CONSTANTS\n'
            f'  Corrected = {"TRUE" if corrected else "FALSE"}\n'
            f'  Scenario = "{scenario}"\n'
            f'  MaxAttempts = {MAX_ATTEMPTS}\n'
            'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\n'
            f'INVARIANT {invariant}\n'
        )
        (work / "Workflow.cfg").write_text(config)
        cmd = [
            "docker", "run", "--rm", "-v", f"{work}:/work", "-v",
            f"{jar.parent}:/tools:ro", "-w", "/work", IMAGE,
            "java", "-XX:+UseParallelGC", "-Xmx512m", "-jar", f"/tools/{jar.name}",
            "-workers", "1", "-config", "Workflow.cfg", "Workflow.tla"
        ]
        proc = subprocess.run(cmd, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        log = proc.stdout
        (RAW / f"{name}.cfg").write_text(config)
        (RAW / f"{name}.log").write_text(log)
        expected_violation = invariant != "Safety"
        if expected_violation:
            if proc.returncode == 0 or f"Invariant {invariant} is violated." not in log:
                raise RuntimeError(f"{name}: expected {invariant} violation; exit {proc.returncode}\n{log}")
        elif proc.returncode != 0 or "Model checking completed. No error has been found." not in log:
            raise RuntimeError(f"{name}: safety check failed; exit {proc.returncode}\n{log}")
        stats = re.search(r"([\d,]+) states generated, ([\d,]+) distinct states found, ([\d,]+) states left on queue", log)
        depth = re.search(r"The depth of the complete state graph search is (\d+)", log)
        print(f"{name}: {'counterexample' if expected_violation else 'safety holds'}, {stats.group(2) if stats else '?'} distinct states", flush=True)
        return {
            "rawLog": f"models/evidence/{name}.log",
            "configuration": f"models/evidence/{name}.cfg",
            "exitCode": proc.returncode,
            "checkedInvariant": invariant,
            "generatedStates": int(stats.group(1).replace(",", "")) if stats else None,
            "distinctStates": int(stats.group(2).replace(",", "")) if stats else None,
            "statesLeftOnQueue": int(stats.group(3).replace(",", "")) if stats else None,
            "depth": int(depth.group(1)) if depth else None,
            "steps": parse_trace(log) if expected_violation else [],
        }


def parse_trace(log: str) -> list[dict]:
    # TLC 1.7.4 prints full records in its counterexample. Preserve the raw log
    # alongside this projection and fail closed if any expected field is absent.
    chunks = re.split(r"(?m)^State \d+: ", log)[1:]
    if not chunks:
        raise ValueError("No states in TLC counterexample")
    steps = []
    for chunk in chunks:
        def string(field: str) -> str:
            match = re.search(rf'\b{field}\s*\|->\s*"([^"]*)"', chunk)
            if not match:
                raise ValueError(f"Missing string field {field} in {chunk}")
            return match.group(1)
        def integer(field: str) -> int:
            match = re.search(rf"\b{field}\s*\|->\s*(\d+)", chunk)
            if not match:
                raise ValueError(f"Missing integer field {field}")
            return int(match.group(1))
        def boolean(field: str) -> bool:
            match = re.search(rf"\b{field}\s*\|->\s*(TRUE|FALSE)", chunk)
            if not match:
                raise ValueError(f"Missing Boolean field {field}")
            return match.group(1) == "TRUE"
        def record(field: str, value_pattern: str) -> dict:
            match = re.search(rf"\b{field}\s*\|->\s*\[(.*?)\]", chunk, re.S)
            if not match:
                raise ValueError(f"Missing record field {field}")
            entries = dict(re.findall(rf'("?API"?|"?Worker"?)\s*\|->\s*({value_pattern})', match.group(1)))
            if len(entries) != 2:
                raise ValueError(f"Unexpected actor map {match.group(1)}")
            return {k.strip('"'): v.strip('"') for k, v in entries.items()}

        key_match = re.search(r"\bproviderKeys\s*\|->\s*\{([^}]*)\}", chunk)
        if not key_match:
            raise ValueError("Missing providerKeys")
        provider_keys = [int(x.strip()) for x in key_match.group(1).split(",") if x.strip()]
        state = {
            "status": string("status"),
            "transfers": integer("transfers"),
            "ledger": integer("ledger"),
            "intentKey": integer("intentKey"),
            "providerKeys": provider_keys,
            "phase": record("phase", r'"[^"]*"'),
            "attempts": {k: int(v) for k, v in record("attempts", r"\d+").items()},
            "requestKeys": {k: int(v) for k, v in record("keys", r"\d+").items()},
            "responseLost": boolean("lost"),
            "uncertain": boolean("uncertain"),
            "uncertainKey": integer("uncertainKey"),
            "crashed": boolean("crashed"),
            "duplicateConfirmation": boolean("duplicate"),
            "completionReplayed": boolean("replayed"),
            "unsafeRetry": boolean("unsafeRetry"),
        }
        steps.append({
            "action": string("action"),
            "actor": string("actor"),
            "state": state,
            "invariants": {
                "singleEffect": state["transfers"] <= 1,
                "singleLedger": state["ledger"] <= 1,
                "safeUnknown": (
                    not state["unsafeRetry"]
                    and (not state["uncertain"] or
                         (state["intentKey"] != 0 and state["uncertainKey"] == state["intentKey"]
                          and set(state["providerKeys"]) <= {state["intentKey"]}))
                    and (not (state["responseLost"] or state["crashed"]) or state["attempts"]["Worker"] != 2
                         or state["requestKeys"]["Worker"] == state["uncertainKey"])
                ),
                "consistentCompletion": state["status"] != "COMPLETED" or (state["transfers"] == 1 and state["ledger"] == 1),
            },
        })
    return steps


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--jar", type=Path, default=Path(os.environ.get("TLA2TOOLS_JAR", Path.home() / ".cache" / "verified-workflows" / "tla2tools.jar")))
    parser.add_argument("--scenario", choices=SCENARIOS)
    args = parser.parse_args()
    jar = args.jar.resolve()
    if not jar.exists():
        jar.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(JAR_URL, jar)
    if hashlib.sha256(jar.read_bytes()).hexdigest() != JAR_SHA256:
        raise RuntimeError(f"Unexpected TLC jar checksum: {jar}")
    RAW.mkdir(parents=True, exist_ok=True)
    runs = []
    checks = []
    supplemental_checks = []
    for scenario, violated in SCENARIOS.items():
        if args.scenario and args.scenario != scenario:
            continue
        broken = check(scenario, False, violated, f"{scenario}-vulnerable", jar)
        runs.append({"scenario": scenario, "protocol": "vulnerable", "source": "model-check", "traceKind": "counterexample",
                     "outcome": f"{violated} violated", **broken})
        if scenario == "race":
            duplicate_ledger = check(scenario, False, "SingleLedger", "race-vulnerable-ledger", jar)
            supplemental_checks.append({"scenario": scenario, "protocol": "vulnerable",
                                        "source": "model-check", "traceKind": "counterexample",
                                        "outcome": "SingleLedger violated independently", **duplicate_ledger})
        safe = check(scenario, True, "Safety", f"{scenario}-corrected-safety", jar)
        checks.append({"scenario": scenario, **safe, "outcome": "All reachable states satisfy Safety"})
        witness = check(scenario, True, "NoRecoveryWitness", f"{scenario}-corrected-witness", jar)
        if not all(all(step["invariants"].values()) for step in witness["steps"]):
            raise RuntimeError(f"{scenario}: corrected witness violated safety")
        runs.append({"scenario": scenario, "protocol": "corrected", "source": "model-check", "traceKind": "reachability-witness",
                     "outcome": "Safety holds; recovery witness reaches completion", **witness,
                     "safetyCheck": safe["rawLog"]})
    if not args.scenario:
        SITE.parent.mkdir(parents=True, exist_ok=True)
        (SITE.parent / "spec.txt").write_bytes((MODELS / "Workflow.tla").read_bytes())
        SITE.write_text(json.dumps({
            "kind": "model-check", "runs": runs,
            "summary": {
                "checker": f"TLC 2.19 (TLA+ tools {VERSION})",
                "invariants": ["TypeOK", "SingleEffect", "SingleLedger", "SafeUnknown",
                               "ConsistentCompletion", "ProviderDedup", "DurableKey", "WorkerOnly"],
                "bound": {"logicalIntents": 1, "executors": 2, "maxAttemptsPerExecutor": MAX_ATTEMPTS, "maxFaultsPerScenario": 1},
                "checks": checks, "jarSha256": hashlib.sha256(jar.read_bytes()).hexdigest(),
                "supplementalChecks": supplemental_checks,
                "modelSha256": hashlib.sha256((MODELS / "Workflow.tla").read_bytes()).hexdigest(),
            },
        }, indent=2) + "\n")


if __name__ == "__main__":
    main()
