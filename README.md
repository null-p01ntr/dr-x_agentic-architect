<p align="center"><img src="assets/drx_logo.png" alt="Dr. X" width="240"></p>

# Dr. X: architect-advisor MCP server

Read-only remote MCP server (Streamable HTTP) that gives Claude clients agentic-AI architecture decisions,
guardrails and preferences, plus protocols for planning, reviewing and setting up projects. No model calls,
no API keys, no writes. The knowledge base (`knowledge/`) is plain markdown you can read, edit or replace.

## Tools

- `dr_x_brief(task)`: persona + response template + knowledge index (or an "empty" notice). Prompt `dr_x_brief` mirrors it.
- `dr_x_read(topics[])`: returns the requested knowledge files; unknown topics return the valid list.
- `dr_x_suggest(goal)`: NEW project. Returns a protocol the client agent carries out: requirements, ordered decisions D1-D12, plan format, "approved" gate, build, verify.
- `dr_x_review(focus?, areas?)`: EXISTING project. Returns evidence-based checklists (`dev-setup`, `design`, `safety`, `operations`; 50+ checks, each tied to a topic) and a report format. Read-only until the user approves fixes.
- `dr_x_claudify(mode, findings?, templates?)`: sets up `CLAUDE.md`, ADRs (`docs/decisions/`), `.claude/` commands, agents, settings and hooks, `.gitignore`. `existing` merges and never overwrites; `new` follows an approved `dr_x_suggest` plan. `templates: [ids]` fetches only those templates.

Optional `caller` on brief/suggest/review/claudify: `"user"` (default; a person's own session, unchanged) or `"architect"` (an agent that delegates to worker agents; adds `playbooks/architect.md`: questions and approvals relayed to the user, compact handoffs and reports, progress kept visible). **Recommended for multi-agent use: an architect agent on Claude Opus 5.5 at `high` effort; see `docs/ARCHITECT.md`.**

The server still makes no model calls and writes nothing. The three project tools return instructions (`playbooks/`); the connected Claude session does the work under the user's permissions. A test fails if any `knowledge/` topic is not referenced by a playbook, or a playbook cites a topic that does not exist.

## Use it online (nothing to install)

A public instance runs on Cloudflare Workers. It needs no account, token or API key, and it is read-only.

    https://dr-x-agentic-architect.dogac-seyhan.workers.dev/mcp

It is a free-tier, best-effort service with a rate limit and no uptime promise. For anything you depend on, run your own (below).

### claude.ai (web, desktop, mobile)

1. Settings > Connectors > Add custom connector (needs a plan that allows custom connectors).
2. Name: `Dr. X`. URL: the address above. Authentication: none.
3. In a chat, enable it from the `+` menu, then ask for example: "plan it with Dr. X: a support-ticket triage agent".

### Claude Code

    claude mcp add --transport http dr-x https://dr-x-agentic-architect.dogac-seyhan.workers.dev/mcp
    claude mcp list                # dr-x should show as connected

Connectors added on claude.ai with the same account also appear in Claude Code automatically.

**Any other MCP client** that supports Streamable HTTP: point it at the URL above, no authentication.

### Check it from a shell

    curl -s -X POST https://dr-x-agentic-architect.dogac-seyhan.workers.dev/mcp \
      -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

You should see the five tools. Only `POST /mcp` is served; every other path returns 404 and other methods 405.

## Run it yourself

Pick one. Both serve the same tools and the same content from your checkout, so you can edit `knowledge/`,
`persona/` and `playbooks/` first.

### Option A: your own machine or server (Node, with a secret token)

Needs Node.js 20 or newer. Dependencies are pure JavaScript, so any OS or CPU works.

    git clone <this repo> && cd dr-x_agentic-architect
    npm install && npm run build
    export DRX_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")
    npm start                      # listens on 127.0.0.1:8787, MCP at /mcp/$DRX_TOKEN
    claude mcp add --transport http dr-x "http://127.0.0.1:8787/mcp/$DRX_TOKEN"
    npm test

The token is a secret path segment, so treat the full URL like a password. The server refuses to start without
a token unless you explicitly set `DRX_OPEN=1`. To reach it from claude.ai (which connects from the internet) you
need a public HTTPS address in front of it, for example a reverse proxy or a tunnel. `DEPLOY.md` walks through a
Raspberry Pi with systemd and a Cloudflare Tunnel; `deploy/` has the templates. Restart the server after editing
knowledge files.

### Option B: your own public Cloudflare Worker (free, no token)

Same setup as the hosted instance above, under your own Cloudflare account. The Worker has no filesystem, so
`npm run build:worker` inlines `persona/`, `knowledge/` and `playbooks/` into the bundle first.

1. Fork or push this repo to your GitHub account.
2. Cloudflare dashboard > Workers & Pages > Create > import the Git repo. Leave the build command empty and set the
   deploy command to `npx wrangler deploy` (the `[build]` step in `wrangler.toml` does the bundling).
3. Your connector URL is `https://<worker-name>.<your-subdomain>.workers.dev/mcp`. Pushing to the production branch
   redeploys it.

Or deploy from a shell: `export CLOUDFLARE_API_TOKEN=...` (token template "Edit Cloudflare Workers"), then
`npm run deploy:worker`. Try it locally first with `npm run dev:worker`. The in-Worker rate limit is per isolate, so it is
only a soft brake: use a custom domain with a Cloudflare WAF rate-limit rule if you open it widely. Since this
variant has no authentication, anything in your content folders is readable by anyone, so keep private material out.

## Recommended power-user setup: Opus 5.5 as the architect, Dr. X as its toolset

Dr. X is built to be the main toolset of one advisor agent. That agent plans, reviews and decides with Dr. X, and
hands the actual work to cheaper worker agents.

- **Advisor model:** Claude Opus 5.5 (`claude-opus-5-5`) at **`high` effort**, set explicitly. The Opus 5.5 default is
  `medium`, and the architect's plans and verdicts are what every worker builds on. Try `medium` on your own tasks
  and keep it only if your results hold; avoid `xhigh` and `max` unless you have measured a gain.
- **Dr. X connected to the advisor only.** Workers get just the rules that apply, in the handoff, which keeps tokens
  low. They never approve anything; the user approves plans and risky actions.
- **Pass `caller: "architect"`** on `dr_x_brief`, `dr_x_suggest`, `dr_x_review` and `dr_x_claudify`. That adds the
  architect rules: questions and approvals are relayed to you, handoffs and reports stay short and readable.
- **Workers:** a lower tier or lower effort per task class, for example Sonnet for coding. Check current model names
  and prices first.

**Claude Code:** add Dr. X to the architect's session only (online URL or your own, as above), run that session on
Opus 5.5 at high effort, and leave Dr. X out of the worker subagents' tool lists. Starting system prompt:

> You are the architect for this project. You plan and decide with the Dr. X tools and delegate implementation to
> worker agents. Pass `caller: "architect"` to every Dr. X tool that accepts it, and follow the protocol and the
> architect rules they return. The user approves plans and risky actions; workers report to you.

**Claude API (Messages):** use the MCP connector (beta `mcp-client-2025-11-20`) with `model: "claude-opus-5-5"` and
`output_config: {effort: "high"}`:

    mcp_servers: [{type: "url", url: "https://dr-x-agentic-architect.dogac-seyhan.workers.dev/mcp", name: "dr-x"}]
    tools: [{type: "mcp_toolset", mcp_server_name: "dr-x"}]

If you run a token-protected instance, the URL contains the secret: keep it out of logs. The full details and the
reasoning behind each setting are in [`docs/ARCHITECT.md`](docs/ARCHITECT.md).

## Configuration (Node server, environment only)

| Var | Default | Meaning |
| --- | --- | --- |
| `DRX_TOKEN` | required unless `DRX_OPEN=1`, >=32 chars, `[A-Za-z0-9_-]` | secret path segment; server refuses to start without it |
| `DRX_OPEN` | unset | `1` = no token: the endpoint is plain `/mcp`, for a public read-only instance. Cannot be combined with `DRX_TOKEN`. |
| `DRX_PORT` | 8787 | listen port |
| `DRX_BIND` | 127.0.0.1 | bind address |
| `DRX_KNOWLEDGE_DIR` | `<repo>/knowledge` | markdown root |
| `DRX_PERSONA_FILE` | `<repo>/persona/persona.md` | persona + template |
| `DRX_PLAYBOOKS_DIR` | `<repo>/playbooks` | protocols, review checklists, templates |
| `DRX_RATE_LIMIT_PER_MIN` | 60 | per-client requests/min (global cap is 5x) |
| `DRX_TRUST_PROXY` | unset | `1` = key rate limits on `CF-Connecting-IP` (only behind Cloudflare Tunnel) |

The Worker takes no environment variables; its settings live in `wrangler.toml`.

## Behaviour notes

- Node server, token mode: only `POST /mcp/<token>` is served. Open mode and the Worker: only `POST /mcp`. Wrong path or token: 404. Other methods on the valid path: 405. Rate limit: 429. Body over 256 KB: 413.
- Stateless: every request builds a fresh server; no sessions, no disk writes. The Node server loads knowledge and persona once at startup (restart to pick up edits); the Worker has them baked in at deploy time.
- The token is never logged. Treat the full URL as a password.

## Layout

`knowledge/` markdown (see its README) | `persona/persona.md` persona + template | `playbooks/` tool protocols, review checklists, file templates |
`src/` server (`http.ts` Node, `worker.ts` + `fetch-app.ts` Worker) | `scripts/` Worker content bundler | `wrangler.toml` Worker config |
`deploy/` Node/Pi templates | `tests/` | `docs/ARCHITECT.md` architect-agent setup | `docs/verification.md` connector/SDK findings | `DEPLOY.md` Raspberry Pi and Worker deploy | `docs/TUNING.md`
