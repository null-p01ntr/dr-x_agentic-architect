# Security and authentication

Status: DRAFT (partially written; seeded from the repo-optimization prompt)

<!-- Questions this file should answer:
- Prompt injection, least privilege, human approval gates, PII/data handling, logging rules.
- Who authenticates to what (user-agent, agent-tool, service-service); token scope and lifetime; OAuth vs static tokens.
-->

## Applies when
Configuring permissions and hooks, in a new or existing project, or deciding what is committed to the repo.

## Principles / rules
- Team-shared permissions and hooks go in `.claude/settings.json` (committed).
- Personal overrides go in `settings.local.json`, which is listed in `.gitignore` and never committed.
- Destructive or overwriting changes need a human checkpoint (see `102_agentic-or-workflow`). In an existing project, existing files are never deleted, and overwrites show a diff first.

## Decision criteria


## Detailed explanation


## Anti-patterns
- Committing `settings.local.json`.

## Interactions
- `201_tool-usage` for hooks and commands.

## Open questions / not yet decided
Not decided yet: prompt injection, PII handling, authentication model, token scope and lifetime.
