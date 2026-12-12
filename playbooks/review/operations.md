## Checklist: operations (runtime only)
Read: `302_post-production-monitoring`, `303_upgrade-testing`, `304_optimization`, `104_service-levels-cost-time-quality`, `204_cache-and-batch-logic`, `206_project-guardrails`, `404_business-value`.

| Id | Inspect | Passes when | Topic |
|---|---|---|---|
| OPS-1 | Per-request logging | Model ID and version, tokens (input, output, cache read, cache write), latency (and time to first token when streaming), stop or finish reason, prompt version, request ID, service level, outcome | 302 |
| OPS-2 | Agent and RAG telemetry | End-to-end run traces, cost per task (not per call), loop length, step-cap hits; retrieval logs and retrieval hit rate | 302 |
| OPS-3 | Monitoring stages | Observe, detect, diagnose and improve all exist; none missing | 302 |
| OPS-4 | Alerts | Each has one owner, a threshold and an action; percentiles and rates, not averages; thresholds from the service-level targets; alerts on errors, p95 and p99 latency, cost per day and per task, cache hit rate falling 20 points, stop-reason spikes, golden-set drop, step-cap hits; few in number | 302, 104, 204, 206 |
| OPS-5 | Sampling and retention | Sample rate set (start 10-20%, later 1-5%), 100% of errors and flagged cases; retention limits set | 302 |
| OPS-6 | Golden set | Exists; at least 50 cases (low risk) or 200 (medium and high), at least 10 per category; built from real traffic with rare and hard cases; split into dev and test sets; no leakage into prompts or examples | 303 |
| OPS-7 | Failure feedback | Production failures and flagged cases become golden-set cases | 302, 303 |
| OPS-8 | Baseline and goal | Frozen baseline, a one-sentence goal with a number, target metric, guards with limits, and a stop rule are written down | 303 |
| OPS-9 | Graders | Code grading wherever a rule can decide; model judges use a different model than the one graded, human-graded examples, a "cannot determine" option, human review of those and a sample of rejections, and measured agreement with human labels; pinned model IDs | 303 |
| OPS-10 | Change process | One change at a time, same set and grader for old and new; offline, then shadow, then split or canary by risk; rollback ready | 303 |
| OPS-11 | Optimization record | Levers applied in order (caching and batch, including repeated retrieved content; then input tokens, output tokens, loop hygiene; then effort, tier, fine-tuning); when quality must stay unchanged, repeated fixed blocks are cached, not cut; each change recorded with its measured effect; re-optimization triggers set (new model, price change, traffic change, quarterly) | 304 |
| OPS-12 | Reliability | Retries only for errors that can succeed, with backoff, jitter and a cap; timeouts on every call; requests safe to repeat; a tested fallback; a circuit breaker with an alert | 304 |
