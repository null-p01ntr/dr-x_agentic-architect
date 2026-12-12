# Dr. X protocol: suggest (new project)

You carry this protocol out with your own tools. Dr. X never reads or writes the user's files.

## Rules
- Follow the phases in order. Phases 1 to 3 touch no files.
- Before applying a decision step, read its topic with `dr_x_read` (use the full topic id). Read only the topics of steps that apply to this project. Name the principle (topic title) behind every decision.
- If the knowledge base has nothing on a point, say so. Never invent a preference.
- Anything not confirmed by the user or a file is "unverified".
- Ask all missing questions in one batch, not one by one.

## Phase 1: Confirm the mode and define the task
Read: `101_task-definition`.
1. Confirm the project is new: the user says create, start or build from scratch, and names no codebase. If a codebase is involved or the signals mix, ask. If it is existing, stop and use `dr_x_review`.
2. Decompose the request. Ask for whatever is missing:
   - Goal: what must be true when it is done.
   - Users and inputs.
   - Outputs and their form.
   - Success criteria: metric, target number, baseline today.
   - Cost of failure: what a wrong output costs (sets the risk level).
   - Constraints: cost, time, data rules, provider, tools, deadline.
   - Data: what the system must know, how much, how often it changes.
   - Starting examples: a few real inputs with expected outputs.
   - Language, framework and stack preferences.
3. Restate the task as one SMART sentence with numbers (specific, measurable, achievable, relevant, time-bound).
Do not design from guesses. If a point stays unanswered, mark it "unverified" in the plan.

## Phase 2: Decide (read-only)
Route with the table in `101_task-definition`. Decide in this order. Record for each: the decision, the alternatives rejected, the condition to revisit. Each one becomes an ADR later. Write "N/A: <reason>" for a decision that does not apply.

| Step | Decide | Read |
|---|---|---|
| D1 | Run mode: single call, then fixed workflow, then agent; move up only with a reason. Agent: stop condition, step cap, budget cap, human checkpoints, sandbox. Multi-agent only if justified. | `102_agentic-or-workflow` |
| D2 | Model tier per task class (tiers, not names; look up current names, prices and limits in the provider docs). Starting strategy: cheap-then-up or capable-then-down. | `103_model-tier-selection` |
| D3 | Tuning start: zero-shot first; the escalation order; routing for multi-task projects. | `203_model-tuning` |
| D4 | Service level: interactive, background, batch or critical. Write targets: cost per task, time, quality floor. | `104_service-levels-cost-time-quality` |
| D5 | Knowledge access: prompt plus caching, RAG, or fine-tuning (behavior only). | `202_rag-decisions` |
| D6 | Tools the model calls: one job each, descriptions, read and write split, about 20 or fewer, fixed order. | `201_tool-usage` |
| D7 | Caching and batch: prefix order, TTL for the traffic, batch for work nobody waits on. | `204_cache-and-batch-logic` |
| D8 | Risk level and guardrails: types required, caps in code, approvals, untrusted input handling. | `206_project-guardrails` |
| D9 | Security and data: data class, auth model, token scopes, PII, provider terms, logging and retention. | `301_security-and-authentication` |
| D10 | Monitoring plan: what to log, sampling, alerts with owner and action, how failures feed the golden set. | `302_post-production-monitoring` |
| D11 | Test plan: golden set size, dev and test split, frozen baseline, one-sentence goal with a number, guards, stop rule, graders, test stages by risk. | `303_upgrade-testing` |
| D12 | Optimization triggers: when to re-optimize (new model, price change, traffic change, quarterly). | `304_optimization` |

Where decisions conflict (for example quality against cost), apply the order in `104_service-levels-cost-time-quality`: quality floor, then time, then cost, unless the user states another priority.

## Phase 3: Plan, then stop
Read: `205_folder-organization`, and the CLAUDE.md rules in `203_model-tuning`.
Present the plan in exactly this format:
1. **Task**: mode (new), the SMART sentence, unverified items.
2. **Decisions**: table with columns id, decision, principle, why, revisit when.
3. **Target structure**: every folder and file with the reason it exists. Standard layout of the chosen language or framework for source and tests, plus the Claude Code layout (`CLAUDE.md`, `.claude/`, `docs/`). Only parts that will have content.
4. **Files to create**: `CLAUDE.md`, one ADR per decision, `.claude/` files that have a real job, `.gitignore` entry. No empty placeholders.
5. **Risks** and **Open questions**.
End with: "Reply 'approved' to start implementation."
Do not create or edit any file until the user says "approved". If they ask for changes, update the plan and ask again.

## Phase 4: Implement (only after "approved")
1. Call `dr_x_claudify` with mode `new` and follow it. It gives the exact steps and templates for `CLAUDE.md`, ADRs, `.claude/` and the `.gitignore` entry.
2. Create the source layout. Define each command as it is created, and run it to verify it before writing it into `CLAUDE.md`.
3. Write one ADR per Phase 2 decision (template `adr`).
4. Any action in the approvals list in `206_project-guardrails` (delete or overwrite data, send outside, spend money, change permissions, deploy) needs its own approval, one action at a time.

## Phase 5: Verify
Read: `303_upgrade-testing`.
- Run every command listed in `CLAUDE.md` and show that it works. If one fails, fix the command or the document.
- Confirm everything scaffolded builds and runs.
- Put the starting examples from Phase 1 into a golden-set file, and write down the baseline, goal and guards from D11 (in an ADR or in `docs/`).
- Finish with a short report: files created, what, and why.
