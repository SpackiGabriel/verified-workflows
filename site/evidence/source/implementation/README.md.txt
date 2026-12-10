# PostgreSQL integration experiments

This experiment executes a small transfer workflow against PostgreSQL 17.
A fake provider persists its effects in a separate transaction and implements
idempotency by request key. Application transactions cannot roll back those
effects.

## Reproduce

Requirements: Node.js 22+, npm, and a running Docker engine.

```sh
cd implementation
npm ci
npm test
npm run evidence
```

The runner starts its own ephemeral PostgreSQL container with a random name,
random password and Docker-assigned loopback port. It removes that container
in a finally block. It does not connect to existing databases. The evidence
command writes `site/evidence/implementation.json` only after all assertions
and generated tests pass.

## Protocols

The vulnerable protocol has two eligible executors and generates a new provider
request key per attempt. Both can read a pending job before either writes
completion. An interrupted execution leaves the job eligible for another attempt.

The corrected protocol commits confirmation, stable request key, and outbox
together. A conditional PostgreSQL update claims the work atomically. Recovery
of a known-abandoned worker or unknown provider outcome reuses the same key.
A partial unique index prevents multiple corrected ledger rows for a job;
ledger insertion, job completion and outbox completion share a transaction.

## Experiments

| Scenario | Vulnerable expected result | Corrected expected result |
| --- | --- | --- |
| API/worker race | Two transfers, two ledger rows | One transfer, one ledger row |
| Lost provider response | Two transfers, one ledger row | One transfer, one ledger row |
| Crash after provider commit | Two transfers, one ledger row | One transfer, one ledger row |

Explicit Promise gates hold the first executor while the competing path runs.
There are no timing sleeps in scenario scheduling. Each trace step queries
PostgreSQL for the actual job, outbox, provider and ledger state in a single
statement. In both targeted crash scenarios, an independent Node.js child
process connects to the same database and executes the real protocol. It
signals the parent via IPC after the provider transaction commits and pauses
before entering the local completion transaction. The parent snapshots the
database, sends SIGKILL, and verifies the child's exit signal before recovery.
There is no automatic lease expiry in this experiment. The runner requires
a Unix-compatible environment for the SIGKILL assertion (Linux/WSL/macOS).

The generated tests use fast-check with a fixed seed to exercise 60 schedules
of duplicate confirmations, competing claims, lost responses, injected exceptions
before and after provider effects, and recovery. A final successful attempt checks
convergence. This is empirical evidence, not an exhaustive proof of correctness.

### Invariants

- **singleEffect:** at most one provider effect per job.
- **singleLedger:** at most one local ledger entry per job.
- **safeUnknown:** an uncertain outcome has a durable key and outbox record
  allowing reconciliation without minting a new intent.
- **consistentCompletion:** ledger entries refer to existing matching provider
  effects; completion requires exactly one transfer and one ledger entry.

The provider is an emulator, not a real financial API. Its permanent idempotency
and payload binding are assumptions; production integrations must validate
retention, reconciliation, and failure semantics. PostgreSQL durability across
host failure, automatic orphan detection, fencing, and network partitions are
outside this experiment's scope.
