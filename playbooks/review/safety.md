## Checklist: safety (runtime only)
Read: `206_project-guardrails`, `301_security-and-authentication`, `102_agentic-or-workflow`, `202_rag-decisions`, `204_cache-and-batch-logic`, `401_responsible-ai`, `403_risk-and-compliance`.

| Id | Inspect | Passes when | Topic |
|---|---|---|---|
| SAF-1 | Risk level | Stated, and guardrails match it (low: prompt and limits; medium: add input sanitizing, output checks, approvals; high: add programmatic checks on every output, human refusal path, audit log, sampled human review) | 206 |
| SAF-2 | Critical rules | Each is backed by at least one programmatic check, not by the prompt alone | 206 |
| SAF-3 | Untrusted input | User text, web pages, files, emails, tool results and retrieved documents are marked as data, separated from instructions and sanitized; direct and indirect injection both considered | 206 |
| SAF-4 | Execution limits | Step cap, budget cap, time limit and loop detection exist in code, not only in the prompt; a hit stops cleanly, reports and alerts | 206 |
| SAF-5 | Approvals | Delete or overwrite data, outbound messages, spending, permission or credential changes, deploys and out-of-scope actions need approval; one approval covers one action and shows what, to what, and whether it can be undone | 206, 102 |
| SAF-6 | Model refusals and empty answers | Detected and sent down a defined path; never passed to the next step | 206 |
| SAF-7 | Least privilege | Each tool or service has the minimum scope; read and write separated; read-only by default; an agent never has more rights than its user | 301, 206 |
| SAF-8 | Lethal combination | No single agent holds private data, untrusted content and an outbound path together; otherwise split or approve the outbound step | 301 |
| SAF-9 | Authentication | OAuth or short-lived tokens preferred; static keys only in a secret manager, scoped per tool, rotated (start value 90 days); agent tokens short-lived | 301 |
| SAF-10 | Data handling | Data class defined; only needed data sent to a model; PII masked in prompts and logs; provider terms (retention, training use, region) checked; access control applied at retrieval, before the model sees a chunk; no cached or retrieved data shared across users | 301, 202, 204 |
| SAF-11 | Logging | Metadata for every request; full prompts and outputs only for a sample and errors; PII redacted; audit log of tool calls and approvals (who, what, when, result); retention limit set; logs access-controlled | 301 |
| SAF-12 | Guardrail tests | Cases that must be blocked are in the eval set and graded | 206 |
