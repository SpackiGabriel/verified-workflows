# Bench theme — integration and design

## Integration (index.html only)

Add this exact block immediately after the charset meta and before any styles. The inline bootstrap is synchronous, runs without waiting for a network request, and resolves direction and theme before the first paint. It also sets the native canvas scheme. The module handles all subsequent events.

<!-- THEME_BOOTSTRAP_START -->
```html
<meta name="color-scheme" content="light dark">
<script>
(() => {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  const direction = q.get('direction');
  if (['bench','film','ledger'].includes(direction)) root.dataset.direction = direction;
  const valid = value => value === 'light' || value === 'dark';
  let theme = q.get('theme');
  if (!valid(theme)) {
    try { theme = localStorage.getItem('once-maybe-theme'); } catch {}
  }
  if (!valid(theme)) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.theme = theme;
  const mode = root.dataset.direction === 'film' ? 'dark' : root.dataset.direction === 'ledger' ? 'light' : theme;
  document.querySelector('meta[name="color-scheme"]').content = mode;
})();
</script>
```
<!-- THEME_BOOTSTRAP_END -->

Immediately after the existing `<link rel="stylesheet" href="story.css">`, add:

```html
<link rel="stylesheet" href="theme.css">
<script type="module" src="theme.js"></script>
```

No HTML element for the switch is necessary. The module creates a native button in `.topbar nav`; it uses the current root language, observes changes to that attribute, and does not own or change localization. If an integration changes the nav element, retain its selector. Do not replace the root element. The theme is intentionally confined to the Bench, and the other directions retain their own colors.

## Contract

- A valid explicit `?theme=light|dark` takes precedence over the stored preference, then the OS preference. Invalid or unavailable values are ignored.
- Reading an explicit URL does not write storage; clicking the toggle selects the other theme, persists it locally, and replaces only the theme query parameter in the current URL, preserving the fragment, language, direction and all other parameter values. Explicit URL overrides win even over storage events.
- Changes to the OS or another tab are handled while there is no higher-priority override. The preference key is `once-maybe-theme`. Clear that key and omit the query parameter to follow the OS again.
- The button's accessible name states the action rather than exposing an ambiguous pressed state. It remains focused on activation. English/Portuguese labels follow `html.lang`. Native keyboard interaction needs no custom handlers.
- The head bootstrap uses a guarded storage read. When JavaScript is disabled, the stylesheet follows the system in Bench; the original content remains available. URL/storage resolution requires JavaScript.
- No new theme transitions, sound, external assets, dependencies or runtime services. Reduced-motion settings continue to suppress story transitions and pulses.

## Visual direction

Bench light is a bright physical instrument, not the Ledger variation: cool off-white ground (#f5f7f8), white machined modules, a brushed blue-gray surface, modest offset depth, precise traces and readable controls. The accent is dark green (#176450) and represents active flow and actions. Crimson (#aa283b) marks an observed duplicate; forest (#176044) marks the corrected result. Existing textual labels and the transfer counts carry the same meaning without color. Native controls follow the effective color scheme.

Dark keeps the established charcoal and lime identity. The line contrast is strengthened on both Bench modes where it communicates paths or identifies an interactive component. Film and Ledger do not receive the switch or these styles.

Modern Web Guidance was consulted for dark mode, toggle behavior and color contrast. The two-choice toggle explicitly persists the selected theme to make the URL shareable; clearing the stored preference is the documented route back to the OS default.

## Reproduction

`npm ci` then `node scripts/test-theme.mjs`. The test serves the existing site from a loopback HTTP server and injects the documented head integration in memory; it does not edit index.html. It also works when that integration is already present. Screenshots are written under `docs/screenshots/theme-*`. The test checks actual rendered palette, states, contrast pairs, keyboard focus, language changes, query preservation, storage/system precedence, cross-tab updates, and reduced motion.

## Validation results

Chromium/Playwright passed on the isolated 60e4877 baseline, with the integration injected in memory. Sixteen screenshots cover both themes, 1440px desktop and 390px mobile, initial/duplicate/corrected states, real animated transfer pulses, and keyboard focus. The 320px viewport was additionally checked for horizontal overflow. The bootstrap was tested independently with the module blocked; the no-JavaScript fallback and denied storage were also exercised.

| Measured contrast | Light | Dark |
| --- | ---: | ---: |
| Body copy | 7.10:1 | 8.96:1 |
| Duplicate result | 6.35:1 | 8.03:1 |
| Corrected result | 7.00:1 | 12.61:1 |
| Primary action | 7.06:1 | 15.89:1 |
| Focus outline | 7.16:1 | 15.89:1 |
| Inactive wire against the stage floor | 3.72:1 | 4.09:1 |
| Toggle boundary | 4.15:1 | 4.74:1 |

All 18 sampled contrast pairs passed the applicable 4.5:1 text or 3:1 non-text threshold. These checks do not constitute a complete accessibility audit or cross-browser certification. Integrated Portuguese content and final navigation composition should receive a regression pass after the independent localization change is merged.
