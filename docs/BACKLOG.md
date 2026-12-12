# Backlog

## Connector icon not shown in claude.ai (parked 2026-12-12)

**State:** The logo is done and live. The README banner uses `assets/drx_logo.png`. The server sends
`serverInfo.icons` (128px PNG data URI, `src/icon.ts`, built from `assets/drx_icon_128.png`).
claude.ai still shows the generic globe for the Dr. X custom connector.

**Why:** claude.ai ignores `serverInfo.icons` for custom connectors; the Claude Docs page on custom
connectors does not mention icons. Tracked upstream: https://github.com/anthropics/claude-ai-mcp/issues/152
(open). Tried by others without success: data URI, https URL, `/favicon.ico`, `<link rel="icon">`.

**Revisit when:** issue #152 is closed or Anthropic documents a connector icon mechanism. Then re-add the
connector and check; the embedded icon may start working with no change.

**Not worth doing (decided):** one commenter reported an icon appearing after adding `logo_uri` to
`/.well-known/oauth-authorization-server`, but another could not reproduce it. Dr. X uses "No sign-in" with a
token in the URL, so fake OAuth metadata could trigger an OAuth flow and break the connector, and it would need a
new Cloudflare rule outside `mcp/*`.

## Multi-agent Claude Code session with Dr. X as reviewer (parked 2026-12-12)

**State:** Design agreed, nothing built in the repo. Executor Sonnet 5.5 at medium effort, advisor Opus 5.5 (no
Fable for now), a `dr-x-reviewer` subagent on Opus at high effort that calls `dr_x_review` / `dr_x_read`, and a
read-only Haiku scout. Loop: brief, suggest, plan, advisor, work, review, fix (max 2 rounds), advisor, finish.
Working in the Cloutist repo as of 2026-12-12 (user confirmed): `claude-arch-session.sh` passes only
`--model sonnet --effort medium --settings` (advisorModel opus + UserPromptSubmit hook); the agents live in
`.claude/agents/` and the pipeline in `CLAUDE.md`. Claude Code 2.1.346 hands the session to a background daemon
that drops `--advisor`, `--agents` and `--append-system-prompt`, so inline flags do not work. `/agents` no longer
lists subagents; ask the session to list its subagent types instead.

**Why:** Dr. X has no model, so it cannot fill the advisor slot. It supplies the rubric; the advisor and the
reviewer supply judgment.

**Revisit when:** the one-line launch has been used on real tasks. Then move the agents, the CLAUDE.md pipeline
section and the UserPromptSubmit hook into a repo or a skill, add an optional Stop-hook gate, and log recurring
findings in docs/TUNING.md. Open: reviewer effort `high` is not set (unsure subagent files accept it); the executor may pick built-in
Explore over `scout`. Copy the setup into other repos when needed.
