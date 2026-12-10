# Once, Maybe — visual design

## Goal

A recruiter should understand the engineering problem and the demonstrated outcome in five seconds, then choose between an approximately 18-second visual replay, the original trace lab, the evidence, or the repository. The author, the result, and the primary actions are visible immediately. The presentation is in English.

## Creative direction

The transfer itself is the visual subject. A single $100 intent enters a two-path system; the provider's actual recorded total becomes $200, then a separate corrected execution demonstrates $100. The diagram acts as an instrument, not a decorative hero. Its state, counts, and captions come from the recorded PostgreSQL race traces. The layout distinguishes runs rather than implying that a duplicate payment was reversed.

Three working variants share this data and transport:

| Direction | Visual grammar | Tradeoff |
| --- | --- | --- |
| Bench (selected) | Dark physical test bench, subtly raised modules, visible connecting paths, moving transfer pulses and paper receipts | Best balance of first-screen comprehension, provenance, and interaction; narrow screens simplify the modules |
| Film | Wide editorial composition, horizontal scene and restrained blue accent | Strong stage presence but less economical on a laptop and mobile |
| Ledger | Light provider journal with individual posted rows and local ledger count | Clearest financial outcome; the causal topology is absent from the stage |

The review index is `site/design-review.html`; all three variants are independently addressable via the `direction` query parameter. Bench remains the default. No third-party branding or visual assets were incorporated.

## Tokens and behavior

- Palette: charcoal and slate for the selected bench, neutral white type, muted metadata, lime for interactive and active flow, salmon for the observed duplicate, mint for the observed corrected result. Film uses an ink/blue palette; Ledger uses paper/blue/red/green.
- Typography: compact system sans-serif with tabular numerals where useful. Monospace is reserved for technical material, not the main narrative. Headline hierarchy is deliberately smaller than the original design.
- Layout: side-by-side proposition and replay at desktop sizes, single-column proposition then replay on mobile. First-screen results are static and readable before any interaction. No required scroll to discover the problem, author, and source.
- Motion: explicit playback, approximately 17.25 seconds for 15 transitions spaced 1.15 seconds apart. SVG pulses follow payment paths and receipt tokens enter on external effects; Ledger animates posted entries. Pause, replay, step backward/forward, and scrub are available. No sound, background autoplay, or external animation dependency. Reduced motion removes decorative transitions and pulses while retaining all recorded states and controls.
- Technical material is linked on demand: the original six-chapter investigation and 12 formal/implementation traces are retained at `investigation.html`. The source evidence index links back to the investigation.

## Evidence contract

The introductory replay is a time-compressed presentation of two separate PostgreSQL executions. It does not simulate new executions or establish production exactly-once delivery, liveness, or refinement. The aggregate 49 states refer to three bounded corrected TLC searches (19 + 15 + 15). The 60 generated schedules refer to the recorded integration suite. The original evidence, reproducibility instructions, and limitations remain accessible.

## References and process

- [The Secret Lives of Data — Raft](https://thesecretlivesofdata.com/raft/): staged explanation of a distributed system rather than a static architecture poster.
- [ShiViz paper](https://doi.org/10.1145/2927299.2940294): distinguish actual observed events from their visual representation.
- [Bartosz Ciechanowski](https://ciechanow.ski/): mechanism-led interactive explanations; the diagram itself carries meaning.
- [Explorable Explanations](https://explorabl.es/): interactivity can teach before long explanatory text.
- Requested videos: [X1M1ceOcGjs](https://www.youtube.com/watch?v=X1M1ceOcGjs) and [N-vO8lhdxS4](https://www.youtube.com/watch?v=N-vO8lhdxS4). Direct video content was not retrievable in the research session; no specific visual or spoken claim is attributed to them.

The three prototypes were implemented and compared via actual Chromium screenshots. The selection and critique are an internal design judgment, not an independent jury score. Full 3D was considered but rejected for this pass: it adds perspective and rendering complexity without clarifying the two competing execution paths. Small depth cues are used instead.

## Reproduce and inspect

```sh
npm ci
npm run serve
npm run check:evidence
python3 scripts/audit-formal.py
npm run package:evidence
npm run test:site
```

Open the URL printed by the server, append `/design-review.html`, and choose a direction. The browser test retains the six-chapter and 12-trace checks and exercises the new replay in all three directions, including reduced motion, normal motion, and responsive screenshots. Screenshots are in `docs/screenshots/direction-*`; `desktop-hero.png` and `mobile-hero.png` show the selected entry point.
