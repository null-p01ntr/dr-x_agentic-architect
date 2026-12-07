# Model tuning

Status: DRAFT (partially written; seeded from the repo-optimization prompt)

<!-- Questions this file should answer:
- Escalation order: prompting, few-shot, fine-tuning.
- See also docs/TUNING.md.
-->

## Applies when
Writing `CLAUDE.md` for a new project, or revising it in an existing one.

## Principles / rules
- Write `CLAUDE.md` as configuration, not documentation.
- Keep it under 150 lines. Anything longer moves to `docs/` and is referenced.
- Reference detail with `@docs/...` paths. Never copy the content in.
- Include only project-specific rules and a "don't" list. No generic software advice.
- New project: write it once the commands exist and have been verified.
- Existing project: read the current file first and show the diff before overwriting (see `205_folder-organization`).

## Decision criteria
If a line would be equally true for any project, remove it.

## Detailed explanation
`CLAUDE.md` contents:
- 2-3 sentence project purpose.
- Table of commands that were verified to work.
- Architecture summary: where each kind of work is done and where data flows.
- Project-specific rules and "don't" list.
- File references for anything that needs detail.

## Anti-patterns
- Generic best-practice text.
- Pasting long documents into `CLAUDE.md`.

## Interactions
- Layout and `docs/`: `205_folder-organization`. Command verification: `303_upgrade-testing`.

## Open questions / not yet decided
Not decided yet: escalation order for prompting, few-shot and fine-tuning.
