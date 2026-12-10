"""Confirm the committed site projection is derived from the raw checker output."""
import hashlib
import json
from pathlib import Path
import runpy

root = Path(__file__).resolve().parents[1]
data = json.loads((root / "site/evidence/formal.json").read_text())
checker = runpy.run_path(str(root / "models/check.py"))
assert hashlib.sha256((root / "models/Workflow.tla").read_bytes()).hexdigest() == data["summary"]["modelSha256"]
assert (root / "models/Workflow.tla").read_bytes() == (root / "site/evidence/spec.txt").read_bytes()
for run in data["runs"]:
    assert checker["parse_trace"]((root / run["rawLog"]).read_text()) == run["steps"], run["rawLog"]
for check in data["summary"]["checks"]:
    assert check["exitCode"] == 0 and check["statesLeftOnQueue"] == 0
    assert "Model checking completed. No error has been found." in (root / check["rawLog"]).read_text()
print("Formal evidence verified against raw TLC output, canonical model hash, and completed safety searches.")
