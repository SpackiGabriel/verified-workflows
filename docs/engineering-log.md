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

## Redesign of the presentation (December 2026)

The published entry point was replaced by a new story (home) and the technical investigation was re-skinned to the same tokens. Evidence, models and implementation were not touched. Four steps:

1. A prototype on a separate branch ("two books that disagree") was built and given to a blind critique. It found jagged filter edges and seams on the large glyph, tiny low-contrast mono labels, label collisions, hard-clipped bars, a key too small to be an object, a squeezed mobile diagram and a dead third of the opening.
2. The ink filter was removed (plain vector text, a faint bleed stroke and a vector tooth), labels moved to serif italic with mono kept for keys and numbers, every scene was rebuilt as the giant glyph over one horizontal timeline with labels in their own rows, the key was redrawn as a lock-and-key switch with a visible snap, and mobile was designed at 390 and 320 px with a flow layout for short or very narrow screens.
3. Tests: new `test-home.mjs`; `test-theme.mjs`, `test-i18n.mjs`, `test-context.mjs`, `test-cls.mjs`, `test-lab-continuity.mjs` and `test-site.mjs` were adapted to the new DOM. The Bench replay tests (`test-juice.mjs`) and the old axe/meta audit (`test-audit-fixes.mjs`) were removed because the Bench/Film/Ledger replay and its design-review page were deliberately deleted; their coverage of language, theme, motion, keyboard and overflow lives in the new tests. The packaged copy of `test-site.mjs` under `site/evidence/source/` and the manifest entries were regenerated by `npm run package:evidence`; all trace data and raw checker output are byte-identical.
4. Screenshots: `node scripts/capture-screenshots.mjs` writes real Chromium captures to `docs/screenshots/redesign/` (desktop, 390 and 320 px, EN and PT-BR, dark and light).

### Review round (engineering and blind visual critique)

An independent engineering review found one blocking overreach and several should-fixes; a blind visual critique scored the redesign 6.5/10. Changes:

- **Honesty (blocker):** the story no longer implies a recorded one-variable ablation. Hero and fix copy now say the corrected protocol did not repeat the failure; the key switch is captioned as an illustration of the stored key's role that moves between two separate recorded executions, and the numbers come from the recorded runs. The corrected protocol differs in more than the key (durable intent, outbox, atomic claim, stored key, requeue with the original key, provider deduplication).
- **Should-fix:** the finale computes the replayed-run count (4 of 6), labels the formal states as the model's scenarios, adds "not a production guarantee", and verifies manifest SHA-256 values in the browser with Web Crypto; the title no longer claims "two books that disagree" for runs where the books agree; the amounts and counts in the hero line are derived; stale i18n keys and the stale `docs/i18n.md` reference were removed; test hooks (`window.__vw`) exist only for automated browsers; the optional author-context import is guarded.
- **Coverage restored:** `test-meta.mjs` (canonical/og/twitter, favicon, 1200x630 social image, sitemap, 404, skip link, overclaiming words, axe on the home and the investigation, text size on the investigation) runs in CI; `axe-core` is a devDependency. The social image is a hand-set asset (two overprinted `$100` impressions rendered with Playwright from the site fonts), not generated from run state.
- **Visual:** the strike beat hides the diagram completely, adds a 150 ms freeze with an overshoot, flips counters in the same beat, uses a larger offset and one plain sentence; collisions with the header, scrubber and counters were removed; the fix control is an ink-drawn typographic key; the crash timeline starts its axis at step 1 and uses the full width; the finale is a full-bleed statement with inline numbers; the investigation shares the home header, carries the glyph as masthead and has custom-drawn selects.

Limits: one browser engine (Chromium 143-era build under a Playwright 1.57 install, via a renamed cache directory), no touch device, no screen-reader listening, the Portuguese copy was written by the model without a native review, and the Hallmark and Impeccable scripts were not executed.

## Review limits

The model checker verifies a bounded domain, not all real systems. The database experiments exercise actual transactions but use a controlled provider and known-stop recovery. The visual review uses screenshots and automated browser interaction; it is not a manual audit with every assistive technology. The GitHub workflow is prepared locally and can only be exercised on GitHub after publication.
