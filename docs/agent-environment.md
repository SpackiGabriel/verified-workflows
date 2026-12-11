# Agent environment inventory

Verified 2026-12-11 on Linux, Node 22.18, Python 3, Docker 29.10, Blender 4.5.14.

## Skills (18/18 installed and hash-checked)
`python3 scripts/install-agent-skills.py --agent claude --check` → `18/18 entrypoints verified` in `.claude/skills/` (git-ignored; reproducible from `agent-skills.lock.json`). The original Chat On Steroids snapshots and `mcp-recipes.json` were **not found** on this machine (searched `/skills`, `~/projects/design-reference-toolkit`, `~/.claude`, `~/.codex`, `~/.agents`); the lock file records the legitimate public upstream sources instead. Upstream licenses are reviewed by the user before use; skills are not redistributed here.

| Skill | Source | Commit | SKILL.md blob | Provenance |
| --- | --- | --- | --- | --- |
| animate | `cth9191/animate` | `7e5eb56feb` | `09a2f3c5f0` | name-matched reconstruction (original not recovered) |
| awwwards | `juliobsz/skills` | `9532295aa6` | `d7a1f0d4f5` | public upstream snapshot |
| jury | `juliobsz/skills` | `9532295aa6` | `5a879619ed` | public upstream snapshot |
| blender-by-parts | `cth9191/blender-to-web` | `23c7eebd0b` | `1cb0fb8157` | public upstream snapshot |
| blender-to-web | `cth9191/blender-to-web` | `23c7eebd0b` | `facc98f901` | public upstream snapshot |
| clone-site | `cth9191/site-clone` | `f01d396b64` | `f14da40e01` | public upstream snapshot |
| dom-clone | `cth9191/site-clone` | `f01d396b64` | `6d88bf263b` | public upstream snapshot |
| remix-site | `cth9191/site-clone` | `f01d396b64` | `3ded110f08` | public upstream snapshot |
| shader-extract | `cth9191/site-clone` | `f01d396b64` | `79c591f8d2` | public upstream snapshot |
| deep-research | `google-gemini/demolab` | `482f4ef68d` | `840a26b78c` | name-matched reconstruction (original not recovered) |
| gemini-frontend-design | `google-gemini/demolab` | `482f4ef68d` | `a9dbdc92e0` | public upstream snapshot |
| nano-banana-parallax | `google-gemini/demolab` | `482f4ef68d` | `97f81a657c` | public upstream snapshot |
| design-md | `google-labs-code/stitch-skills` | `953d8f86cb` | `3e495a5f14` | public upstream snapshot |
| design-taste-frontend-v1 | `Leonxlnx/taste-skill-classics` | `5e08c9383d` | `fe03fc42f4` | public upstream snapshot |
| hallmark | `Nutlope/hallmark` | `04977e15f3` | `d27771723e` | public upstream snapshot |
| impeccable | `pbakaus/impeccable` | `8693e5f804` | `43463a173c` | public upstream snapshot |
| modern-web-guidance | `GoogleChrome/modern-web-guidance` | `583b65a74d` | `17be89da28` | public upstream snapshot |
| oil-motion | `oil-oil/oil-motion` | `e89f2344c6` | `4022c6180c` | public upstream snapshot |

## MCP servers (`.mcp.json`)
Historical versions (Playwright 0.0.80, DevTools 1.16.0, Blender 1.9.1, shadcn 4.24.1) were references; current releases below were pinned after testing. Validation used a JSON-RPC stdio client against the local site (`npm run serve`).

| Server | Pinned | State | What was actually exercised |
| --- | --- | --- | --- |
| playwright | `@playwright/mcp@0.0.87` | **Operational** | 25 tools; navigate, viewport resize (390x844), screenshot saved, console (0 errors), `evaluate` computed style |
| chrome-devtools | `chrome-devtools-mcp@1.16.0` | **Operational** | 37 tools; new_page, screenshot, console list, mobile emulation (390x844@2x), performance trace. All calls need an explicit numeric `pageId` (`new_page` leaves page 1 as `about:blank`); `get_css_styles` needs a snapshot `uid` |
| shadcn | `shadcn@4.24.1` | **Operational** (registry only) | 7 tools; project registries, item search in `@shadcn`. Not used unless the design needs it |
| blender | `mcp-for-blender==2.5.2` (PyPI; successor of `blender-mcp` 1.9.x, renamed) | **Server starts; Blender NOT connected** | 12 tools listed; `get_scene_info` fails: addon not installed and no socket on `localhost:9876`. Blender 4.5.14 exists at `~/tools/blender/current`. To enable: `uvx --from mcp-for-blender==2.5.2 mcp-for-blender install-addon`, start Blender, connect from the sidebar. Telemetry disabled via `DISABLE_TELEMETRY`; generation tools (`generate_*`) may use paid remote services and are not authorized |

Also available in this session (not project config): `agent-browser` MCP.

## Subagents (`.claude/agents/`)
researcher, art-director, narrative-architect, creative-dev, frontend-interaction, evidence-guardian, a11y-perf, independent-critic — each lists only the skills relevant to its role; the critic has `Read` only and sees images, not rationale.
