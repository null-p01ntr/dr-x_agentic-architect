# Risk and compliance

Status: FINAL

## Applies when
Running a risk assessment for a planned or live deployment. Checking a deployment against a specific regulation. Deciding who writes, reviews and publishes shared AI assets (Skills, shared prompts, procedures) that many teams use.

The technical controls themselves (authentication, tokens, personal data, logging) are in `301_security-and-authentication`. This file covers the assessment process and the governance around it.

## Principles / rules

### Risk assessment, in order
1. Identify the assets the deployment touches (data, systems, accounts, actions) and how sensitive each one is.
2. List the threat actors and attack routes that apply (for example prompt injection, data leakage, misuse of tools, insiders).
3. Assess each threat against each asset: estimate likelihood and impact.
4. Recommend mitigations. Decide which residual risks are accepted.
5. Record the outcome: risks, mitigations, residual risk, and who accepted each one.

Steps 1 and 2 come before any estimate. Mitigations come only after the analysis.

### Regulatory compliance check, in order
1. Decide whether the regulation applies, based on the data types, the jurisdiction and the audience.
2. List the compliance features the vendor provides and confirm which ones are switched on.
3. Map the deployment's data flows to the specific clauses.
4. Compare the controls in place with the requirements, to find gaps.
5. Record the gaps with remediations and residual risk, for sign-off.
6. Schedule the remediation work by priority.

### Governing shared AI assets (Skills and shared procedures)
- One source per procedure. A procedure that must be applied the same way in several workflows is packaged once (for example as a Skill), versioned, and referenced by every workflow. It is never copied into each system prompt or rewritten by each team.
- Every shared asset has an owner: the team that holds the knowledge. For example, the compliance team owns a regulatory disclosure procedure, and updates it when the rules change.
- Authorship is federated, with a central review before publication. Domain teams write and update their own assets. A central reviewer checks ownership, security, tool permissions, duplication, versioning, test evidence and compliance before anything is published.
- A Skill can carry scripts and grant tool access, so review it like code before it is published.
- A Skill is guidance, not enforcement. Authorization (who may use the capability) and the audit log stay in the application layer. Content rules that belong to the procedure (disclaimers, banned wording, format) can live in the Skill.

## Decision criteria
| Situation | Do |
|---|---|
| New deployment touching sensitive data or actions | Full risk assessment before build approval |
| A regulation may apply | Applicability check first. Map clauses only after it applies |
| Same procedure in several workflows | One owned, versioned asset, referenced by all |
| Many teams writing shared assets | Federated authorship, central review gate |
| A control must hold whatever the model does | Enforce it in the application, not in a Skill or prompt |

| Governance model for shared assets | Problem |
|---|---|
| Each developer publishes freely | Inconsistent and possibly unsafe assets |
| Teams publish with no review | Same, at team scale |
| One central team writes everything | Bottleneck, and content is cut off from the people who know it |
| Teams write, central review publishes | Recommended |

## Detailed explanation
Risk is likelihood times impact against something of value. Without the assets and their sensitivity, impact cannot be estimated. Without the threat actors and attack routes, likelihood cannot be estimated. That is why the inventory comes first.

Compliance work fails most often by mapping clauses for a regulation that does not apply, or by missing one that does. Applicability, together with what the vendor already provides, sets the scope of the mapping.

## Anti-patterns
- Proposing mitigations before the assets and threats are known.
- Residual risk with no named person who accepted it.
- Mapping data flows to clauses before deciding whether the regulation applies.
- A shared procedure pasted into each workflow, so updates reach some workflows and not others.
- Shared assets with no owner, or published with no review.
- Relying on a Skill or a prompt for authorization or audit logging.

## Interactions
- Security (301): the controls that mitigate the risks, data classes and provider terms.
- Guardrails (206): risk level sets the guardrails. Responsible AI (401): risks to people.
- Stakeholder communication (402): the threat model, control mappings and residual risk are what security and compliance reviewers need.
- Tool usage (201): tools and Skills that the shared assets provide.

## Open questions / not yet decided
None. Re-run the risk assessment when the deployment's data, tools, audience or jurisdiction change.
