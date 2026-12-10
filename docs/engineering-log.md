# Engineering notes

## Milestones and acceptance

1. Inspect the known failure classes and select a finite abstract model. Require a genuine counterexample for each vulnerable case and a completed corrected safety search.
2. Implement a fictional, isolated transfer workflow. Require deterministic PostgreSQL race reproduction, response loss, crash recovery, and generated schedules that preserve the invariants.
3. Consume the generated evidence in a six-chapter static article. Require trace provenance, step controls, state diffs, invariant inspection, and side-by-side comparison.
4. Review protocol, implementation, presentation, and privacy. Require reproducible commands, browser tests, screenshots, and a publication workflow.

Validation commands are in the root README. Every published result is derived from committed raw checker output or observed database snapshots.

## Decisions

| Decision | Reason |
| --- | --- |
| Direct TLA+ / TLC | Quint and its ITF interface were considered. For this small finite state graph, TLC provides exhaustive explicit-state search and actual counterexamples with the selected tool version. A checked projection exposes the traces to the site. |
| One $100 intention, three isolated failure cases | Keeps the relationship between a formal state and the observed implementation understandable. This also limits the claims. |
| PostgreSQL outbox and conditional claim | Local state and work availability commit together; eligibility is tested atomically in the database rather than assumed from a prior read. |
| Stable provider key | Only a provider with atomic deduplication and retention can make ambiguous retries safe under this design. |
| Real database and provider emulator | Independent provider commits create the failure window without credentials or financial effects. |
| Static HTML, CSS and JavaScript | The article has no service dependency. Evidence is readable as JSON and raw text, including outside the article. |
| Chronological participant lanes | Guided explanation inspired by the Raft visualization; participant order is explicit, but connecting lines do not assert unobserved message causality. |

## Observed development and review

The implementation and formal model were developed in parallel by separate coding agents. The integration agent independently inspected the formal specification and raw logs; the formal agent independently inspected the SQL protocol and test harness. The coordinating agent built and tested the browser experience.

- The first formal crash model represented a partially committed local ledger and a repeated confirmation. Review found that this was a different failure window from the integration experiment, which retried a new provider request after a crash before local commit. The model was changed to cover the latter window and the unknown-outcome predicate was extended to crashes. A separate duplicate-ledger counterexample was retained for the race.
- Initially the deterministic crash experiment threw an injected exception at the provider/local transaction boundary. The targeted cases were strengthened to fork a real child process, pause using IPC after provider commit, kill it with SIGKILL, verify its exit, and only then recover. The generated tests retain exception injection, which is cheaper for repeated schedules.
- Review identified the precondition of abandoned-work recovery: without fencing, declaring a live worker abandoned could let its stale response race with recovery. The experiment requires confirmed process exit; it makes no claim of safe automatic lease expiration.
- An initial browser run failed because the installed Chromium revision did not match the pinned Playwright package. Installing the matching browser fixed the environment. Browser assertions subsequently exercised all 12 source/scenario/protocol traces.
- The independent visual review identified ambiguous labels for vacuously true invariants, a misleading crash label, comparison traces ending at different steps, controls below the trace, long JSON state cells, and missing source links. The article was refined to use conditional property labels, explicit endpoints and provenance, sticky step controls, formatted state diffs, live step announcements and direct raw artifacts.

The raw formal logs, exact model configuration, normalized trace data, SQL snapshots, and process exit observations are retained. Runtime-dependent values are observations, not fixed expected outputs. No retrospective benchmark or production guarantee is inferred from the experiments.

## Review limits

The model checker verifies a bounded domain, not all real systems. The database experiments exercise actual transactions but use a controlled provider and known-stop recovery. The visual review uses screenshots and automated browser interaction; it is not a manual audit with every assistive technology. The GitHub workflow is prepared locally and can only be exercised on GitHub after publication.
