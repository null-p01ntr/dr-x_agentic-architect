# Cost, time and quality service levels

Status: FINAL

## Applies when
Analyzing the user's preferences for cost, time and quality trade-offs. These preferences are used in model selection, performance analysis and production monitoring.

## Principles / rules
- Cost is the token usage of inputs and outputs, priced per model. Cached and batch tokens are priced differently. Total cost is the sum over all requests. For agents, measure cost per completed task, not per call.
- Time is the latency of a request, measured in milliseconds.
- Quality is how accurate, relevant and complete the output is. Measure it with user satisfaction, task metrics, or graders (see `303_upgrade-testing`).
- Every project picks a service level. Each level has targets for cost, time and quality, and the targets are written down. Monitoring (302) checks them.

### Service levels
| Level | Use when | Time target (start values) | Quality | Cost |
|---|---|---|---|---|
| Interactive | A user is waiting (chat, voice, live tools) | First token under 2 s. Full answer under 15 s. | At or above the floor | Normal price. Use caching. |
| Background | The system waits, no person does (pipelines, agents, document jobs) | Seconds to minutes | At or above the floor | Lower. Smaller tiers and caching. |
| Batch | Nobody waits (evals, backfills, overnight, bulk jobs) | Hours, up to 24 h | At or above the floor | Lowest. Batch discount plus caching. |
| Critical | Mistakes are costly (money, health, legal, security) | Relaxed | Highest. Human review. | Secondary |

The time targets are starting values. Replace them with the user's real numbers.

### Which dimension wins
Apply in this order:
1. Quality floor. Output below the floor is never acceptable, at any price or speed.
2. Time target, for interactive levels.
3. Cost. Choose the cheapest option that meets the first two.

If the user states a different priority, follow the user and write it down.

## Decision criteria
- To lower cost, follow the lever order in `304_optimization`. In short:
  1. Same input, lower price. Use prompt caching when a large, stable context repeats in a short period (reads cost about a tenth of normal input, for Claude), including retrieved documents that many requests share. It breaks if the start of the prompt changes. Use batch for work with no time pressure (50% off, for Claude). Batch and caching discounts stack.
  2. Fewer tokens per request (shorter prompts, fewer retrieved chunks, shorter outputs). These change what the model sees, so check quality with the eval.
  3. Lower the effort, or use a lower tier (see `103_model-tier-selection` and `203_model-tuning`).
  - When quality must stay unchanged, step 1 comes first. A large fixed block is cached, not cut.
  - Rules, lifetimes, minimum sizes and limits: `204_cache-and-batch-logic`. Other providers have different discounts, so check theirs.
- For time, find which delay hurts:
  - Time to first token: how long until anything appears. Matters for interactive use.
  - Time to last token: the end-to-end time until the full output is done. Matters for the whole system.
  - To cut time: shorter prompts, caching, lower effort, a faster tier, shorter output, streaming (for first-token feel), parallel independent calls.
- For quality, set the floor first, then check it with an eval before any cost or time change (see `303_upgrade-testing`).

## Detailed explanation
Write the service level targets in one place per project: level, time targets, quality floor and metrics, cost per task target. These numbers become the goal and the guarded metrics in `303_upgrade-testing`, and the alert thresholds in `302_post-production-monitoring`.

## Anti-patterns
- Optimizing cost before a quality floor is defined.
- Judging cost per call in an agent system instead of cost per task.
- Using the interactive level for work nobody waits on.
- Using batch for work a user waits on.
- Targets that are not written down or not measured.
- Mixing up time to first token with time to last token.

## Interactions
- Model tiers (103) and tuning (203): tier and effort are the main levers.
- Cache and batch (204): the main cost levers.
- Testing (303): targets become the goal and guards of an eval.
- Monitoring (302): logs the level used and alerts on the targets. Optimization (304): works toward them after launch.

## Open questions / not yet decided
None. The time targets above are starting values. The user's real numbers replace them.
