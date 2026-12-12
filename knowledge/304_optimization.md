# Post-deploy optimization

Status: FINAL

## Applies when
The system is live and monitoring (302) shows cost, time, quality or reliability off target. Also on a schedule, and when a new model, a price change or a traffic change happens.

Cost and time levers that have their own rules are in `104_service-levels-cost-time-quality` and `204_cache-and-batch-logic`. This file covers the method and the rest.

## Principles / rules
- Optimize from data, not guesses. Start from the monitoring data (302): where do tokens, time, failures and cost go?
- Write the goal and the guards first (see `303_upgrade-testing`): a number to reach and the metrics that must not get worse.
- Change one lever at a time. Run the eval before and after. Release through the test stages (offline, live split, canary).
- Take the biggest saving per unit of risk first. Levers that keep the model's input the same come before levers that change it. Within a group, start with the largest cost contributor.
- Stop when the goal is met. Do not optimize without a target.

### Lever order
This is the one cost order. `104_service-levels-cost-time-quality` follows it.

Same input, lower price (the model sees exactly the same content, so no quality change is expected; still verify with the eval):
1. Caching and batch (`204_cache-and-batch-logic`). This includes content that repeats across requests: the fixed instructions, the tool list, and retrieved documents that many requests pull (see "Retrieved content that repeats" in 204).

Less input or output (cheap and usually safe, but the model sees or writes less, so the eval must show quality holds):
2. Cut input tokens: remove duplicate or unused instructions, trim tool results, shorten history (summarize or drop old turns), retrieve fewer and better chunks (`202_rag-decisions`).
3. Cut output tokens: ask for a shorter format, set a sensible maximum output, use structured output.
4. Loop hygiene for agents: remove wasted steps and repeated calls, run independent calls in parallel, fix tool descriptions that cause wrong calls (`201_tool-usage`).

Trade-offs (the eval must show quality holds):
5. Lower effort or reasoning level (`203_model-tuning`).
6. Lower tier, or routing: a cheaper model for easy cases and a stronger one for hard cases (`103_model-tier-selection`). Check cache loss, because caches belong to one model.
7. Fine-tuning or distillation, only when the volume is high and the task is stable (`203_model-tuning`).

When the user requires quality or accuracy to stay unchanged:
- Use the same-input levers first, on the largest cost contributor that has one.
- A large fixed block that repeats on every call (policy, compliance or instruction text) is cached, not cut. Removing parts of it changes the model's behavior.
- Retrieved content that repeats across requests is cached before retrieving fewer chunks. Fewer chunks can drop the evidence an answer needs.
- Levers 2 to 7 come only after that, each with an eval that shows no loss.

### Where each token tactic applies
| Stage | Tactics |
|---|---|
| Input preparation (before the prompt is built) | Summarize old conversation history when the full history is no longer needed. Trim retrieved passages to the spans that answer the question |
| Prompt construction | Put cacheable content before per-request content. Move stable, repeated content into a cached prefix at the head of the prompt (`204_cache-and-batch-logic`) |
| Output handling (after the model answers) | Validate the output against the expected schema. Store the validated output for downstream use and audit |

### Latency levers
- Stream output so the first token appears early.
- Shorter prompts and shorter outputs.
- Caching (also cuts time).
- Parallel calls for independent steps.
- Lower effort or a faster tier.
- Fewer sequential agent steps.

### Reliability levers
- Retry only errors that can succeed on retry (rate limits, server errors, timeouts). Use exponential backoff with random jitter and a retry cap. Never retry invalid-request errors.
- Make requests safe to run twice (idempotent), so retries cause no duplicate side effects.
- Set timeouts on every call.
- Add a fallback: another model or provider after repeated failures or a refusal, tested with the eval first. The fallback is a different model, so its cache and behavior differ.
- Handle rate limits: queue work, spread load, move non-urgent work to batch.
- Stop calling a failing dependency for a short time after repeated errors (circuit breaker), and alert (302).

### When to re-optimize
- A new model or a price change (re-check tiers and costs).
- Traffic mix changes (new kinds of requests).
- Quality drift or cost above target in monitoring.
- On a schedule (every quarter as a start value).

### When it is a redesign, not an optimization
- Go back to design (analysis and plan with an approval gate, see `102_agentic-or-workflow`) when new requirements cannot be met without changing what components are responsible for, or their core contracts (interfaces, data formats, guarantees).
- Changes that leave responsibilities and contracts as they are stay as normal changes: a runbook clarification, an alert threshold, a wording fix, a lever from the list above.

## Decision criteria
Pick the lever by symptom:

| Symptom | First lever |
|---|---|
| High cost, large stable prompt repeated | Caching |
| High cost, the same retrieved documents in many requests | Caching of the repeated documents (204) |
| High cost, work nobody waits for | Batch |
| High cost, long prompts that change on every call | Cut input tokens |
| High cost, long answers | Cut output tokens |
| High cost per task in agents | Loop hygiene |
| High cost, easy requests on a big model | Routing or lower tier |
| Slow first response | Streaming, shorter prompt, caching |
| Slow end to end | Parallel calls, fewer steps, lower effort |
| Errors and timeouts | Retries, timeouts, fallback |
| Quality drop | Not an optimization: diagnose with 302, fix, run the eval (303) |

## Detailed explanation
Optimization loop: measure the baseline, choose one lever, make the change, run the eval against the frozen baseline, check the guards, release in stages, watch in monitoring, record the result. If the eval shows a loss, revert.

Record each change and its measured effect. Next time, this shows which levers were tried and what they gave.

## Anti-patterns
- Optimizing with no baseline or no target.
- Changing several levers at once, so the cause is unknown.
- Dropping quality for savings without an eval.
- Trimming a large fixed instruction block, or retrieving fewer chunks, when caching the same content would save the cost without changing what the model sees.
- Optimizing cost while ignoring latency or quality guards.
- Retrying every error, with no backoff or cap.
- A fallback model that was never tested.
- Routing that breaks caching and nobody checked.
- Never re-checking after new models or price changes.
- Optimizing past the goal.

## Interactions
- Service levels (104) and cache and batch (204): the cost and time targets and main levers.
- Monitoring (302): the data source and the place to verify results. Testing (303): the gate for every change.
- Tiers (103), tuning (203), RAG (202), tools (201): the levers above live there.
- Guardrails (206): step and budget caps stay in place while optimizing.

## Open questions / not yet decided
None. The schedule is a starting value. Adjust it to how fast the model market and the traffic change.
