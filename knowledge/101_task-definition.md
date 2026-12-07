# Task definition

Status: DRAFT (partially written; seeded from the repo-optimization prompt)

<!-- Questions this file should answer:
- How do you decompose a request?
- What makes a task well-defined (inputs, outputs, success criteria, cost of failure)?
- What must be clarified before any design starts?
-->

## Applies when
The first step of every task, before designing or changing anything. The task may create a new project or work on an existing one, so classify the project mode first.

## Principles / rules
- Classify the project mode from the user's input before anything else: **new** (create a project from scratch) or **existing** (optimize, manage, fix, extend or upgrade a codebase).
  - Primary evidence: the user's wording and any repo, path or codebase they refer to.
  - Secondary evidence: what is actually in the working directory.
  - If the mode is unclear, or the two kinds of evidence disagree, ask the user. Do not assume.
- Analyze first. The analysis step touches no files.
- **Existing project:** establish current state before proposing anything:
  - Directory tree (excluding build and dependency folders), language/framework, package manager.
  - Real commands: build, test, lint, format, dev server, migration.
  - Existing guidance files (CLAUDE.md, AGENTS.md, .cursorrules, README, docs): whether they exist and what they say.
  - Unwritten conventions: folder logic, naming, error handling, test patterns.
- **New project:** there is no code to inspect, so the analysis step is requirements: goal, users, constraints, language/framework preferences, success criteria. Ask about anything missing.
- Verify, don't guess. In an existing project, confirm commands from `package.json`, `Makefile`, `pyproject.toml` and similar. Anything that cannot be confirmed is marked "unverified". In a new project, commands do not exist yet: define them as they are created and verify them then.

## Decision criteria
- Existing mode: user refers to a repo/path/codebase, or says optimize, manage, fix, extend, upgrade.
- New mode: user says create, start, build from scratch, and no codebase is mentioned.
- Anything else, or mixed signals: ask.
- Analysis is complete only when each item for the chosen mode is either confirmed (from a file or from the user) or explicitly marked "unverified".

## Detailed explanation


## Anti-patterns
- Guessing commands instead of reading them from project files.
- Editing files during the analysis step.
- Assuming the project mode instead of asking when it is unclear.
- Treating a new project as if it had existing conventions to inspect, or an existing project as a blank slate.

## Interactions
- Analysis output feeds the approval gate in `102_agentic-or-workflow`.
- Target structure: `205_folder-organization`. Verification: `303_upgrade-testing`.

## Open questions / not yet decided
Not decided yet: how to decompose and scope tasks beyond project creation and optimization.
