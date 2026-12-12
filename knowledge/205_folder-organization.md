# Folder organization

Status: FINAL

<!-- Questions this file should answer:
- Target folder structure for an agentic-development repo and why each folder exists.
- What may be moved or renamed, and what must not break.
-->

## Applies when
Creating the structure of a new project, or restructuring an existing one, for agentic development with Claude Code.

## Principles / rules
- Target layout:
  - `CLAUDE.md` at the repo root.
  - `.claude/commands/`, `.claude/agents/`, `.claude/settings.json`.
  - `docs/` for specs, architecture decision records (ADRs) and long references. `CLAUDE.md` links to them.
- Every folder in the plan has a stated reason.
- Existing project only:
  - Existing code must keep working. If a move would break import paths, do not move it; report it.
  - Never delete an existing `CLAUDE.md`. Show the diff before overwriting.
- New project: create the target layout directly, but only the parts that will have content.
- Both: no empty placeholder files. Do not create a folder that has no content.
- Add `settings.local.json` to `.gitignore`.

## Decision criteria
Existing project: move or rename a file only if imports and references still resolve afterwards. Otherwise leave it and tell the user.

## Detailed explanation
The layout keeps three things apart: instructions for Claude (`CLAUDE.md`, `.claude/`), long reference material (`docs/`), and the project's own code. `CLAUDE.md` stays short and links to `docs/`. A folder exists only when it holds real content, so the plan lists a reason for each one.

## Anti-patterns
- Empty placeholder files or folders.
- Overwriting an existing `CLAUDE.md` without showing the difference.
- Moves that break import paths.

## Interactions
- `CLAUDE.md` content rules: `203_model-tuning`. Command and agent files: `201_tool-usage`.
- Shared vs local settings: `301_security-and-authentication`.

## Open questions / not yet decided
None. For a new project, follow the standard layout of the chosen language or framework for source code and tests. Add the Claude Code layout above on top. Do not invent a custom layout.
