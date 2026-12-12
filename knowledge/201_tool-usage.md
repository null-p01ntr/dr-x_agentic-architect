# Tool usage

Status: FINAL

## Applies when
Defining tools for the project itself (functions the model can call), and defining slash commands, subagents, hooks or scripts for Claude Code development, in a new or existing project.

## Principles / rules

### Claude Code development files
- Recurring jobs become slash commands in `.claude/commands/` (e.g. add a new module, prepare a PR, write tests).
- Jobs that need a separate context become subagents in `.claude/agents/` (e.g. code-reviewer, test-writer).
- Team-shared permissions and hooks live in `.claude/settings.json`.
- Never invent a command or script. Run it and verify it works before documenting or relying on it.

### Tools the project's model calls
- Granularity: one tool per clear job. Group closely related operations into one tool with a clear parameter. Do not create many near-duplicate tools, and do not make one tool that does unrelated things.
- Descriptions: say what the tool does, when to use it, when not to, and what each parameter means. The model chooses tools from the description alone.
- Names: short, specific and distinct from each other.
- Error contract: return errors in a clear structure that says what failed and what the model can do next. Never return an empty result for a failure.
- Idempotency: make tools safe to call twice where possible. If not, say so in the description and require approval.
- Permissions: each tool gets the least privilege it needs, with separate read and write tools (see `301_security-and-authentication`). Destructive tools need approval (see `206_project-guardrails`).
- Validate every tool input in code before running it. Treat tool results as untrusted data.
- Common tools stay loaded in context. Rarely used tools load on demand.
- The tool list is the first part of the cached prefix. Keep its content and order fixed during a session. Adding, removing or reordering tools resets the whole cache (see `204_cache-and-batch-logic`). Load rarely used tools on demand in a way that does not change the existing list.

## Decision criteria
- Repeated task, same context: slash command.
- Task that benefits from an isolated context: subagent.
- Build a tool when the model needs fresh data, a real action, or an exact computation. Put the information in the prompt when it is small, stable and always needed.
- Pick how to package a capability by what it is:

| The capability is | Package it as |
|---|---|
| Procedural knowledge: a fixed procedure, instructions, examples, templates, with no live system calls | A Skill. It loads when relevant and works the same in claude.ai, the API and Claude Code |
| Access to a live system: fresh data, actions, authentication against company systems | An MCP server, or a tool in the application |
| A stateless, latency-sensitive request to one service | A direct API call from code |
| Stateful, longer-running work handed to another agent | Agent-to-agent handoff |

- Use MCP when the same integration must work from several AI clients. It is a standard protocol, so each client does not need its own custom integration.
- Choose by the interaction (knowledge or live system, stateless or stateful, one client or many). Vendor documentation, the team's past experience and encryption in transit are not what decides it. Encryption is a baseline requirement for every option.
- Who owns and reviews shared Skills: `403_risk-and-compliance`.
- Cap: keep about 20 tools or fewer in context at once. Measure tool choice accuracy with the eval (see `303_upgrade-testing`) and tighten the cap if it drops.
- Above the cap, or when tool choice accuracy or latency gets worse as tools are added, find out why the list grew before choosing a fix. Each finding points to a different fix:

| Finding | What it shows | Fix |
|---|---|---|
| The tools serve distinct domains (separate workflows, case types or teams) | The agent holds several jobs at once | Split by domain: one focused agent or subagent per domain, each with its own small tool list (see `102_agentic-or-workflow`) |
| Some tools are not called over a long period of traffic | Dead weight | Remove them |
| Tool descriptions overlap | Wrong picks between similar tools | Merge the tools or sharpen the descriptions. This is a fix in place, not a reason to split the agent |
| Some tools are needed only rarely | Context bloat | Load them on demand without changing the existing list (see `204_cache-and-batch-logic`) |

- Split by domain before adding a router. A router model placed in front of the agent to filter its tool list adds a model call to every request: more latency, more cost and one more failure point. It treats the symptom and leaves the overloaded agent as it is.
- After a split, send each request to its domain in code when the input already says which one it is (a case type, a form, a queue). Use a model classifier only when it does not, and show with the eval that its gain is worth the extra call.

## Detailed explanation
Tool descriptions are part of the prompt. They cost tokens on every request, and they decide which tool the model picks. Long or vague descriptions raise cost and cause wrong calls. Review them like prompts: test, shorten, retest.

Track wrong tool choices, wrong parameters and failed calls in monitoring (see `302_post-production-monitoring`).

## Anti-patterns
- Documenting commands that were never run.
- Creating empty command or agent files as placeholders.
- Bloating the context:
  - Unnecessary tools called.
  - Wrong parameters passed.
  - Rarely used tools loaded into the context.
- Vague tool descriptions, or two tools that do almost the same thing.
- One agent holding the tools of several distinct domains.
- Adding a router model in front of an overloaded agent instead of splitting it by domain.
- Splitting an agent because tool descriptions overlap, when merging tools or sharpening the descriptions is the fix.
- Tools that fail silently or return empty results on errors.
- A tool list that changes during a session, which breaks caching.
- Giving a tool more access than its job needs.

## Interactions
- Cache and batch: `204_cache-and-batch-logic`. A changing tool list breaks the cache.
- Permissions, hooks and tokens: `301_security-and-authentication`. Approvals and limits: `206_project-guardrails`.
- Agent design: `102_agentic-or-workflow`. Splitting an agent by domain follows its multi-agent rule, and every added model call costs latency. Where these files live: `205_folder-organization`.

## Open questions / not yet decided
None. The tool cap is a starting value. Tune it with the tool-choice eval.
