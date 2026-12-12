# Recommended setup: an architect agent on Dr. X

Dr. X works in two ways. Both are supported, and the first is unchanged:

1. **Direct**: a person's own Claude session (claude.ai, phone, Claude Code) calls the tools. `caller` is left out
   (or `"user"`).
2. **Architect agent (recommended for multi-agent work)**: one agent plans and decides with Dr. X and hands the work
   to worker agents. It passes `caller: "architect"` on `dr_x_brief`, `dr_x_suggest`, `dr_x_review` and
   `dr_x_claudify`.

## The recommended configuration
| Part | Setting | Why |
|---|---|---|
| Architect model | Claude Opus 5.5 (`claude-opus-5-5`) | Flagship tier for multi-step reasoning, analysis and high-risk decisions (`103_model-tier-selection`). |
| Architect effort | `high`, set explicitly | The Opus 5.5 API default is `medium`. Architecture decisions and review verdicts are the work every worker builds on, so start capable (`203_model-tuning`). |
| Step down | test `medium` on real tasks | Opus 5.5 at `medium` often matches the previous Opus at `high`. Keep `medium` if your eval holds (`303_upgrade-testing`). |
| Avoid | `xhigh` / `max` unless measured | Opus 5.5 thinks more per turn at those levels: longer turns and more tokens for gains you must prove. |
| Thinking | leave on (it cannot be disabled on Opus 5.5) | Size `max_tokens` for thinking plus the reply. |
| Dr. X connection | architect only | Workers get only the rules that apply, in the handoff. |
| Workers | lower tier or effort per task class | Routing by task (`103_model-tier-selection`); e.g. coding at Sonnet tier, reading-heavy work at Fast tier. Verify current names and prices first. |

## What `caller: "architect"` changes
The tools return everything they return today, plus `playbooks/architect.md`:
- **Questions and approvals go to the user.** The architect asks the user directly and waits. Only the user's own
  "approved" counts; workers never approve, and each approval action in `206_project-guardrails` is asked one at a
  time.
- **Fewer tokens between agents.** Only the architect calls Dr. X. Handoffs carry task, scope, applicable rules (one
  line each with topic id), verify command and what to ask first. Reports carry status, changed files, verification
  and open items. No whole topics, task restatements or full logs pass between agents.
- **Visible to the user.** Handoffs and reports are plain language a person can read cold. The architect posts one
  line per handoff and per report in its replies, and shows any handoff or report verbatim on request.

## Architect system prompt (starting point)
Keep it short; the Dr. X tools carry the protocol.

> You are the architect for this project. You plan and decide with the Dr. X tools and delegate implementation to
> worker agents. Pass `caller: "architect"` to every Dr. X tool that accepts it, and follow the protocol and the
> architect rules they return. The user approves plans and risky actions; workers report to you.

## Wiring examples
- **Claude API (Messages)**: MCP connector with beta `mcp-client-2025-11-20`:
  `mcp_servers: [{type: "url", url: "https://<DRX_HOSTNAME>/mcp/<TOKEN>", name: "dr-x"}]` plus
  `tools: [{type: "mcp_toolset", mcp_server_name: "dr-x"}]`, with `model: "claude-opus-5-5"` and
  `output_config: {effort: "high"}`. The URL contains the secret: keep it out of logs.
- **Claude Code**: add the server to the architect's session only (`claude mcp add --transport http dr-x <URL>`),
  run the session on Opus 5.5 at high effort, and leave Dr. X out of the worker subagents' tool lists.

The tool list and tool results are deterministic (no timestamps or ids), so the architect's prompt prefix caches well.
