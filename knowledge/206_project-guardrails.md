# Project guardrails

Status: FINAL

## Applies when
Making any change to the project, or analyzing it for safety, security and privacy. This file covers what the system is allowed to take in, put out and do. Access, tokens and data handling are in `301_security-and-authentication`.

## Principles / rules

### Guardrail types
- Prompt guardrails: instructions that steer the model away from bad or harmful output. This is a soft protection. The model can still fail or be tricked.
- Programmatic guardrails: hard-coded checks in code or scripts that validate, reformat or clean output. Required for finance, legal, privacy, security and any other sensitive area the project defines.
- Refusal guardrails: stop the task when a seriously harmful output is detected. Take an action before the output is executed or passed on, such as routing it to a person or another agent. Also handle the model itself refusing: detect it and follow a defined path, do not pass the empty or partial answer on.

### Layered defense
- A critical rule must never rest on the prompt alone. Back it with at least one programmatic check.
- Check input before the model and output after it.

### Untrusted input and injection
- Treat all data from outside the system as untrusted: user text, web pages, files, emails, tool results, retrieved documents.
- Keep instructions and data separate. Mark data clearly as data. Sanitize it before it goes to the model.
- Injection can be direct (the user writes it) or indirect (hidden in data the model reads). Defend against both.
- Assume an injection will sometimes work. Limit the damage with permissions (see `301_security-and-authentication`): an injected instruction can only do what the agent is allowed to do.

### Execution limits
- Every agent or loop has hard limits, enforced in code, not only in the prompt:
  - Step cap: maximum number of steps or tool calls per run.
  - Budget cap: maximum tokens or cost per run.
  - Time limit: maximum run time.
  - Loop detection: stop on repeated identical calls or no progress.
- When a limit is hit, stop cleanly, report what was done, and alert (see `302_post-production-monitoring`). Do not continue silently.

### Approvals
- These actions need a human approval before they run, by default: delete or overwrite data, send messages outside the system, spend money, change permissions or credentials, deploy, and anything outside the granted scope.
- Risk-based exception: a high-volume decision of one of these types can run without approval of each action when all of these hold:
  - The risk was assessed by type (financial, fraud, legal, customer, reputational), not by size alone, and the decision is low impact and easy to reverse (see `401_responsible-ai`).
  - A hard limit in code bounds it (for example refunds under a set amount, with fraud checks).
  - People review a sample, and clear criteria escalate the rest to a person.
  - Every action is in the audit log.
  - The exception is written down with an owner.
- Never an exception: changes to permissions or credentials, deletes that cannot be undone, deploys, and anything outside the granted scope.
- The exception covers only decisions the deployed system makes at runtime. Actions taken while building or changing the project always need the user's approval, one action at a time.
- The approval shows what will happen, to what, and whether it can be undone.
- An approval covers one action only.

### Least privilege
- Any node that uses other platforms or services runs with the least privilege. It has no access to sensitive data it does not need.

## Decision criteria
Choose the guardrail level by risk:

| Risk | Required |
|---|---|
| Low (internal, reversible, no sensitive data) | Prompt guardrails and execution limits |
| Medium (user-facing, some sensitive data) | Add input sanitizing, output checks, approvals for risky actions |
| High (money, health, legal, security, regulated data) | Add programmatic checks on every output, refusal path to a human, full audit log, human review of a sample |

- Set the step cap from the measured normal step count of the task. A starting value is about three times the typical count.
- Set the budget cap from the cost-per-task target in `104_service-levels-cost-time-quality`. A starting value is about three times the target.
- Use the same caps in `102_agentic-or-workflow`.

## Detailed explanation
A guardrail has three parts: what it detects, what it does when it triggers, and who is told. A guardrail with no defined action is only a log line.

Test guardrails like any other feature: keep cases that should be blocked in the eval set, and grade them (see `303_upgrade-testing`). Production blocks and misses feed back into that set through monitoring (302).

## Anti-patterns
- A critical rule that exists only in a prompt, with no other guardrail.
- Data and instructions not separated and sanitized before the model.
- An agent with no step cap, budget cap or time limit.
- Passing a model refusal or an empty answer on to the next step.
- An approval that covers a whole session instead of one action.
- Guardrails that were never tested.
- A guardrail that triggers with no action and no alert.

## Interactions
- Security and access (301): permissions limit what an injection can do. Logging and PII rules are there.
- Agentic or workflow (102): the caps and approvals here are applied in agent design.
- Monitoring (302): alerts on limit hits, refusals and blocked outputs. Testing (303): guardrail cases in the eval set.
- Cache and batch (204): keeping instructions first and untrusted data last also helps caching.

## Open questions / not yet decided
None. The cap multipliers are starting values. Tune them with evidence from `302_post-production-monitoring`.
