# Knowledge base

This directory holds Dr. X's knowledge as plain markdown: architecture decisions, guardrails,
tuning, testing and monitoring rules. All files are final.
Dr. X must never invent content; if nothing here covers a question, it says so.

The server reads every `*.md` file under this directory (except this `README.md`) at startup.
Edit, commit, restart to publish changes. Nothing is written back.

## Scope
- Development happens with Claude and Claude Code. Files about `CLAUDE.md` and `.claude/` apply to development.
- The project being built can use any model provider. The rules are provider-neutral.
  Where a file uses Claude figures (prices, cache lifetimes, field names), it says so.

## How to use it
1. Start with `101_task-definition`. It classifies the task and routes it to the other files.
2. Read the files that apply, in number order.

## Files
| Group | File | Topic |
|---|---|---|
| 1xx Analysis | `101_task-definition` | Classify and decompose the task, route it |
| | `102_agentic-or-workflow` | Single call, workflow or agent; the approval gate |
| | `103_model-tier-selection` | Choose a model tier |
| | `104_service-levels-cost-time-quality` | Service levels, targets, what wins in a conflict |
| 2xx Implementation | `201_tool-usage` | Tools, commands, subagents |
| | `202_rag-decisions` | RAG vs long context vs fine-tuning |
| | `203_model-tuning` | `CLAUDE.md`, prompting, effort, escalation order |
| | `204_cache-and-batch-logic` | Prompt caching and batch |
| | `205_folder-organization` | Repo layout |
| | `206_project-guardrails` | Guardrails, limits, approvals |
| | `207_claude-code-setup` | Claude Code settings scopes, MCP servers, setup diagnosis |
| 3xx Post-deployment | `301_security-and-authentication` | Auth, tokens, PII, logging |
| | `302_post-production-monitoring` | Monitoring, dashboards, alerts |
| | `303_upgrade-testing` | Evals, grading, A/B tests, upgrade gates |
| | `304_optimization` | Post-deploy optimization |
| 4xx Governance | `401_responsible-ai` | Delegation and oversight, fairness, transparency, human review |
| | `402_stakeholder-communication` | Decisions for each audience, ADR content, feedback, scope changes |
| | `403_risk-and-compliance` | Risk assessment, regulatory checks, governing shared Skills |
| | `404_business-value` | Value pillars, classifying results, measuring value |

## Conventions

### `INDEX.md` (optional)
If present at `knowledge/INDEX.md`, it takes priority and defines the index shown by `dr_x_brief`.
One entry per line:

    - [topic-id](relative/path.md) - one-line summary of when this applies

`topic-id` is what `dr_x_read` accepts. Without an `INDEX.md`, the server derives topic ids
from file paths (e.g. `203_model-tuning`).

### File layout
Each file has these sections: Applies when, Principles / rules, Decision criteria,
Detailed explanation, Anti-patterns, Interactions, Open questions / not yet decided.
Files are named `NNN_short-slug.md`. The first digit is the group.

### Decision records (ADRs)
Name files `NNNN-short-slug.md` (zero-padded sequence), e.g. `decisions/0001-<slug>.md`.
Suggested sections: Status, Owner, Context, Decision, Alternatives considered (with the criteria used), Consequences (with trade-offs accepted), Applies when (with a revisit condition or review date).
