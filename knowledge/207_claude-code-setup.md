# Claude Code setup

Status: FINAL

## Applies when
Setting up Claude Code for one developer or rolling it out to a team: where each setting goes, how team-wide rules are enforced, how MCP servers are registered, and how to diagnose a setup that does not behave as expected.

Facts here are for Claude Code, checked against its documentation in December 2026. Recheck them after major Claude Code releases.

## Principles / rules

### Settings scopes
| Scope | Where | Who it applies to | Use it for |
|---|---|---|---|
| Managed | `managed-settings.json`, an MDM or OS policy, or server-managed settings from the admin console | The whole organization, set by admins | Security and compliance rules that nobody may weaken |
| Command line | `--settings` flag | One session | Temporary overrides, CI runs |
| Local | `.claude/settings.local.json` | One person, one repo. Kept out of git | Personal settings for this repo |
| Project | `.claude/settings.json` | Everyone on the repo. Committed | Team permissions, hooks, shared settings |
| User | `~/.claude/settings.json` | One person, all repos | Personal preferences that follow the engineer (theme, response language, preferred model) |

- Precedence, highest first: managed, command line, local, project, user. On the same key, the higher scope wins.
- List settings, such as permission rules, merge across files instead of replacing each other.
- Nothing in user, project or local settings, or in `--settings`, overrides a managed key. Only managed settings enforce. A project setting is a shared default: a local file can override it.
- Put each setting at the narrowest scope that matches who it is for: one person goes in user or local, the team on a repo goes in project, a non-negotiable organization rule goes in managed.
- Secrets never go in committed files (`.claude/settings.json`, `.mcp.json`, `CLAUDE.md`). Use environment variables, an `apiKeyHelper` script, or `${VAR}` references in MCP config, backed by a secret manager (see `301_security-and-authentication`).
- `.claude/settings.local.json` stays out of git. Claude Code adds it to the global git excludes when it creates the file itself. A file made by hand needs a `.gitignore` entry (see `205_folder-organization`).

### Permission rules
- Rules are checked deny first, then ask, then allow. The first match decides.
- A deny at any scope cannot be allowed by another scope.
- To diagnose an unexpected denial: open `/permissions`, which lists every rule and the file it comes from. Find the rule that matches the action and decide whether the denial is intended. Change only that rule, at the scope it belongs to.
- A denial that comes from managed settings is policy. Ask the admins. Do not work around it.
- Never fix a denial by turning permissions off, granting broad access (such as unrestricted Bash), or retrying the same action.

### MCP servers
| Scope | Stored in | Shared with the team |
|---|---|---|
| Local (default) | `~/.claude.json`, for the current project | No |
| Project | `.mcp.json` at the repo root | Yes, through version control |
| User | `~/.claude.json`, for all projects | No |

- Team-shared servers go in project scope (`.mcp.json`), committed and reviewed. Personal servers go in local or user scope.
- A project server needs approval the first time. Until then, `claude mcp list` shows it as pending approval.
- `claude mcp list` shows each server as connected, needing authentication, or failed to connect. `/mcp` inside a session shows status and can reconnect.
- A newly added server that does not show up in the session: check that it is listed, approved and connected. Then reconnect with `/mcp` or restart the session.

### Diagnosing setup problems
- Gather evidence before changing anything. Reproduce with the smallest case that fails, and change one variable at a time.
- Diagnostic commands:
  - `/doctor` checks the installation, settings, extensions and context use. Use `claude doctor` from the shell when `claude` will not start.
  - `/status` shows which settings sources are loaded.
  - `claude mcp list` and `/mcp` show MCP server status. `claude --debug=mcp` shows the MCP log.
  - `claude --safe-mode` shows whether a plugin, MCP server or hook causes the problem.
- Operating-system permission prompts on first launch (file, network or keychain access) can make the first run fail. If later runs work, that is expected first-run behavior. Confirm that later runs succeed and write it into the onboarding guide.
- Roll back a version or escalate to vendor support only after reproducing the problem. Attach the evidence.

### Team rollout
- Managed: the security and compliance rules nobody may weaken (for example deny rules for sensitive paths, features turned off for the organization).
- Project, committed and reviewed: shared MCP servers, permission rules and hooks.
- User or local: personal preferences. Never in project files.
- Shared configuration lives in version control, so every change is reviewed and traceable.
- Put AI help where developers already work (the editor and the terminal). Sending requests through a separate tool, such as a chat bot, adds context switching and slows the work. Get auditability from logging, not by routing work through a separate channel.

## Decision criteria
Where does a setting go?

| The setting applies to | It must be enforced | Scope |
|---|---|---|
| The whole organization | Yes | Managed |
| Everyone on the repo | No | Project (`.claude/settings.json`; MCP servers in `.mcp.json`) |
| One person, one repo | No | Local |
| One person, all repos | No | User |
| One run | No | Command line |
| A secret | - | No settings file: environment variable or secret manager |

## Detailed explanation
The scopes separate two questions: who a setting is for, and whether anyone may change it. Project scope answers the first for a team, but not the second, because a local file wins over it. A rule that must hold for every engineer, such as a security hardening flag, belongs in managed settings. A rule in a CI environment variable only holds in that pipeline, not on engineers' machines.

Most setup problems come from a setting at the wrong scope, a rule in a higher scope that wins, or a server that is not registered or approved. The diagnostic commands show which of these it is, so look before changing.

## Anti-patterns
- Personal preferences (theme, language) in project scope.
- Team MCP servers in user scope, so each engineer configures them differently.
- Security rules in project or local scope when they must not be weakened.
- API keys in `.claude/settings.json` or `.mcp.json`.
- Turning off permissions or granting unrestricted Bash to get past one denial.
- Drastic resets (reinstalling, removing every MCP server, wiping all settings) before a targeted check.
- Rolling back or escalating before reproducing and collecting evidence.

## Interactions
- Security (301): secrets, least privilege and the committed-versus-personal settings rule.
- Folder organization (205): where `.claude/` files live and what is ignored by git.
- Tool usage (201): slash commands, subagents and hooks that these settings load.
- Guardrails (206): approvals and limits for the project's own model, which these settings do not replace.

## Open questions / not yet decided
None. The exact managed-settings file locations depend on the operating system. See the Claude Code documentation.
