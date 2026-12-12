# Security and authentication

Status: FINAL

<!-- Questions this file should answer:
- Prompt injection, least privilege, human approval gates, PII/data handling, logging rules.
- Who authenticates to what (user-agent, agent-tool, service-service); token scope and lifetime; OAuth vs static tokens.
-->

## Applies when
Configuring permissions, authentication and hooks in a new or existing project, deciding what is committed to the repo, or handling user data. Input and output guardrails, injection defense and execution limits are in `206_project-guardrails`.

## Principles / rules

### Repo and settings (Claude Code development)
- Team-shared permissions and hooks go in `.claude/settings.json` (committed).
- Personal overrides go in `settings.local.json`, which is in `.gitignore` and never committed.
- Destructive or overwriting changes need a human checkpoint (see `102_agentic-or-workflow`). In an existing project, existing files are never deleted, and overwrites show a diff first.

### Authentication model
- User to app: the user signs in through an authentication server (OAuth 2.0 / OpenID Connect). The auth server authenticates the user and creates the tokens.
- Agent to tool: the agent calls tools with a short-lived token that is limited to the user's rights and the tool's needs. OAuth clients get tokens from the auth server and call the handlers with them.
- Service to service: use workload identity or short-lived credentials. A static key is allowed only when nothing else exists, and it lives in a secret manager.
- Resource services are reached through MCP servers or an equivalent permissioned interface. Each server gets only the scopes it needs.
- The project can use any model provider. The same rules apply to each provider's API keys.

### Token scope and lifetime
- Scope: the smallest set of actions and data that the job needs. Keep read and write scopes separate. One token per tool or service, not one for everything.
- Lifetime: access tokens are short (minutes to one hour). Refresh tokens are longer and can be revoked.
- Prefer OAuth tokens over static tokens. Static tokens do not expire on their own and are easy to leak.
- Rotate static keys on a schedule (every 90 days as a start value) and at once if a leak is suspected.
- Never put secrets in prompts, `CLAUDE.md`, the repo, logs or tool outputs. Use environment variables or a secret manager.

### Least privilege and approvals
- An agent never has more rights than the user it acts for. Default to read-only. Write access is granted on purpose.
- Destructive or irreversible actions need a human approval (see `206_project-guardrails`).
- Do not give one agent all three at once: access to private data, exposure to untrusted content, and a way to send data outside. If it is needed, split it into separate agents or require approval for the outbound step.

### Prompt injection
- Treat all outside data as untrusted. Detection, sanitizing and layering are in `206_project-guardrails`.
- The access rules here set the maximum damage of a successful injection.

### PII and data handling
- Collect and send to a model only the data the task needs.
- Classify data (public, internal, confidential, regulated) and apply the matching controls.
- Remove or mask personal data before it goes into logs, prompts or third-party tools when it is not needed.
- Check each provider's terms: data retention, use for training, region. Use zero-retention options where the data requires it.
- Never share cached or retrieved data across users unless it is the same for all of them (see `204_cache-and-batch-logic` and `202_rag-decisions`). Apply access control when retrieving, before the model sees a chunk.
- Delete data on request and when its retention period ends.

### Logging rules
- Log metadata for every request. Store full prompts and outputs only for a sample and for errors (see `302_post-production-monitoring`).
- Redact personal data before storing.
- Keep an audit log of tool calls and approvals: who, what, when, result.
- Restrict access to logs the same way as to the data they contain.
- Set a retention limit. Keep full content for the shortest time that still allows debugging (30 days as a start value). Keep metadata longer.

## Decision criteria
| Data class | Minimum controls |
|---|---|
| Public | Normal logging |
| Internal | Access control, no third-party sharing without review |
| Confidential | Redaction in logs, scoped tokens, approvals for outbound steps, provider terms checked |
| Regulated (health, finance, personal data under law) | All above, plus zero-retention or local models where required, full audit log, legal review of provider and region |

- If unsure about a data class, use the stricter one.
- Choose the provider and region after the data class is known (see `103_model-tier-selection`).

## Detailed explanation
Authentication answers who is calling. Authorization answers what they may do. Keep them separate: a valid token proves identity, and the scope inside it limits the actions.

Review access when the project changes: new tools, new data sources, new users, a new provider.

## Anti-patterns
- Committing `settings.local.json`.
- Secrets in prompts, repo files or logs.
- One long-lived token with full access for everything.
- Static tokens that are never rotated.
- An agent with more rights than its user.
- Full prompts and outputs stored forever with no redaction.
- Access control applied after the model has already seen the data.
- Sending regulated data to a provider whose terms were never checked.

## Interactions
- Tools and hooks: `201_tool-usage`. Guardrails, injection and approvals: `206_project-guardrails`.
- Agent permissions and approval gates: `102_agentic-or-workflow`.
- Logging and retention: `302_post-production-monitoring`. Retrieval access: `202_rag-decisions`. Caching of user data: `204_cache-and-batch-logic`.

## Open questions / not yet decided
None. The lifetimes and retention values are starting values. Legal and policy requirements override them.
