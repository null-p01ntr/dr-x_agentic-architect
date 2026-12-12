# Model tier selection

Status: FINAL

<!-- Questions this file should answer:
- Default tier per task class.
- When to escalate or downgrade; is there an eval gate before switching?
- Verify before relying on: current model names, prices, limits.
-->

## Applies when
During the analysis step of a task, for a new project or the optimization of an existing one. The tier is chosen from the task's complexity, resource limits and performance needs. Understand the user's goals and the project's needs first.

## Principles / rules
- Think in tiers, not names. Look up the current model name after the user picks a provider (Anthropic, OpenAI, Google, a local model, and so on). The project can use any provider, even though development happens with Claude.
- Define the task first (see `101_task-definition`). If it is not well defined, ask the user before choosing a tier.
- Tiers:
  - Fast: low latency and high volume. Speed matters more than depth.
  - Standard (Eco): balanced. A mix of speed and reasoning.
  - Flagship: complex tasks that need deep reasoning and high-quality output.
  - Frontier: the hardest, most experimental tasks that push current limits.
- Example mapping for Claude (names and prices change, so verify before use): Haiku class is Fast, Sonnet class is Standard, Opus class is Flagship, Fable and Mythos class is Frontier. Other providers have similar ladders.
- Effort or reasoning level is a second lever inside a tier (see `203_model-tuning`). Try it before moving up a tier.
- Different steps of one project can use different tiers (routing).

## Decision criteria
Default tier by task class:

| Task class | Default tier |
|---|---|
| Classification, tagging, extraction, routing, simple formatting | Fast |
| Summaries, Q&A over documents, drafting, standard chat | Standard |
| Multi-step reasoning, coding, analysis, agents, high-risk output | Flagship |
| The hardest long tasks, where Flagship measurably fails | Frontier |
| Unknown or unclear | Standard, then test |

- Choose the starting strategy by the task:
  - High volume and simple: start low and move up if the eval fails.
  - Ambiguous, complex or high-risk: start high, then optimize down using eval results.
- Escalate (move up) only after prompting, few-shot and effort tuning did not reach the goal (see `203_model-tuning`).
- Downgrade only when the eval shows equal quality at the lower tier, with every guarded metric held (see `303_upgrade-testing`). Monitoring data can suggest it (see `302_post-production-monitoring`).
- Never switch tiers without an eval gate.
- Check these constraints before choosing a model:
  - Cost and latency targets (`104_service-levels-cost-time-quality`).
  - Context window and maximum output size.
  - Needed features (tool use, vision, structured output, caching).
  - Data rules: where the data may go, provider retention terms, local-only needs (`301_security-and-authentication`).

## Detailed explanation
Before relying on a model, verify these from the provider's current documentation, because they change often: model name and version, price per token (input, output, cached, batch), context window, maximum output, rate limits, supported features, deprecation date.

Re-evaluate the tier choice when a new model is released, a price changes, or monitoring shows drift (see `304_optimization`).

## Anti-patterns
- Suggesting the most capable tier without testing or weighing the task, limits and needs.
- Suggesting the cheapest tier without testing or weighing the task, limits and needs.
- Choosing by brand or by a public benchmark instead of your own eval.
- Using one tier for every step of the project.
- Hard-coding model names in the knowledge or the design instead of tiers.
- Never re-checking the tier after new releases or price changes.

## Interactions
- Task definition (101) sets the requirements. Service levels (104) set cost and time targets.
- Tuning (203): prompting and effort come before a tier change.
- Testing (303): the eval gate for any switch. Monitoring (302) and optimization (304) show when to revisit.
- RAG (202): a small tier can write chunk context. A stronger tier can write the final answer.
- Agentic or workflow (102): agent steps can use different tiers.

## Open questions / not yet decided
None. The default table is a starting point. Tune it with evidence from `303_upgrade-testing`.
