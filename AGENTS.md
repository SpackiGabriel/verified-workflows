# Agent guidance — Once, Maybe.

This project is an evidence-backed engineering investigation, not a generic landing page. Preserve the claims, traces, and provenance in the README and engineering log. Do not change production design solely to improve a jury score.

## Project-local design toolkit

The 18 named skills are pinned by repository, commit, source directory and entrypoint Git blob in [agent-skills.lock.json](agent-skills.lock.json). These are public upstream snapshots verified on 2026-12-11, not a byte-for-byte claim about yesterday's local installation. In particular, animate and deep-research were reconstructed by matching the public skill name and purpose.

From the repository root (Python 3.10+, Git, network access):

```sh
python3 scripts/install-agent-skills.py --list
python3 scripts/install-agent-skills.py --agent codex
python3 scripts/install-agent-skills.py --agent codex --check
# Claude Code alternative, only if needed:
python3 scripts/install-agent-skills.py --agent claude
python3 scripts/install-agent-skills.py --agent claude --check
```

The installer fetches each pinned Git commit, copies the complete skill directory including tracked scripts, templates and references, verifies the 18 entrypoint hashes, and refuses to overwrite existing folders. It does not execute upstream code. It rejects archive links/special files. Installed copies are local, not redistributed under this project's license. Review upstream licenses, scripts and data handling before use. Git LFS payloads, runtime dependencies and API credentials are not installed automatically. Restart the agent/session if needed for discovery. For Chat On Steroids, import the resulting folders via its skill manager if it does not discover project-local skills automatically.

Use the named skill's actual SKILL.md and referenced files, not just this summary. If a needed tool or skill is absent, disclose it and do not claim execution.

| Task | Skills |
| --- | --- |
| Research / reference analysis | deep-research; awwwards; clone-site (analyze only unless separately authorized) |
| Art direction / editorial hierarchy | gemini-frontend-design; hallmark (explicit redesign/audit as appropriate); design-taste-frontend-v1 (explicit opt-in); impeccable; design-md |
| Modern HTML/CSS/JS | modern-web-guidance before implementation; impeccable for accessibility and polish |
| Motion / storytelling | animate; oil-motion; nano-banana-parallax; impeccable |
| 3D, if authorized | blender-by-parts; blender-to-web |
| Inspect or remix a permitted reference | clone-site; dom-clone; shader-extract; remix-site |
| Independent evidence-based review | jury; impeccable |

Reference analysis must respect licensing, access restrictions and privacy. Do not reproduce a site's protected assets, brand or distinctive expression. Do not send repository data to a third-party service without authorization. The clone skills are for permitted references and analysis, not for copying the final design.

## Optional local MCPs

Prior working environment used Chrome DevTools MCP, Playwright MCP, Blender MCP and shadcn MCP. These are host integrations, not production dependencies. Configure them through the agent's own MCP manager, only when needed, and verify each connection with a benign call. Never commit API keys, machine-specific paths, tokens or generated browser profiles. Blender requires a compatible running Blender instance/add-on; image and research services may require separately authorized credentials or incur charges. This repository does not enable any MCP automatically.

## Working agreement

- Work on isolated branches/worktrees; preserve the current main and publish only approved changes.
- Separate art direction, implementation and independent critique. Compare actual desktop/mobile screenshots, not just design descriptions. Seek a distinctive editorial experience rather than another dashboard.
- Preserve real generated trace data, comparison semantics, replay controls, PT-BR/EN, light/dark themes, keyboard operation, reduced motion and evidence links. Do not claim exactly-once delivery or liveness beyond the verified model.
- Keep external dependencies justified; avoid importing large generated assets or tool caches into Git.
- Run the validation commands in README.md appropriate to the change. For site changes use browser tests and capture actual screenshots; report failed or skipped checks explicitly. CI is the gate for deployment.
