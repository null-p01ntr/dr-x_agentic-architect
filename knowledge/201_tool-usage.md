# Tool usage

Status: DRAFT (partially written; seeded from the repo-optimization prompt)

<!-- Questions this file should answer:
- Tool granularity, descriptions, permissions, idempotency, error contracts.
- Cap on number of tools; when to build a tool vs put it in the prompt.
-->

## Applies when
Defining slash commands, subagents, hooks or scripts, for a new project or an existing one.

## Principles / rules
- Recurring jobs become slash commands in `.claude/commands/` (e.g. add a new module, prepare a PR, write tests).
- Jobs that need a separate context become subagents in `.claude/agents/` (e.g. code-reviewer, test-writer).
- Team-shared permissions and hooks live in `.claude/settings.json`.
- Never invent a command or script. Run it and verify it works before documenting or relying on it.

## Decision criteria
- Repeated task, same context: slash command.
- Task that benefits from isolated context: subagent.

## Detailed explanation


## Anti-patterns
- Documenting commands that were never run.
- Creating empty command or agent files as placeholders.

## Interactions
- Permissions and hooks: `301_security-and-authentication`.
- Where these files live: `205_folder-organization`.

## Open questions / not yet decided
Not decided yet: tool granularity, error contracts, cap on tool count.
