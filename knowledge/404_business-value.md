# Business value

Status: FINAL

## Applies when
Defining what value a deployment must deliver, and reading post-deployment results or stakeholder feedback to judge whether it does. Classifying an observation (a time saving, a cost overrun, a missed target) under the right business-value pillar.

## Principles / rules

### The five pillars
| Pillar | What it measures | Example |
|---|---|---|
| Efficiency | Less time or effort per unit of work, or more units per person on the same task | Summaries take 6 minutes instead of 47. Each analyst processes three times more orders per day |
| Productivity | More valuable output for the business overall (revenue, billable work, outcomes) | Billable output rises because saved time goes into client work |
| Transformation | The way work is done changes: roles removed or redeployed, processes redesigned | The manual data-entry role is gone, and its staff now manage vendor relationships |
| Solution cost | What it costs to run the solution (model, API, infrastructure) against budget | API costs run 40% over the per-transaction budget |
| Performance SLA | Results against committed service targets (latency, availability, throughput) | 11-second responses against a committed 5 seconds |

### Classification rules
- Classify each observation by what it measures, not by whether it is good or bad news.
- A time saving is efficiency. It becomes productivity only when the saved time turns into more output. If output has not changed, productivity is "not yet realized".
- Time people spend checking and correcting AI output is an efficiency loss. It offsets the gain. Net efficiency is the time saved minus the review and correction time.
- Higher spend on API calls or infrastructure (for example from redundant retries) is a solution-cost issue, not an SLA issue.
- A latency or availability figure is an SLA matter only when it is compared with a committed target.
- A changed role or process is transformation, even when the same work also got faster.

### Measuring value
- Set a baseline before launch, and the target for each pillar that matters (see `101_task-definition`, success criteria).
- Cost per completed task includes the people's time: review, correction, escalation (see `104_service-levels-cost-time-quality`).
- Track outcome metrics tied to the real task, not only activity (calls made, answers given). Monitoring carries them (see `302_post-production-monitoring`).

## Decision criteria
| Observation | Pillar |
|---|---|
| Task takes less time | Efficiency gain |
| More units per person on the same task | Efficiency gain |
| Less time spent, but output unchanged | Productivity not yet realized |
| Extra human review or correction time | Efficiency loss that offsets the gain |
| Work redesigned, roles removed or redeployed | Transformation |
| Spend over budget | Solution cost |
| Missed a committed latency or uptime target | Performance SLA |

## Detailed explanation
Stakeholders tend to report what they see: faster tasks, a higher bill, a slow month-end run. Sorting each observation into a pillar shows what was actually delivered and what was only promised. The most common mistake is counting a time saving as productivity before any extra output appears. The second is ignoring the review time that AI output adds.

## Anti-patterns
- Calling a time saving a productivity gain while output is flat.
- Reporting gross time saved without subtracting review and correction time.
- Treating a cost overrun as a performance problem, or the other way round.
- Claiming value with no baseline measured before launch.
- Measuring activity instead of outcomes.

## Interactions
- Task definition (101): success criteria and the baseline.
- Service levels (104): cost, time and quality targets. The SLA pillar checks them.
- Monitoring (302): the production data behind each pillar. Optimization (304): acts on solution-cost and SLA findings.
- Stakeholder communication (402): reporting value to each audience.

## Open questions / not yet decided
- The line between efficiency and productivity is a convention. Here, more output per person on the same task counts as efficiency, and productivity means more valuable output for the business. Adjust it if the organization uses other definitions.
