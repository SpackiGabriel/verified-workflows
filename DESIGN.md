# Once, Maybe. One payment, two transfers: visual design

## Goal

Someone should understand the problem in five seconds and want to see it happen: one intention to pay $100, recorded three ways to end as two transfers, and a corrected protocol whose recorded runs did not. The technical investigation is one visible step away for the reader who wants the traces, but it is not the headline.

## Direction

**Two books that disagree.** Time is a horizontal axis. Above it is the provider's book (amber: what was done), below it ours (teal: what we wrote down). Vermilion appears only where an invariant is false. The subject is the number itself: one persistent, very large `$100` that the page strikes a second time. The second impression lands misregistered; its offset is seeded from bits of the two recorded request keys. A lost response is drawn as hatched silence in the wire; a killed process as a line that ends in a cross. The fix is a stored key that slides into a lock.

- **Type.** Instrument Serif for everything said, including labels (serif italic, never tracked capitals). Geist Mono only for keys, file names, checksums and code. Nothing below 13 px.
- **Colour.** Ink-black ground and bone type; or warm paper and near-black type. Both are authored. Amber, teal, vermilion keep one meaning each. AA contrast for type and meaning colours is asserted in `test-theme.mjs`.
- **The ink treatment.** The first prototype displaced the glyph with an SVG turbulence filter and a mask. A blind critique found jagged edges, seams in the `$` bar and notches at some viewports and device pixel ratios. It is now plain vector text with a faint same-colour bleed stroke and a vector speck pattern inside the letterforms (the tooth of ink on paper). Overlap of the two impressions is an exact mask of the same glyph, composed in a third tone (oxblood in light, salmon in dark). No filter touches any text.
- **Finale and investigation.** "Bounded, on purpose." is a full-bleed statement; 19 / 15 / 15 and 60 sit inline in one sentence-scale line, not a KPI strip. The investigation shares the home's header, wordmark and tokens, carries the struck glyph as its masthead, and has custom-drawn selects.
- **Scenes.** Every interior scene has the same grammar: the giant glyph and the two books above, one horizontal timeline beneath, a native range as the scrubber. Labels live in their own strips and rows: nothing collides, bars start at their recorded step and run to "now", and the whole run always fits the width (no camera, no clipping). The headline sits at least 64 px below the navigation on desktop.
- **The strike.** The loudest beat, and the glyph becomes the whole page for it: during the hold, impact and settle the persistent `$100` spans about 80% of a 1440 px viewport (94% at 390 px), centred and upright; the headline, sentence and timeline are hidden (not dimmed), and the header background drops so nothing crops the letters. A held second of stillness, then the second impression stamps in with an overshoot, the page freezes about 150 ms on the blow, and the counters flip to $200 / $100 in the same beat. One plain sentence appears: "Two transfers. One instruction." The offset is deliberately larger (wider than tall) and seeded from the recorded request keys. Reduced motion shows the struck frame at page scale in the normal flow.
- **The key.** An ink-drawn key (line art, teeth cut from the stored key's waveform, the key string set in large mono along its shaft) and a slot with the instruction set large beside it, a native `role=switch` operated by drag, press or Space. It is an illustration of the stored key's role and says so in a visible caption: it switches between two separate recorded executions (vulnerable and corrected crash runs), which differ in more than the key; the transition between them is drawn, not recorded. The numbers shown come from the recorded runs. When the key seats there is a visible snap, then the bracket closes, then the duplicate collapses and the glyph lands back in register. Not claimed: a one-variable ablation.
- **Mobile.** Designed at 390 and 320 px: the glyph and the two books share a row, the timeline runs the full width, the navigation collapses to a native popover menu that includes Evidence. Screens shorter than 700 px, narrower than 360 px, or phones under 800 px tall use a flow layout in which nothing is pinned and the scrubber drives the steps.
- **The opening.** The glyph is set as large as the screen allows and the sentence stands on the glyph's own baseline, so the empty part of the first screen is the glyph's own counter and margin, not a dead zone.

## Alternatives rejected

| Direction | Why not |
| --- | --- |
| Overprint-only (type colliding in two inks, no timeline) | Striking, but explains nothing about where the second transfer came from; kept as the strike's visual language only. |
| Film strip (a frame per step, scrubbed) | Reads as a video player. The sequence is better as one axis with two books. |
| Metal tori (3D rings for each transfer) | Heavy rendering for no added information; the two-book axis already separates what happened from what was written. |
| The previous Bench / Film / Ledger variants | Replaced; they remain in git history. |

## What the blind critique said

An independent critique of the first prototype praised the idea of the hold then the strike and the two books. It faulted: jagged ink edges and seams on the glyph; mono labels below 13 px and low contrast; a status line and tick marks that explained nothing; interior scenes that behaved like a three-column dashboard with labels colliding (SIGKILL and the bracket, "its memory" and a bar, a struck-through "pending") and bars hard-clipped at the edge; a key too small to feel like an object; a mobile diagram that was squeezed rather than designed; a dead third of the opening. Each is addressed above and checked in the screenshots in `docs/screenshots/redesign/`.

## Honesty rules

- Dollar figures are `transfers x amount` read from the evidence; 19 / 15 / 15, 60 and the seed come from the evidence summaries. `test-home.mjs` asserts them against the JSON.
- The fix switch is labelled as an illustration, not a recorded ablation. The finale says the results are not a production guarantee, shows how many of the recorded runs are replayed (4 of 6), labels the formal states as the model's scenarios, and verifies the manifest SHA-256 against the bytes the browser loaded with Web Crypto.
- Every scene says it is an observed SQL trace and that order is recorded and spacing is drawn. The finale labels five provenance classes. Nothing claims exactly-once delivery, liveness, refinement or real money.
- Recorded action text is shown in its reviewed Portuguese translation where one exists, otherwise in the original, marked `lang="en"`.

## References

- [The Secret Lives of Data: Raft](https://thesecretlivesofdata.com/raft/), [ShiViz](https://doi.org/10.1145/2927299.2940294), [Bartosz Ciechanowski](https://ciechanow.ski/), [Explorable Explanations](https://explorabl.es/): staged, mechanism-led explanation; the picture is the argument.
- Design process: Modern Web Guidance (dark mode, motion, popover), Impeccable and Hallmark craft floors applied by hand. Not run: the Hallmark sloplint and Impeccable launcher scripts.

## Reproduce and inspect

```sh
npm ci
npm run serve
node scripts/test-home.mjs
node scripts/capture-screenshots.mjs
```
