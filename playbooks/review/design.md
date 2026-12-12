## Checklist: design (runtime only)
Read: `102_agentic-or-workflow`, `103_model-tier-selection`, `104_service-levels-cost-time-quality`, `201_tool-usage`, `202_rag-decisions`, `203_model-tuning`, `204_cache-and-batch-logic`.

| Id | Inspect | Passes when | Topic |
|---|---|---|---|
| DES-1 | Run mode (single call, workflow, agent) | Simplest option that works; an agent only where steps cannot be listed in advance and a wrong step is reversible or gated; evidence from a test | 102 |
| DES-2 | Every agent or loop | Has a stop condition, step cap, budget cap, human checkpoints for risky actions, and a sandbox for testing | 102 |
| DES-3 | Multi-agent setups | Justified: independent parts, one context cannot hold the work, eval shows a gain worth the cost | 102 |
| DES-4 | Model choice | Chosen by task class and tier; backed by the project's own eval, not a brand or public benchmark; model names not hard-coded into the design; different steps can use different tiers | 103 |
| DES-5 | Tier and effort history | Recorded (docs, change log or VCS); changes were gated by an eval | 103, 203 |
| DES-6 | Prompting | Escalation order followed (zero-shot, few-shot, reasoning guidance, effort, tier, fine-tuning); no examples that fix no failure; no fine-tuning used to add facts | 203 |
| DES-7 | Runtime prompts | Versioned, separate from `CLAUDE.md`, tested with the eval | 203 |
| DES-8 | Service level | One level chosen and written down with targets: cost per task, time (first token and last token), quality floor | 104 |
| DES-9 | Batch and interactive | Batch only for work nobody waits on; nothing a user waits on goes through batch | 104, 204 |
| DES-10 | Tools the model calls | One clear job each, descriptions say what, when, when not and parameters; structured errors; idempotent or flagged; read and write split; about 20 or fewer in context; fixed order | 201 |
| DES-11 | Knowledge access | Corpus that fits the window uses prompt plus caching; RAG only for large or fast-changing corpora; fine-tuning only for behavior | 202 |
| DES-12 | RAG pipeline (if used) | Hybrid search where IDs and free text mix, reranking, context added to chunks, structure-based chunking, citations, a "not found" path, retrieval and generation evaluated separately | 202 |
| DES-13 | Prompt caching (if used) | Order is tools, system, messages; no timestamps, session or user IDs in the system prompt; stable JSON; marker at the end of the stable part; TTL fits the traffic; prefix above the model minimum; `usage` cache fields checked | 204 |
| DES-14 | Own response or semantic cache | Off unless low-risk and non-personal; has an expiry and a clear path; per-user data keyed by user and data version | 204 |
| DES-15 | Batch jobs (if used) | Results matched by `custom_id`, only failed requests retried, requests safe to run twice | 204 |
