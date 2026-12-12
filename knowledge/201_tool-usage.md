# Tool usage

Status: FINAL

<!-- Questions this file should answer:
- Tool granularity, descriptions, permissions, idempotency, error contracts.
- Cap on number of tools; when to build a tool vs put it in the prompt.
-->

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
- Cap: keep about 20 tools or fewer in context at once. Above that, load rarely used tools on demand or split the work across subagents. Measure tool choice accuracy with the eval (see `303_upgrade-testing`) and tighten the cap if it drops.
- More than one tool with an overlapping purpose: merge them or sharpen the descriptions.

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
- Tools that fail silently or return empty results on errors.
- A tool list that changes during a session, which breaks caching.
- Giving a tool more access than its job needs.

## Interactions
- Cache and batch: `204_cache-and-batch-logic`. A changing tool list breaks the cache.
- Permissions, hooks and tokens: `301_security-and-authentication`. Approvals and limits: `206_project-guardrails`.
- Agent design: `102_agentic-or-workflow`. Where these files live: `205_folder-organization`.

## Open questions / not yet decided
None. The tool cap is a starting value. Tune it with the tool-choice eval.
