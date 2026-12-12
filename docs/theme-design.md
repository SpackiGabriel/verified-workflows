# Theme contract (home and investigation)

Both pages load the same `site/theme.js` after a synchronous head bootstrap. The bootstrap resolves the theme before first paint, so there is no flash; the module owns everything after that.

- Precedence: a valid `?theme=light|dark` wins, then the stored choice (`localStorage['once-maybe-theme']`), then `prefers-color-scheme`. Invalid or unavailable values are ignored.
- Reading an explicit URL never writes storage. Clicking the toggle selects the other theme, stores it, and replaces only the `theme` parameter of the current URL, keeping the language, every other parameter (including repeated keys) and the fragment.
- System changes and storage events from other tabs are followed unless a URL override exists.
- The toggle is a native `<button>` mounted into `[data-theme-slot]`; its accessible name states the action (EN and PT-BR follow `html.lang`), and it keeps focus after activation. Native keyboard activation needs no custom handlers.
- Without JavaScript the CSS follows the system preference (`:root:not([data-theme])` under `prefers-color-scheme: light`); content is present.
- The home also fires `site:themechange` so same-origin links can carry the new parameter.

Tokens live in `site/home.css` (home) and `site/style.css` (investigation, evidence index). Both are authored, not inverted: dark is an ink-black ground with bone type; light is warm paper with near-black type. Amber is the provider's book, teal is ours, vermilion appears only where an invariant is false. `test-theme.mjs` asserts AA contrast of the type and meaning colours against the real ground in both themes.
