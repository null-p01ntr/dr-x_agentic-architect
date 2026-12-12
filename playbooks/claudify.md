# Dr. X protocol: claudify

Make a project Claude Code compatible: `CLAUDE.md`, ADRs and `docs/`, `.claude/` files, `.gitignore`. You carry this out with your own tools. Dr. X never reads or writes the user's files.

Modes: `existing` retrofits a repo and never overwrites. `new` is used right after the `dr_x_suggest` plan is approved; the layout is created directly. Steps tagged [existing] apply only to that mode.

## Rules
- Read the topics named below with `dr_x_read`: `205_folder-organization`, `203_model-tuning`, `201_tool-usage`, `301_security-and-authentication`, `102_agentic-or-workflow`, `303_upgrade-testing`.
- Create only what will have real content. No empty placeholder files or folders. Every item has a stated reason.
- Never invent a command, script or hook. Run it and see it work before writing it down.
- Fetch a template with `dr_x_claudify` and its `templates` argument when you reach the step that needs it. Fetch only those.
- Never put secrets in any file.

## Step 0: Analyze (no changes) [existing]
Establish the current state as in `101_task-definition`: tree, stack, real commands (confirmed from project files), existing guidance files, conventions. If findings from `dr_x_review` were given, treat the failing DEV-* ids as the work list and skip what already passes. Report what you will skip and why.

## Step 1: Plan and gate
List every file to create or change, with the reason and, for changes, the breakage risk. Target layout: `CLAUDE.md` at the root; `.claude/commands/`, `.claude/agents/`, `.claude/settings.json`; `docs/` for specs, ADRs and long references.
- [existing] A pure addition of a new file needs no extra approval beyond the plan being shown. Anything that moves or renames files, overwrites existing config, or cannot be trivially undone needs the user's explicit "approved" first (`102_agentic-or-workflow`).
- [new] The approved `dr_x_suggest` plan is the approval.

## Steps
| Step | Action | Template |
|---|---|---|
| C1 | `CLAUDE.md` (`203_model-tuning`). [existing] Read the current file first; if it exists, merge into it and show the diff before applying; never delete it. [new] Write it once the commands exist and are verified. Keep it under 150 lines; move detail to `docs/` and link with `@docs/...`. Include only project-specific rules and a "don't" list. | `claude-md` |
| C2 | ADRs in `docs/decisions/NNNN-short-slug.md`, zero-padded sequence (`205_folder-organization`); what each must state: `402_stakeholder-communication`. [new] One per decision from the plan. [existing] Record only decisions visible in code, config or docs; mark them "recorded retroactively"; where the rationale is unknown, write "unknown" and ask the user. Never invent rationale. If an ADR folder already exists under another name, use it. | `adr` |
| C3 | `.claude/commands/<name>.md` for recurring jobs (`201_tool-usage`). Only for a job that really recurs and that you can run. | `command` |
| C4 | `.claude/agents/<name>.md` for jobs that need a separate context. Least-privilege tool list. | `agent` |
| C5 | `.claude/settings.json` for team-shared permissions and hooks (`301_security-and-authentication`). Allow only commands verified in this project. [existing] If the file exists, merge and show the diff. Each hook runs code with the user's rights: show the exact command, get the user's approval for that hook, and run it once to verify it. No hooks without a verified command. | `settings-json`, `hook` |
| C6 | `.gitignore`: add `.claude/settings.local.json`. Keep existing entries. | none |
| C7 | [existing] Moves and renames: only if every import and reference still resolves afterwards. Otherwise leave the file and tell the user. | none |

Memory: the Dr. X knowledge base has no recorded rule for memory files. Do not create any. Tell the user this is not yet decided.

## Verify
Read: `303_upgrade-testing`.
- Run every command listed in `CLAUDE.md` and show that it works. If one fails, fix the document or the change.
- [existing] Existing code and tests must still work. [new] Everything scaffolded builds and runs.
- Check no empty files exist, `settings.local.json` is ignored, and each hook runs.
- [existing] If findings were given, re-check each DEV-* id and report its new status.
- Finish with a short report: files created or changed, what was done, and why.
