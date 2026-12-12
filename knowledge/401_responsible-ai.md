# Responsible AI

Status: FINAL

## Applies when
Deciding how much work to hand to the model and where people stay accountable. Checking a system for fairness and bias. Deciding what users are told about AI. Designing human review for a deployment. Especially for decisions about people (hiring, lending, access, support outcomes), and for AI-written code or content that goes out without a person reading it.

## Principles / rules

### The four competencies
Anthropic's AI Fluency framework names four competencies. This file uses them as headings:
- Delegation: deciding what the AI does, what people do, and with how much oversight.
- Description: telling the AI clearly what is wanted (see `203_model-tuning`).
- Discernment: judging whether the output, and the evidence about it, is good enough.
- Diligence: staying responsible for what is shipped: verification, disclosure, accountability.

### Delegation: set oversight by risk
- Set the level of human oversight by the type of risk and the cost of a wrong decision: financial, legal, safety, customer, reputational, fraud. Not by size alone (an amount, a line count, a word count). A small refund can be fraud. A ten-line change can open a security hole.
- Rate each decision point by impact and reversibility. High impact or hard to undo: a person decides or approves. Low impact and easy to undo: automate, with sampled review.
- Avoid both extremes. "Never automate anything with money in it" and "a person reviews every decision" are both wrong as defaults.
- Efficiency gains never set the oversight level on their own. They are weighed against the risk.

### Diligence: people stay accountable
- High-impact decisions are owned by a named person or role, never by "the model".
- AI-generated code and content go through the same review as human work. Removing review removes the check that AI output needs.
- Review depth follows what the change touches (security, payments, personal data, critical paths), not its size.
- Rejecting AI output by default is also wrong. Review, tests and accountability make it safe to use.

### Discernment: evidence is not proof
- Agreement with human decisions shows consistency, not correctness or fairness. If the humans were biased, the model copies the bias.
- An acceptance rate (users take the first answer) shows initial uptake, not correctness. Check whether answers hold after expert review, and what users override and why.
- Users who override the system using criteria it never saw show a gap in its inputs. Add that data, or narrow what the system claims to do (see `101_task-definition`).
- One metric never proves readiness for production.
- Raise the concerns the evidence supports. Do not raise doubts the evidence gives no sign of (an unrepresentative sample, a pilot that was too short) as main findings.

### Fairness and bias
- A model that was not trained on your data still carries biases from its pretraining. "We did not train it" is no reason to skip a bias evaluation. Neither is the provider's responsible-use policy, which does not cover your deployment.
- Before deployment, measure outcomes across protected groups (outcome disparity), in your own context: your inputs, your population, your decision.
- Equal approval or selection rates do not mean equal error rates. Check false positives and false negatives per group too.
- Bias can enter through proxy features even when no protected-class labels exist.
- Outputs must not rely on generalizations about people that the data does not support.
- Put the group comparisons in the eval as slices (see `303_upgrade-testing`) and in monitoring (see `302_post-production-monitoring`).

### Transparency
- Tell end users when AI materially shapes what they receive, in line with the organization's transparency policy.
- Give users a documented path to reach a human.
- Answer honestly when asked whether AI was involved. Never present AI output as a person's.
- Disclosure does not replace evaluation. Telling users AI is used says nothing about whether it is fair.

### Designing human review (human in the loop)
Do these in order:
1. Find the decision points that need oversight, rated by impact and reversibility.
2. Set the sampling strategy (which cases and what share people review) and the escalation criteria at each point.
3. Write down the check criteria, escalation paths and response times. Train the reviewers on them.
4. Pilot with a representative share of traffic.
5. Adjust from the pilot findings, then roll out.

### Ethics review checklist
- No generalizations about people that the data does not support.
- High-impact decisions keep human accountability.
- Outcomes and error rates checked across protected groups.
- Users told about AI involvement, with a path to a human.

These are not ethics checks and belong elsewhere: licensing terms (legal review), latency and throughput (`104_service-levels-cost-time-quality`). A model-confidence threshold does not decide what gets an ethics review, because confident output can still be biased.

## Decision criteria
| Decision | Oversight |
|---|---|
| High impact, hard to undo, or about a person's access to money, work, health or legal standing | A person decides or approves. Full audit trail (see `301_security-and-authentication`) |
| Medium impact and reversible | Automate with sampled review and clear escalation criteria |
| Low impact, reversible, no personal data | Automate and monitor |

| Claim | What it does not show |
|---|---|
| "It matches our experts 94% of the time" | That the experts were unbiased, or that it is fair |
| "Approval rates are equal across groups" | That error rates are equal |
| "Users accept 89% of first answers" | That the answers are right |
| "We did not train it on our data" | That it is free of bias |
| "We disclose that AI is used" | That it is fair or safe |
| "The change is under 50 lines" or "under 50 USD" | That it is low risk |

## Detailed explanation
Oversight is a cost. Spend it where a wrong decision hurts most and is hardest to undo, and use sampling elsewhere so that review stays affordable and still catches drift. The size of a transaction or change is easy to measure, which is why it is tempting, but it says little about the harm.

Fairness evidence has to match the claim. Comparing the model with past human decisions, or comparing approval rates alone, can hide the problem the claim is about. Look at error rates per group, and at whether the labels used for comparison carry their own bias.

## Anti-patterns
- Skipping human review below a size threshold (amount, lines) without looking at the type of risk.
- Reviewing every decision, so review becomes a bottleneck and the gains disappear.
- Treating agreement with humans, or an acceptance rate, as proof of quality or fairness.
- Skipping bias evaluation because the model was not trained on company data.
- Treating disclosure as a substitute for evaluation.
- Hiding AI involvement from the users it affects, or presenting it as human.
- Piloting human review before the decision points, sampling and escalation criteria are defined.

## Interactions
- Guardrails (206): approvals and the guardrail level by risk.
- Testing (303): fairness slices in the eval. Monitoring (302): disparity and override rates in production.
- Task definition (101): cost of failure sets the risk level; missing input data shows up as overrides.
- Security (301): audit logs for decisions that need traceability.
- Stakeholder communication (402): reporting fairness and risk findings to the people who decide.

## Open questions / not yet decided
None. For actions such as spending money, the approval default and its risk-based exception (sampled review, a hard limit in code, an audit log, a named owner) are in `206_project-guardrails`.
