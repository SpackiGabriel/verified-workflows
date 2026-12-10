# Formal verification

The model explores a single logical transfer intent under three independently configured failure modes. The two protocol variants share the same state machine, so each scenario changes the same underlying operations rather than comparing unrelated examples.

## Run

Requirements: Python 3.10+ and Docker with Linux containers, plus network access for the first invocation.

```sh
python3 models/check.py
```

The runner downloads the official TLA+ tools 1.7.4 release (TLC 2.19), validates its SHA-256 against the pinned release artifact, and uses a digest-pinned Eclipse Temurin Java 17 container. It needs no global Java installation. For an existing verified jar, pass `--jar /path/to/tla2tools.jar` or set `TLA2TOOLS_JAR`. On a Linux CI runner, the same command executes all checks; no interactive services are required.

To run just one scenario, use `python3 models/check.py --scenario lost-response` (or `race`, `crash`). Partial runs update their raw logs and configurations only; the full run regenerates the site projection and canonical source copy.

## What the model checks

| Scenario | Vulnerable transition | Corrected transition | Vulnerable checker target |
| --- | --- | --- | --- |
| Concurrent execution | Both API and worker read the same eligible intent without an atomic claim and submit distinct keys. | API records the intent, only the worker executes, and duplicate confirmation returns the existing intent. | SingleEffect; supplemental SingleLedger |
| Lost response | Provider applies a transfer, response is lost, and recovery chooses a different request key. | Recovery retains the unresolved status and retries the original durable key. The provider returns the existing effect. | SingleEffect |
| Crash before local completion | The provider commits, the worker crashes before the local transaction, and recovery submits a different key. | Recovery reuses the original durable key. Ledger entry and completion commit together, and a completed intent cannot be claimed again. | SingleEffect |

The vulnerable checks intentionally target the eventual externally visible duplicate, even if another invariant fails earlier. The supplemental race check independently targets two local ledger entries; its raw trace is included in the machine-readable summary. The corrected checks evaluate all eight predicates in `Safety`:

- `TypeOK`: the model remains within the declared finite types.
- `SingleEffect`: no more than one external transfer for the intent.
- `SingleLedger`: no more than one local ledger entry.
- `SafeUnknown`: after a lost response or crash, the durable intent key matches the unresolved provider effect and recovery never replaces that key.
- `ConsistentCompletion`: completed implies exactly one transfer and one ledger entry.
- `ProviderDedup`: the effect count equals the number of unique provider keys.
- `DurableKey`: the corrected protocol persists its key before sending and uses it for each attempt.
- `WorkerOnly`: the corrected API never submits a provider request.

The runner checks the corrected variants twice per scenario. First, TLC exhausts the reachable state graph under the declared finite configuration and checks `Safety`. Second, it checks the deliberately negated `NoRecoveryWitness` predicate. A counterexample to that predicate is a successful reachability witness, not a violation of safety. It demonstrates completion after duplicate confirmation, after response loss and retry, or after crash recovery and an attempted reclaim of the completed intent, respectively. Every state of each witness is also checked against the four site invariants by the trace adapter.

## Bound and assumptions

The configured model has one logical intent, one API actor, one worker actor, at most two sends per actor, and at most one injected fault per scenario. The race has independent interleavings; the loss and crash are isolated from the race and from one another. Within those finite configurations TLC performs explicit-state search to exhaustion for corrected safety checks (there is no arbitrary search-depth cutoff). A witness check stops after finding a reachable target. Deadlock checking is disabled because a terminal completed state intentionally has no enabled work after its optional replay.

The provider atomically binds a key to an effect and retains the binding throughout the execution. A distinct key can cause a distinct transfer. The corrected API records the intent and its key together, and worker claim, provider acceptance, and local completion are separate atomic model transitions. The corrected database completion represents a transaction with a uniqueness constraint; subsequent claims of a completed intent are no-ops. Both crash and response-loss scenarios retry a request; the provider returns the already accepted effect when the original key is retained. The model's UNKNOWN status and uncertain flag represent the unresolved outcome from the recovery observer's perspective; a crashed process may leave its database row running or pending. READY abstracts eligibility, even when the vulnerable database row is called pending.

This model does not establish production correctness or liveness under arbitrary failures. It does not model multiple intents, multiple worker instances, database isolation levels, provider key expiry, partial provider failures, webhooks, or a crash during provider acceptance. The transaction and provider deduplication contracts must be enforced by the implementation. The witness demonstrates a possible recovery path, not that all executions eventually complete.

## Evidence

- `Workflow.tla`: canonical executable TLA+ model.
- `evidence/*.cfg`: exact TLC configurations.
- `evidence/*.log`: unedited checker stdout/stderr, including raw counterexamples and completed safety search statistics.
- `../site/evidence/formal.json`: generated trace projection. Each run distinguishes an actual counterexample from a successful reachability witness; the summary includes the separate exhaustive safety checks, bounds, and artifact hashes.
- `../site/evidence/spec.txt`: byte-for-byte copy of the canonical specification.

Raw logs contain runtime-dependent values (timestamps, process IDs, and TLC's random fingerprint seed). Regeneration can change those logs and may select an equivalent shortest witness; the expected invariants, successful exhaustive checks, and witness postconditions are enforced by the runner.

References: [TLC command line](https://docs.tlapl.us/using:tlc:start), [TLA+ model configuration](https://www.docs.tlapl.us/using:tlc:config_file), [Quint model checker documentation](https://quint.sh/docs/model-checkers), and [Quint property checking](https://quint.sh/docs/checking-properties).
