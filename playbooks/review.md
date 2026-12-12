# Dr. X protocol: review (existing project)

You carry this protocol out with your own tools. Dr. X never reads or writes the user's files.

## Rules
- Phases 1 to 3 are read-only. Do not edit, move, create or delete anything.
- Every check ends in one status: PASS, FAIL, N/A or UNVERIFIED. Never mark PASS without evidence (a file path with line, or command output). A check you cannot confirm is UNVERIFIED, not PASS.
- Read the topic named at the top of each checklist with `dr_x_read` (full topic id) before judging its checks. Name the principle (topic title) on every FAIL.
- If the knowledge base has nothing on a point, say so. Never invent a rule.
- Do not judge the project against rules it does not need: mark checks N/A with a reason.

## Phase 1: Confirm the mode and establish the current state
Read: `101_task-definition`.
1. Confirm the project is existing (the user names a repo, path or codebase, or says fix, optimize, extend, upgrade, review). If unclear, ask.
2. Establish, without touching files:
   - Directory tree, excluding build and dependency folders; language, framework, package manager.
   - Real commands (build, test, lint, format, dev server, migration), confirmed from `package.json`, `Makefile`, `pyproject.toml` and similar. A command not confirmed is "unverified".
   - Guidance files: `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, README, docs, and what they say.
   - Unwritten conventions: folder logic, naming, error handling, test patterns.
3. Decide scope:
   - Dev setup checks (Claude Code files, repo hygiene) always apply.
   - Runtime checks (design, safety, operations) apply only if the project calls a model at runtime or exposes tools to one. Otherwise mark them N/A with the reason.
   - If the project calls a model, find how the model, tier and effort changed over time (docs, change log, version control). If there is no record, ask the user.
4. Ask for the risk level if it is not evident: cost of failure (low, medium, high) from `206_project-guardrails`. It sets severity below.

## Phase 2: Run the checklists
The checklists follow this protocol, one per area. Each row: id, what to inspect, passes when, topic number. Work through each row and record status plus evidence. In the tables, a three-digit number such as 204 means the topic id that starts with it, listed in that checklist's Read line.

## Phase 3: Report
Present exactly:
1. **State**: mode, stack, commands (confirmed or unverified), risk level.
2. **Summary**: counts of PASS, FAIL, N/A, UNVERIFIED per area.
3. **Findings**, most severe first. For each: check id with what it checks in a few words, status, evidence, why it matters (principle), the fix, and the breakage risk of the fix.
   - High: safety or security failures on a medium or high risk system, secrets in the repo, an agent with no caps or approvals.
   - Medium: missing measurement, tests or monitoring; wrong run mode or tier without evidence.
   - Low: layout, documentation and convention gaps.
4. **Unverified**: what you could not confirm and what is needed to confirm it.
5. **Next steps**: offer the fixes, grouped. Structural gaps (DEV-* ids) go to `dr_x_claudify` with mode `existing`. Design and runtime gaps follow Phase 4.
Stop after the report. Do not start fixes unless the user asks.

## Phase 4: Fix (only if the user asks)
Read: `102_agentic-or-workflow`, `205_folder-organization`, `304_optimization`.
- Gate (see `102_agentic-or-workflow`): any change that moves or renames files, overwrites existing config, or cannot be trivially reverted needs a plan first, then the user's explicit "approved". The plan lists each change with its reason and breakage risk.
- Never delete an existing `CLAUDE.md`. Show the diff before overwriting any file.
- Existing code must keep working. If a move would break imports, do not move it; report it.
- Structural fixes: call `dr_x_claudify` with mode `existing` and pass the failing DEV-* ids as findings.
- Behavior, cost or quality fixes: change one lever at a time, in the order of `304_optimization`, and measure before and after as in `303_upgrade-testing`.

## Phase 5: Verify
Read: `303_upgrade-testing`.
- Re-run every check that was FAIL and show the new status with evidence.
- Run every command listed in `CLAUDE.md` and show that it works. Existing code must still work.
- Finish with a short report: files changed, what was done, and why.
