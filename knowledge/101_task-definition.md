# Task definition

Status: FINAL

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
- Define the task with the SMART method:
  - Specific: no vague tasks or goals. Be on point.
  - Measurable: say how the goal will be measured, with numbers.
  - Achievable: the task must be within what the model can do.
  - Relevant: the goal must bring real business value.
  - Time-bound: say when it is needed, or how fast each request must be.

### Decompose the request
Break every request into these parts. Ask the user for anything missing.
- Goal: what must be true when it is done.
- Users and inputs: who uses it, and what comes in.
- Outputs: what must come out, and in what form.
- Success criteria: the metrics, the target numbers, and the baseline today. These become the goal and guards in `303_upgrade-testing`.
- Cost of failure: what a wrong output costs. This sets the risk level for guardrails (`206_project-guardrails`) and test depth (`303_upgrade-testing`).
- Constraints: cost, time, data rules, provider, tools, deadlines (`104_service-levels-cost-time-quality`).
- Requirements, split in two:
  - Functional: what the system must do (extract these fields, classify into these categories, draft a reply for a person to edit).
  - Non-functional: how well it must do it (latency such as p95 under 800 ms at the expected volume, throughput, availability, cost, security). These become service-level targets in `104_service-levels-cost-time-quality`.
- Data: what the system needs to know, how much, and how often it changes.
- Starting examples: a few real inputs with the expected outputs. These start the golden set (see `303_upgrade-testing`).

### Route the task to the right files
After the task is defined, use this table. Read all files that apply.

| If the task... | Read |
|---|---|
| Needs a run mode choice (single call, workflow, agent) | `102_agentic-or-workflow` |
| Needs a model | `103_model-tier-selection`, `203_model-tuning` |
| Has cost, time or quality targets | `104_service-levels-cost-time-quality` |
| Uses tools | `201_tool-usage` |
| Searches a knowledge base | `202_rag-decisions` |
| Repeats large context or runs offline in bulk | `204_cache-and-batch-logic` |
| Sets up the repo | `205_folder-organization` |
| Sets up or rolls out Claude Code (settings, permissions, MCP servers) | `207_claude-code-setup` |
| Handles risk, input or output limits | `206_project-guardrails` |
| Handles users, tokens or personal data | `301_security-and-authentication` |
| Goes live | `302_post-production-monitoring` |
| Changes after launch (model, prompt, upgrade) | `303_upgrade-testing`, `304_optimization` |
| Makes or supports decisions about people, or decides how much to automate | `401_responsible-ai` |
| Must present, record or align a decision with stakeholders | `402_stakeholder-communication` |
| Needs a risk assessment or a regulatory check, or shares Skills or procedures across teams | `403_risk-and-compliance` |
| Must show or report business value | `404_business-value` |

## Decision criteria
- Existing mode: user refers to a repo/path/codebase, or says optimize, manage, fix, extend, upgrade.
- New mode: user says create, start, build from scratch, and no codebase is mentioned.
- Anything else, or mixed signals: ask.
- Analysis is complete only when each item for the chosen mode is either confirmed (from a file or from the user) or explicitly marked "unverified".

## Detailed explanation
A task is well defined when it has a goal, inputs, outputs, success criteria with numbers, a known cost of failure and known constraints. If any of these is missing, the design will be guesswork, so ask before designing. Keep the analysis free of file changes: it only reads, asks and records what is confirmed or unverified.

## Anti-patterns
- Guessing commands instead of reading them from project files.
- Editing files during the analysis step.
- Assuming the project mode instead of asking when it is unclear.
- Treating a new project as if it had existing conventions to inspect, or an existing project as a blank slate.

## Interactions
- Analysis output feeds the approval gate in `102_agentic-or-workflow`.
- Target structure: `205_folder-organization`. Verification: `303_upgrade-testing`.

## Open questions / not yet decided
None. For tasks that are neither a new project nor a change to an existing one, still decompose the request as above, then route it.
