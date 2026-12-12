# Once, Maybe. — Claude Code guide

Read [AGENTS.md](AGENTS.md) first; it is authoritative. Summary of the permanent rules:

- The investigation is the product: preserve claims, traces, provenance and the engineering log. Never invent states, results, or exactly-once/liveness guarantees. Keep the four evidence kinds distinct: observed SQL trace, formal counterexample, reachability witness, model-conditioned guarantee.
- Presentation is replaceable; evidence (`site/evidence/`, `models/`, `implementation/`) is not. Numbers shown on the site come from evidence JSON, not hand-typed.
- Keep EN/PT-BR, light/dark, keyboard operation, reduced motion, evidence links. Static site, no runtime server, justified dependencies only.
- Perceived quality and independent human-style critique outrank automated scores (jury is an instrument, not a goal).

## Setup
```sh
npm ci
python3 scripts/install-agent-skills.py --agent claude          # 18 pinned skills -> .claude/skills (git-ignored)
python3 scripts/install-agent-skills.py --agent claude --check
```
MCP servers are in `.mcp.json` (playwright, chrome-devtools, blender, shadcn); status in [docs/agent-environment.md](docs/agent-environment.md). Approve them on first use. Blender needs its addon running (`uvx --from mcp-for-blender==2.5.2 mcp-for-blender install-addon`, then connect in Blender).

## Validate (see README for full reproduction)
```sh
npm run serve                      # http://127.0.0.1:4173
npm run check:evidence && python3 scripts/audit-formal.py && npm run package:evidence
npm run test:site && node scripts/test-theme.mjs && node scripts/test-i18n.mjs \
  && node scripts/test-context.mjs && node scripts/test-lab-juice.mjs && node scripts/test-lab-continuity.mjs && node scripts/test-home.mjs && node scripts/test-cls.mjs && node scripts/test-meta.mjs
```
Regenerating evidence (`python3 models/check.py`, `npm --prefix implementation run evidence`) needs Docker. CI (`.github/workflows`) gates deploy.

## Architecture
`models/` TLA+ + TLC runner → `implementation/` PostgreSQL protocols → `site/evidence/` generated datasets (+SHA-256 manifest) → `site/` static presentation → GitHub Pages.

## Quality bar
Real screenshots (1440/390/320, light/dark, EN/PT, reduced motion), console clean, keyboard pass, independent critique before "done". Report skipped/failed checks explicitly. Work on branches/worktrees; never rewrite history.
