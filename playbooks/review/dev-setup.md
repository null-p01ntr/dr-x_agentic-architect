## Checklist: dev-setup (always applies)
Read: `203_model-tuning`, `205_folder-organization`, `201_tool-usage`, `301_security-and-authentication`, `303_upgrade-testing`, `207_claude-code-setup`.

| Id | Inspect | Passes when | Topic |
|---|---|---|---|
| DEV-1 | `CLAUDE.md` at the repo root | Exists and reads as configuration, not documentation | 203 |
| DEV-2 | Length and links of `CLAUDE.md` | Under 150 lines; long detail lives in `docs/` and is referenced with `@docs/...`, not copied | 203 |
| DEV-3 | Content of `CLAUDE.md` | Has purpose (2-3 sentences), verified commands, architecture summary, project-specific rules and a "don't" list. No generic advice (a line true for any project is removed) | 203 |
| DEV-4 | Every command in `CLAUDE.md` | Each exists in a project file (`package.json`, `Makefile`, ...) and was run successfully | 201, 203, 303 |
| DEV-5 | `.claude/commands/` and `.claude/agents/` | Recurring jobs are commands; isolated-context jobs are subagents; no invented commands; no empty placeholder files | 201, 205 |
| DEV-6 | `.claude/settings.json` | Team-shared permissions and hooks live here; every hook runs a command that exists; no secrets | 201, 301 |
| DEV-7 | `.gitignore` and git index | `settings.local.json` is ignored and not committed | 205, 301 |
| DEV-8 | `docs/` | Holds specs, ADRs and long references; `CLAUDE.md` links to them | 205 |
| DEV-9 | ADRs | Main architecture decisions are recorded as ADRs under `docs/` (Status, Context, Decision, Consequences, Applies when) | 205 |
| DEV-10 | Whole tree | No empty placeholder files or folders | 205, 201 |
| DEV-11 | Repo, `CLAUDE.md`, prompts, logs | No secrets or credentials; environment variables or a secret manager are used | 301 |
| DEV-12 | Project layout | Existing code kept its structure; nothing was moved in a way that breaks imports | 205 |
