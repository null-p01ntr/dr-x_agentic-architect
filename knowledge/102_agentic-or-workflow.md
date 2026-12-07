# Agentic or workflow approach

Status: DRAFT (partially written; seeded from the repo-optimization prompt)

<!-- Questions this file should answer:
- Criteria for a fixed pipeline vs an autonomous loop (determinism, known step count, error tolerance).
- What is the default, and what justifies deviating?
-->

## Applies when
Creating a new project or changing an existing one, once the project mode is known (see `101_task-definition`).

## Principles / rules
- Use a phased workflow with a human approval gate, not an open-ended autonomous loop:
  1. Analysis (read-only: the existing code for an existing project, the requirements for a new one).
  2. Plan, then wait for explicit approval.
  3. Implementation.
  4. Verification.
- Do not start implementation until the user says "approved".
- The plan must contain:
  - Target structure, with the reason each folder exists.
  - Existing project only: files to move or rename, with breakage risk.
  - New files to create.

## Decision criteria
- New project: always gate the plan (structure and stack) before scaffolding.
- Existing project: gate any change that moves or renames files, overwrites existing config, or otherwise cannot be trivially reverted.

## Detailed explanation


## Anti-patterns
- Implementing before explicit approval.
- A plan that omits breakage risk for moves and renames.

## Interactions
- Phase 1 is defined in `101_task-definition`; phase 4 in `303_upgrade-testing`.
- Target layout: `205_folder-organization`.

## Open questions / not yet decided
Not decided yet: criteria for choosing an autonomous loop instead of a gated workflow.
