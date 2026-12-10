# Once, Maybe — Final Bench direction

## Intent and comparison

The previous page put a small replay beside a landing-page headline. This pass treats the replay as the primary work. The entire desktop composition is an instrument: observed outcomes at the top, one recorded state at a time on the board, and transport and provenance at the bottom. On mobile, transport sits immediately above the mechanism, so a visitor can start it without scrolling.

Two live compositions were prototyped against the same data:

- **Instrument (selected):** panoramic test board, two independently selectable run totals, one action, a physical topology, concise caption plus raw recorded event. Desktop default and mobile layout.
- **Scope:** vertical run-selector rail and narrative alongside the same apparatus. This has a tighter instrument-console character, but its narrow caption area is less legible and less stable with Portuguese copy. Retained for review at `?direction=bench&benchView=scope`.

Both prototypes were actually rendered in Chromium; comparison screenshots are `docs/screenshots/juice-prototype-*.png`. The selection favors comprehension and the first viewport rather than visual novelty alone.

## Art direction and interaction

The board uses original SVG conduit geometry with a light or dark precision-instrument surface, layered cable rails, raised modules and physical receipt tokens. No third-party assets, animation library, shader, font download or WebGL dependency is required. A Blender render was considered; for this specific mechanism, perspective and an additional render asset would obscure the labeled paths and increase payload, so the original vector/CSS geometry is the chosen asset proof.

The initial frame remains the real first recorded state. Its static visual signature is the two red receipt outlines and one green receipt outline beside the *observed totals*, not a fake initial transfer. The intended amount is USD 100. The two totals are labeled as different executions, not as a refund or reversal. Selecting an execution jumps to its first recorded state; playback resumes from there.

The event sequence is driven by the existing implementation JSON. The provider amount, local ledger, invariant and raw caption remain bound to recorded states. Plain-language beat captions summarize the known race trace without changing its order or meaning. Incoming pulses mark observed reads and claim, outgoing pulses mark observed external effects. A red second path and second receipt identify the failure; the corrected run introduces the durable outbox and visually distinguishes the denied claim. The independent corrected run starts at zero. The count ratio is actual transfers / allowed transfers, not a statement about production reliability.

Playback uses 1.15-second event intervals, a 2.35-second hold on the failed-run ending and a 1.65-second hold at the start of the independent corrected run: approximately 19 seconds for all 16 states. No autoplay. Reduced motion disables the decorative movement while preserving identical events, controls, values and timing. One primary Play button is visible in Bench; the legacy hero control remains in Film and Ledger. Existing replay IDs, trace scrubbing, and the live announcement are preserved. Both other directions remain accessible via their existing query parameters.

The author and direct GitHub link are prominent; links to the trace lab and the existing Why I built this section are available immediately. Theme and language changes retain the playback cursor, focus, URL values and fragment. The underlying investigation, all 12 detailed traces, case-study context files, model, implementation, raw evidence and CI are not edited in this branch.

## Research and implementation decisions

- [OpenAI frontend prompt guidance](https://developers.openai.com/api/docs/guides/frontend-prompt): purpose-driven first impression and avoidance of repetitive card grids.
- [web.dev high-performance animations](https://web.dev/articles/animations-guide): prefer transform and opacity, avoid layout-affecting animation.
- [Bartosz Ciechanowski](https://ciechanow.ski/moon/): mechanism-led interactive explanation, explicit control over state.
- [Lusion](https://lusion.co/): visual subject as a coherent material world rather than a decoration.
- [The Secret Lives of Data — Raft](https://thesecretlivesofdata.com/raft/): execution as an ordered visual sequence.

The last three were opened in a single local Playwright Chromium browser (titles/DOM confirmed). The external pages were references only; no DOM, branding, images, or shaders were imported. The project retains its own vanilla HTML, CSS and JavaScript stack. Modern Web Guidance search, Awwwards, Gemini frontend design, Impeccable craft floor, Jury and design-taste-frontend-v1 informed the implementation and critique; skill recommendations that would add unnecessary frameworks or continuous idle motion were deliberately not adopted.

## Reproduce

```sh
npm ci
npm run serve
node scripts/test-juice.mjs
npm run check:evidence
python3 scripts/audit-formal.py
npm run test:site
node scripts/test-i18n.mjs
node scripts/test-theme.mjs
node scripts/test-context.mjs
```

The new test uses one Chromium instance, captures the two themes, two languages and 320/390/1440px layouts, and checks every recorded event in each combination. It also exercises the two run selectors, manual step navigation, keyboard focus, language and theme changes at the current state, preservation of URL values, alternative directions, moving SVG pulses and reduced-motion playback. The complete normal and reduced-motion playbacks must visit all 16 states in 18–22 seconds.

## Measurements (local Chromium)

The new test passed all 12 combinations (192 recorded frame comparisons). In the smallest Portuguese viewport (320 × 720), the header measured 83px, the Play button ended at y=431, and the mechanism ended at y=641. The 390 × 844 Portuguese layout had Play at y=427 and mechanism at y=643. The English 1440 × 900 layout had the mechanism end at y=623 and Play at y=700; the verification strip was visible in the rendered viewport.

Existing evidence validation, formal audit, site browser suite (12 detailed traces), localization suite and editorial suite passed. The existing theme suite has a fixed 20-iteration keyboard traversal limit at line 137: after navigating directly to the `#theatre` fragment, the two new run selectors make the native sequential traversal reach the theme toggle at the 22nd Tab. The actual toggle has keyboard focus and visible focus styling at that point. In a temporary test copy, increasing the limit from 20 to 40 made the entire existing theme suite pass, including all 18 contrast pairs in both themes. Integration should make that one test-only adjustment or replace the fixed loop with traversal from a known preceding header control; no public control contract changes are needed. The original test file remains untouched in this branch.

Full normal replay: 19,009 ms, 60.0 average animation-frame callbacks per second, no observed long tasks, cumulative layout shift 0.0439. Full reduced-motion replay: 18,447 ms, 60.0 average callbacks per second, no observed long tasks, CLS 0.0542. These are local headless Chromium observations, not independent real-device or network-throttled performance certification. The pre-existing Jury baseline performance was measured separately and should not be directly compared to these local playback measurements.

See `docs/screenshots/juice-before-*.png` and `juice-*-ready.png`, `juice-*-duplicate.png`, `juice-*-corrected.png`, `juice-light-motion.png`, `juice-failure-motion.png`, `juice-keyboard-focus.png`.

The landing references `favicon.svg`; the prime agent supplies that original asset during integration. No favicon asset was independently added here. Final integration should rerun the existing CI and regression checks with the independently updated context and investigation.
