# Stakeholder communication

Status: FINAL

## Applies when
Presenting a recommendation or an architecture decision. Writing an architecture guide or a decision record. Running feedback sessions. Handling a scope change in a deployment that is already under way. Keeping several stakeholder groups aligned.

## Principles / rules

### Lead with the decision
- Open with the decision (or recommendation), the outcome it serves, and the trade-offs accepted. Then give the reasoning, the alternatives and the implementation detail.
- With several audiences, keep that opening, then address each group's main concerns directly, in its own section.
- Two mistakes to avoid: one narrative at the same depth for everyone, and a bare announcement with no reasoning or alternatives.

### What each audience needs
| Audience | Needs |
|---|---|
| Executive sponsor | The decision, business outcomes, value and cost, high-level risks, trade-offs |
| Finance (CFO) | Cost, return, budget impact |
| Legal (general counsel) | Legal and regulatory risk, accountability |
| CIO or architecture board | Architecture, security, integration, operations |
| Security and compliance reviewer | Threat model, control mappings, residual risk and who accepts it, audit traceability |
| Engineering team | Technical reasoning, alternatives, interfaces, deployment sequence, what they must build |
| Product manager | Capabilities delivered, scope, roadmap dependencies, schedule |

### Decision records
A decision record (ADR) states:
- The decision and its context.
- The alternatives considered, and the criteria used to compare them.
- The trade-offs accepted.
- An owner, and when to revisit it: a review date or a trigger condition.

Rules:
- Never leave out rejected alternatives to keep the record short. They are the reason the record exists.
- Content matters more than a uniform template.
- A draft that lacks alternatives or trade-offs goes back to its author to add them before it is published. Do not approve it as is, and do not delete it.
- Records live in `docs/decisions/` (see `205_folder-organization`).

### Writing a guide or design document
1. Before drafting: name the audience and the questions the document must answer for them. Then outline the sections (for an architecture guide: overview, components, contracts, flows, runbooks, limitations).
2. Draft each section.
3. Validate it with the implementation team and correct it.
4. Put it under version control with a review cadence and approvers. Translation, if needed, comes last.

### Feedback sessions
- A focused agenda.
- Materials shared in advance, so people come prepared.
- Decisions and follow-ups written down during the session.
- An owner and a date confirmed for every action.

### Scope changes during delivery
1. Acknowledge the request and the need behind it.
2. State the effect on scope and timeline openly, to the stakeholder and to the delivery team.
3. Offer options: defer it, drop something else, or extend the timeline.
4. Let the stakeholder choose, and record the decision.

### Keeping stakeholders aligned
- Revisit expectations and assumptions on a regular schedule, because conditions change.
- Reconcile differing positions explicitly. Do not cover them up to reach agreement in the room. Record any that stay open.
- Escalate to the sponsor only what the groups cannot settle themselves, not every disagreement.
- Flag conflicts between a request and the agreed plan as soon as they appear.

## Decision criteria
| Situation | Response |
|---|---|
| Mixed audience, one decision | Decision, outcomes and trade-offs first, then a section per audience |
| Security or compliance review | Threat model, control mappings, residual risk, audit trail |
| Roadmap planning | Capabilities and feature dependencies, for the product manager |
| ADR draft without alternatives or trade-offs | Return it to the author to add them before publishing |
| New scope during delivery | Show the impact, offer defer, descope or extend, let the stakeholder choose |
| Stakeholders disagree | Reconcile explicitly, record what stays open, escalate only if unresolved |

## Detailed explanation
Each audience decides something different from the same material. The executive approves the direction, finance the money, legal the risk, security the controls, engineering the build, product the schedule. Leading with the decision lets each of them find their part quickly. Per-audience sections give each one the depth it needs without burying the others.

A decision record is read later, by people who were not in the room. Without the alternatives and the criteria, they cannot tell whether the decision still holds when conditions change. The owner and the review trigger make sure someone checks.

## Anti-patterns
- Opening with a component list or detailed cost tables before the decision.
- One dense narrative for every audience.
- Announcing a decision without reasoning, alternatives or trade-offs.
- ADRs without alternatives, criteria, owner or a review trigger.
- Meetings with no agenda, no pre-read and no written decisions.
- Absorbing new scope silently, hiding it from the team, or declining it with no options.
- Papering over disagreement, or escalating every disagreement.

## Interactions
- Task definition (101): users and goals come first in any document too.
- Folder organization (205): where decision records live.
- Service levels (104): the targets that stakeholders agree to.
- Responsible AI (401): fairness and risk findings to report.
- Monitoring (302): every alert has an owner. Decisions do too.

## Open questions / not yet decided
None.
