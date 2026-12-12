# Agentic or workflow approach

Status: FINAL

## Applies when
Creating a new project or changing an existing one, once the project mode is known (see `101_task-definition`).

This file covers two separate questions:
1. How the system runs: single call, fixed workflow, or autonomous agent.
2. How we build it: a phased process with a human approval gate.

## Principles / rules

### How the system runs
- Start with the simplest option that works. Order: single call, then fixed workflow, then agent. Move up only when a test shows the simpler option fails.
- Workflow: the code decides the steps. Use it when the steps are known and repeatable.
- Agent: the model decides the steps in a loop, using tools. Use it when the steps depend on what it finds along the way.
- An agent costs more, runs slower, and is harder to predict. Pay that cost only for flexibility you need.
- Common workflow patterns:
  - Prompt chaining: fixed sequence, each step feeds the next.
  - Routing: classify the input, send it to the right path. Classify in code when the input already carries the category. A model classifier adds a call, with its latency and cost, to every request.
  - Parallelization: run independent steps at once, or run the same step several times and vote.
  - Orchestrator-workers: one model splits the task and hands pieces to workers.
  - Evaluator-optimizer: one model drafts, another critiques, repeat.
- Every agent needs:
  - A clear stop condition.
  - A step cap and a budget cap.
  - Clear tool descriptions (see 201).
  - Checkpoints where a human can review or approve risky actions.
  - A sandbox for testing before real use.
- Mixing is normal. A fixed workflow with one agent step inside is often the best design.

### How we build it
- Use a phased process with a human approval gate, not an open-ended loop:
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

### Pick the run mode
| Question | Workflow | Agent |
|---|---|---|
| Are the steps known in advance? | Yes | No |
| Is the number of steps fixed or bounded? | Yes | No, it depends on findings |
| Must the result be repeatable and auditable? | Yes | Less important |
| How costly is a wrong action? | High (use a workflow) | Low, or reversible, or gated by a human |
| Is latency or cost tight? | Yes | Not tight |
| Does the task need open-ended search or exploration? | No | Yes |

- Single call: one step, and the input fits in the prompt (with RAG if needed, see 202).
- Fixed workflow: the default for known, repeatable tasks.
- Agent: only when the steps cannot be listed in advance and a wrong step can be undone or approved.
- Multiple agents: only when the work splits into independent parts and the extra cost is worth it. Multi-agent systems use many times more tokens than a single agent. Do not start here.
- One agent whose tools serve several distinct domains is such a split: give each domain its own focused agent with a small tool list. Split it instead of putting a router model in front of it (see `201_tool-usage`).
- Workflow-vs-agent and RAG are separate choices. Either can use RAG, or none.

### Gate the build
- New project: always gate the plan (structure and stack) before scaffolding.
- Existing project: gate any change that moves or renames files, overwrites existing config, or cannot be trivially reverted.

## Detailed explanation
Why start simple: each added layer (chain, agent, multi-agent) adds latency, cost, and failure modes. A single well-prompted call with the right context solves more tasks than expected.

Signs a workflow has outgrown its design:
- Too many branches for the code to handle.
- Steps need to change based on what earlier steps found.
- The same task keeps needing new special cases.

Signs an agent should become a workflow:
- Its runs follow the same steps almost every time.
- Costs or run times vary widely.
- Failures are hard to reproduce.

Measure first. Compare the simple option and the complex one on the same test set (see 302 for evals). Choose the complex one only if it wins by enough to justify the cost.

## Anti-patterns
- Implementing before explicit approval.
- A plan that omits breakage risk for moves and renames.
- Using an agent for a task with known steps.
- An agent with no step cap, budget cap, or stop condition.
- An agent that can take irreversible actions with no human check.
- Starting with multiple agents.
- Adding agent steps without a test set to show they help.
- Treating "agentic" as the goal. The goal is a working, affordable, predictable system.

## Interactions
- Phase 1 is defined in `101_task-definition`; phase 4 in `303_upgrade-testing`.
- Target layout: `205_folder-organization`.
- Tools (201): agents depend on clear tool descriptions.
- RAG (202): retrieval can be a workflow step or an agent tool.
- Cost and service levels (104): agents raise cost and latency. Check they fit.
- Guardrails (206): step caps, budget caps, and approval points live there.
- Monitoring (302): agent runs need end-to-end traces and cost per task.
- Security (301): the more freedom an agent has, the tighter its permissions must be.

## Open questions / not yet decided
None. Defaults used by this file:
- Step cap: about three times the typical measured step count. Budget cap: about three times the cost-per-task target (see `206_project-guardrails` and `104_service-levels-cost-time-quality`).
- Actions that need human approval by default: delete or overwrite data, send messages outside the system, spend money, change permissions or credentials, deploy, anything outside the granted scope. `206_project-guardrails` defines the narrow risk-based exception for high-volume, low-impact, reversible decisions.
- A multi-agent design is justified only when the parts are independent, one context cannot hold the work, and the eval shows a gain that is worth the extra cost.
