# Upgrade testing

Status: DRAFT (partially written; seeded from the repo-optimization prompt)

<!-- Questions this file should answer:
- How to prove a change or upgrade did not break the project.
- What the final report must contain.
-->

## Applies when
After creating a project or after any restructure or configuration change to an existing one, before declaring it done.

## Principles / rules
- Run every command listed in `CLAUDE.md` and show that it works.
- Existing project: existing code must keep working after the change.
- New project: everything that was scaffolded builds and runs.
- Finish with a short report: which files changed, what was done and why.

## Decision criteria
A change is done only when every documented command has been run successfully. If one fails, fix the documentation or the change.

## Detailed explanation


## Anti-patterns
- Documenting commands that were not run.
- Reporting completion without proof.

## Interactions
- Commands come from `101_task-definition`. Layout comes from `205_folder-organization`.

## Open questions / not yet decided
Not decided yet: testing model or prompt upgrades. This file currently covers only project creation and repo changes.
