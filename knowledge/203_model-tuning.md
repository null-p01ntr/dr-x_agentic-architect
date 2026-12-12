# Model tuning

Status: FINAL

## Applies when
- Writing `CLAUDE.md` for a new project, or revising it in an existing one (development setup).
- Tuning how the project's own model behaves: the prompt, examples, effort, tier.

## Principles / rules

### `CLAUDE.md` (development setup)
- Write `CLAUDE.md` as configuration, not documentation.
- Keep it under 150 lines. Anything longer moves to `docs/` and is referenced.
- Reference detail with `@docs/...` paths. Never copy the content in.
- Include only project-specific rules and a "don't" list. No generic software advice.
- New project: write it once the commands exist and have been verified.
- Existing project: read the current file first and show the diff before overwriting (see `205_folder-organization`).

### Escalation order for the project's model
Change one step at a time. Test after each (see `303_upgrade-testing`). Move to the next step only when the current one fails to reach the goal.
1. Zero-shot prompting: the task definition and clear rules, no examples. Lowest cost. Always start here for a new project.
2. Few-shot prompting: add a few input and output examples. A couple of happy-path examples are enough. Add complex but possible cases if needed.
3. Reasoning guidance: examples that show how to break the task into steps, and a higher reasoning effort. Use it while debugging, redesigning or auditing.
4. Effort tuning: adjust the effort or reasoning level, based on the user's cost and time needs (see `104_service-levels-cost-time-quality`).
5. Model tier: move to a higher tier only if effort tuning does not meet the expectation (see `103_model-tier-selection`).
6. Fine-tuning: the last step. Use it for consistent behavior, style or format at high volume, when prompting cannot get there. Do not use it to add knowledge. Use RAG for that (see `202_rag-decisions`).

### Choosing the starting point (new project)
- Start cheap, upgrade if needed: for high-volume simple tasks (tagging, classification, extraction, summarization), start on a lower tier and raise effort or tier based on eval results.
- Start capable, optimize to the goal: for ambiguous or high-risk tasks, start on a higher tier to secure quality, then lower effort or tier while the eval holds.

### Existing project
- Understand the current situation and the user's goals. Find how the model, tier and effort changed over time in docs, change logs or version control. If there is no record, ask the user.

### Routing
- For multi-task projects, use different tiers or settings for different tasks, based on each task's metrics and needs.

## Decision criteria
- The model can do the task but is inconsistent: improve definitions and examples (steps 1-3).
- The model seems unable: tune effort first, then the tier (steps 4-5).
- You need lower token use for cost or time: shorten the prompt, drop low-value examples, use caching (see `204_cache-and-batch-logic`).
- Add an example only if it fixes a failure seen in the eval. Remove examples that no longer help.
- Closed-set classification with the categories and their descriptions in the prompt: zero-shot is the right start.
- Extraction with a fixed output format: a few examples that use the exact field names anchor the format.
- Step-by-step reasoning is not a default. Use it for multi-step reasoning, logic and arithmetic. On simple tasks (short conversions, standard classification) it only adds tokens and latency.
- Leading or loaded wording pushes the answer toward one side. Ask for an even-handed comparison against stated criteria instead.
- A prompt validated on one model version is not validated on the next. Re-run the eval whenever the model or its version changes (see `303_upgrade-testing`).
- Move up a step only with eval evidence. Move down a step when the eval shows no loss.
- For `CLAUDE.md`: if a line would be equally true for any project, remove it.

## Detailed explanation
`CLAUDE.md` contents:
- 2-3 sentence project purpose.
- Table of commands that were verified to work.
- Architecture summary: where each kind of work is done and where data flows.
- Project-specific rules and "don't" list.
- File references for anything that needs detail.

Runtime prompts for the project's model are separate from `CLAUDE.md`. They are part of the application, are versioned, and are tested with the eval. Newer models often need less step-by-step guidance. Re-test old examples and instructions when the model changes.

## Anti-patterns
- Generic best-practice text in `CLAUDE.md`.
- Pasting long documents into `CLAUDE.md`.
- Staying on zero-shot while the model is still inconsistent.
- Going straight to few-shot without testing zero-shot.
- Bloating the prompt with unneeded, low-probability examples.
- Step-by-step reasoning turned on for every task, whatever its complexity.
- Leading questions in prompts or judge rubrics.
- Assuming a prompt still works after a model version change, without re-running the eval.
- Fine-tuning to add facts.
- Changing the tier before trying prompting and effort.
- Tier-selection mistakes: see `103_model-tier-selection`.

## Interactions
- Layout and `docs/`: `205_folder-organization`. Command verification and evals: `303_upgrade-testing`.
- Tiers: `103_model-tier-selection`. Cost and time targets: `104_service-levels-cost-time-quality`.
- Knowledge vs behavior: `202_rag-decisions`. Post-launch tuning: `304_optimization`.

## Open questions / not yet decided
None. (`docs/TUNING.md` is about tuning when the Dr. X server's tool gets called. It is a different topic.)
