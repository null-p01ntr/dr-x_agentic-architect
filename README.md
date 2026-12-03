# Dr. X: architect-advisor MCP server

Read-only remote MCP server (Streamable HTTP) that gives Claude clients the owner's agentic-AI
architecture decisions, guardrails and preferences. No model calls, no API keys, no writes.
The knowledge base (`knowledge/`) starts empty; you write it.

## Tools
- `dr_x_brief(task)`: persona + response template + knowledge index (or an "empty" notice). Prompt `dr_x_brief` mirrors it.
- `dr_x_read(topics[])`: returns the requested knowledge files; unknown topics return the valid list.

## Layout
`knowledge/` markdown (see its README) | `persona/persona.md` persona + template | `src/` server |
`deploy/` templates | `tests/` | `docs/verification.md` connector/SDK findings | `DEPLOY.md` Raspberry Pi move | `docs/TUNING.md`

## Run locally
    npm install && npm run build
    export DRX_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")
    npm start                      # listens on 127.0.0.1:8787, MCP at /mcp/$DRX_TOKEN
    claude mcp add --transport http dr-x "http://127.0.0.1:8787/mcp/$DRX_TOKEN"
    npm test

## Configuration (environment only)
| Var | Default | Meaning |
|---|---|---|
| `DRX_TOKEN` | required, >=32 chars, `[A-Za-z0-9_-]` | secret path segment; server refuses to start without it |
| `DRX_PORT` | 8787 | listen port |
| `DRX_BIND` | 127.0.0.1 | bind address |
| `DRX_KNOWLEDGE_DIR` | `<repo>/knowledge` | markdown root |
| `DRX_PERSONA_FILE` | `<repo>/persona/persona.md` | persona + template |
| `DRX_RATE_LIMIT_PER_MIN` | 60 | per-client requests/min (global cap is 5x) |
| `DRX_TRUST_PROXY` | unset | `1` = key rate limits on `CF-Connecting-IP` (only behind Cloudflare Tunnel) |

## Behaviour notes
- Only `POST /mcp/<token>` is served. Wrong path or token: 404. Other methods on the valid path: 405. Rate limit: 429.
- Stateless: every request builds a fresh server; no sessions, no disk writes. Knowledge and persona load once at startup; restart to pick up edits.
- The token is never logged. Treat the full URL as a password.
