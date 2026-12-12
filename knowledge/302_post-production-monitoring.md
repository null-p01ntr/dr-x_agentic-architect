# Post-production monitoring (telemetry)

Status: FINAL

<!-- Questions this file should answer:
- What to log (tokens, latency, tool calls, outcomes), sampling, alerts.
- Quality drift detection and feedback into evals.
-->

## Applies when
Any LLM-based system that runs for real users or real jobs (field names such as `stop_reason` are Claude's; other providers call them finish reason or similar). Monitoring is part of the design, not an add-on. Plan it before launch.

## Principles / rules

### Eval vs monitoring
- Eval is the pre-deploy measurement. It runs on a fixed test set, before release, and decides if a version may ship. It is controlled and repeatable (see 303).
- Monitoring is the post-deploy watching. It runs on live traffic, after release, and shows what really happens. It is messy, but it is the truth.
- They need each other. Eval cannot see what real users will do. Monitoring cannot stop a bad release before it ships.
- The loop: monitoring finds failures, they become eval cases, eval gates the fix, monitoring confirms the fix in production.

### Monitoring stages
Every monitoring setup follows four stages:
1. Observe: collect the data (logs, traces, metrics, sampled outputs, user feedback) and show it.
2. Detect: notice that something is wrong (alerts, drift checks, golden-set re-runs, judge scores on live samples).
3. Diagnose: find out why (read flagged cases, compare prompt versions, slice by category, compare request bytes, check retrieval and tool traces).
4. Improve: fix it (prompt, tools, retrieval, model), add the failure to the golden set, run the eval (303), release, and watch again.

A stage that is missing breaks the loop. Data with no detection is never read. Detection with no diagnosis causes guessing. A fix with no new test case lets the failure come back.

### General rules
- Log metadata for every request. Store full prompts and outputs only for a sample, plus all errors and flagged cases.
- Monitor quality, not just cost and errors. A cheap, fast, wrong answer looks healthy on a cost dashboard.
- Tie every log line to a prompt version, so a regression can be traced to a change.
- Run the golden set on a schedule and on every change to the model, prompt, tools or retrieval.
- Send production failures back into the eval set. Every flagged case becomes a test.
- Alert on percentiles and rates, not averages.
- Treat logs as sensitive data. Prompts hold user data (see 301).

### What to log per request
- Model ID and version.
- Tokens: input, output, cache-read, cache-write. The cache split shows whether the caching decisions in 204 work.
- Latency. When streaming, also time to first token.
- `stop_reason`. A rise in `max_tokens` or `refusal` is an early warning.
- Prompt version or hash.
- API request ID, for support and debugging.
- Service-level tier used (see 104).
- Outcome: success, failure, retry, fallback.

### Agent and tool telemetry
- Trace each run end to end: steps, tool calls, arguments, results, errors, retries.
- Track loop length, repeated identical tool calls, and runs that hit the step or budget cap.
- Track cost per task, not per call. Agent runs vary a lot.
- For RAG (see 202): log what was retrieved. Track retrieval hit rate and "not found" answers separately from answer quality.

### Quality and drift
- Track outcome metrics tied to the real task: task success, escalation, user correction, thumbs down.
- Re-run the golden set on a schedule. Behavior can change without any change on your side (model alias updates, deprecations, shifting input).
- Grade a sample of live traffic. Use code-based checks first, a model grader for quality, and humans to calibrate and spot-check. Check the model grader against human labels first. Methods and rules are in 303.
- Watch the input mix. New kinds of questions are drift too.

### Dashboards and alerts
These are the two ways to observe. They do different jobs.
- Dashboards are for exploring. A person opens one to look around, spot trends, compare versions, and find the cause of a problem. Nobody has to act when it is opened. Use them in the observe and diagnose stages.
- Alerts are for making a human take action. They interrupt someone because something needs a decision now. Use them in the detect stage.

Rules for dashboards:
- Show trends over time, split by model, prompt version, route and category.
- Show the metrics side by side: quality, cost, latency, errors, cache hit rate.
- Let people drill from a number down to the real flagged cases.

Rules for alerts:
- Every alert has an owner, a threshold, and a defined action (a runbook line: what to check, what to do).
- Alert only on things that need action. If nobody has to do anything, it belongs on a dashboard.
- Keep alerts few. Too many get ignored.
- Use percentiles and rates, not averages.
- Review alerts now and then. Remove the ones nobody acts on and tune the noisy ones.

What to alert on:
- Error rate, and 429 and 529 rates.
- Latency p95 and p99.
- Cost per day and cost per task.
- Cache hit rate dropping.
- `stop_reason` spikes.
- Golden-set score dropping.
- Agent runs hitting the step cap.

## Decision criteria
- Low-risk, internal tool: metadata logging, cost and error alerts, a small golden set run weekly.
- User-facing or revenue-affecting: add sampled full logs, judge on live traffic, golden set on every change, quality alerts.
- High-risk (money, health, legal, security): log every full request under strict access and retention rules, human review of a sample, golden set as a release gate.
- Agents: always add run traces and cost per task.
- RAG: always add retrieval logs and retrieval metrics.
- Sample rate: start high (10-20%) while the system is new. Lower it once it is stable. Always keep 100% of errors and flagged cases.
- Model upgrade: shadow-test the new model on the golden set and on sampled live traffic before switching.

## Detailed explanation
Feedback loop:
1. Log and sample production traffic.
2. Flag failures (errors, low judge score, user correction, escalation).
3. Review the flagged cases and label them.
4. Add them to the golden set.
5. Fix the prompt, tools or retrieval.
6. Run the golden set before release. Watch the same metric in production afterward.

Privacy and retention:
- Redact PII before storing prompts and outputs.
- Set a retention limit for full logs. Keep metadata longer than content.
- Limit access to logs the same way you limit access to the data they contain.

## Anti-patterns
- Logging only errors.
- Monitoring cost but not quality.
- Storing full prompts forever with no redaction.
- Alerting on averages, not percentiles.
- No link from production failures back to the eval set.
- No prompt version in the logs.
- Switching models without a shadow test.
- Trusting an LLM judge that was never checked against human labels.
- Reading cost per call in an agent system instead of cost per task.
- Confusing eval with monitoring: relying on pre-deploy tests only, or on live traffic only.
- A dashboard as the only watch. Nobody looks at it until something breaks.
- Alerts with no owner, threshold or action.
- So many alerts that people ignore them.
- Using an alert for something that only needs exploring.
- Detecting a problem but never diagnosing it, or fixing it without adding the case to the golden set.

## Interactions
- Service levels (104): log the tier used. Check that cost, time and quality stay within the agreed targets.
- Cache and batch (204): use the cache-read and cache-write token counts to check caching works.
- RAG (202): retrieval logs and retrieval metrics feed the same eval loop.
- Security (301): logs contain user data. Apply redaction, access control and retention rules.
- Model tiers (103): use monitoring data to decide when a cheaper tier is good enough, or when to move up.
- Project guardrails (206): budget caps and step caps are only useful if alerts fire when they are hit.

## Open questions / not yet decided
None. Defaults used by this file:
- Tools: any tracing and metrics tool with traces, dashboards and alerts. OpenTelemetry-compatible tools are preferred. One tool can serve as both the logging and the dashboard tool.
- Sample rate: 10-20% while the system is new, 1-5% when stable. Always 100% of errors and flagged cases.
- Alert thresholds: take them from the service-level targets in `104_service-levels-cost-time-quality`. Alert when a target is broken.
- Alert owners: every alert has one named owner. Review all alerts every quarter.
- Retention: full content 30 days, metadata 1 year. Legal and policy rules override these (see `301_security-and-authentication`).
