<p align="center"><img src="assets/drx_logo.png" alt="Dr. X" width="240"></p>

# Dr. X: architect-advisor MCP server

Read-only remote MCP server (Streamable HTTP) that gives Claude clients the owner's agentic-AI
architecture decisions, guardrails and preferences. No model calls, no API keys, no writes.
The knowledge base (`knowledge/`) starts empty; you write it.

## Tools
- `dr_x_brief(task)`: persona + response template + knowledge index (or an "empty" notice). Prompt `dr_x_brief` mirrors it.
- `dr_x_read(topics[])`: returns the requested knowledge files; unknown topics return the valid list.
- `dr_x_suggest(goal)`: NEW project. Returns a protocol the client agent carries out: requirements, ordered decisions D1-D12, plan format, "approved" gate, build, verify.
- `dr_x_review(focus?, areas?)`: EXISTING project. Returns evidence-based checklists (`dev-setup`, `design`, `safety`, `operations`; 50+ checks, each tied to a topic) and a report format. Read-only until the user approves fixes.
- `dr_x_claudify(mode, findings?, templates?)`: sets up `CLAUDE.md`, ADRs (`docs/decisions/`), `.claude/` commands, agents, settings and hooks, `.gitignore`. `existing` merges and never overwrites; `new` follows an approved `dr_x_suggest` plan. `templates: [ids]` fetches only those templates.

Optional `caller` on brief/suggest/review/claudify: `"user"` (default; a person's own session, unchanged) or `"architect"` (an agent that delegates to worker agents; adds `playbooks/architect.md`: questions and approvals relayed to the user, compact handoffs and reports, progress kept visible). **Recommended for multi-agent use: an architect agent on Claude Opus 5.5 at `high` effort; see `docs/ARCHITECT.md`.**

The server still makes no model calls and writes nothing. The three project tools return instructions (`playbooks/`); the connected Claude session does the work under the user's permissions. A test fails if any `knowledge/` topic is not referenced by a playbook, or a playbook cites a topic that does not exist. Not yet decided in the knowledge base, so Claudify creates none: agent/project memory files.

## Layout
`knowledge/` markdown (see its README) | `persona/persona.md` persona + template | `playbooks/` tool protocols, review checklists, file templates | `src/` server |
`deploy/` templates | `tests/` | `docs/ARCHITECT.md` architect-agent setup | `docs/verification.md` connector/SDK findings | `DEPLOY.md` Raspberry Pi move | `docs/TUNING.md`

## Run locally
    npm install && npm run build
    export DRX_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")
    npm start                      # listens on 127.0.0.1:8787, MCP at /mcp/$DRX_TOKEN
    claude mcp add --transport http dr-x "http://127.0.0.1:8787/mcp/$DRX_TOKEN"
    npm test

## Configuration (environment only)
| Var | Default | Meaning |
|---|---|---|
| `DRX_TOKEN` | required unless `DRX_OPEN=1`, >=32 chars, `[A-Za-z0-9_-]` | secret path segment; server refuses to start without it |
| `DRX_OPEN` | unset | `1` = no token: the endpoint is plain `/mcp`, for a public read-only instance. Cannot be combined with `DRX_TOKEN`. |
| `DRX_PORT` | 8787 | listen port |
| `DRX_BIND` | 127.0.0.1 | bind address |
| `DRX_KNOWLEDGE_DIR` | `<repo>/knowledge` | markdown root |
| `DRX_PERSONA_FILE` | `<repo>/persona/persona.md` | persona + template |
| `DRX_PLAYBOOKS_DIR` | `<repo>/playbooks` | protocols, review checklists, templates |
| `DRX_RATE_LIMIT_PER_MIN` | 60 | per-client requests/min (global cap is 5x) |
| `DRX_TRUST_PROXY` | unset | `1` = key rate limits on `CF-Connecting-IP` (only behind Cloudflare Tunnel) |

## Behaviour notes
- Only `POST /mcp/<token>` is served. Wrong path or token: 404. Other methods on the valid path: 405. Rate limit: 429.
- Stateless: every request builds a fresh server; no sessions, no disk writes. Knowledge and persona load once at startup; restart to pick up edits.
- The token is never logged. Treat the full URL as a password.
