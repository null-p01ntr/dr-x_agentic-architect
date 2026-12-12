# Upgrade testing

Status: FINAL

## Applies when
- After creating a project or after any restructure or configuration change to an existing one, before declaring it done.
- Before switching to a new model version or a new prompt.

## Principles / rules

### Eval vs monitoring
- Eval (this file) is the pre-deploy measurement. It runs on a fixed test set before release and decides if a version may ship.
- Monitoring (302) is the post-deploy watching. It runs on live traffic after release and shows what really happens.
- Eval cannot see what real users will do. Monitoring cannot stop a bad release before it ships. Use both.
- The loop: monitoring finds failures (observe, detect, diagnose), they become golden-set cases here, the eval gates the fix (improve), and monitoring confirms it in production. The stages are in 302.

### Project and repo changes
- Run every command listed in `CLAUDE.md` and show that it works.
- Existing project: existing code must keep working after the change.
- New project: everything that was scaffolded builds and runs.
- Finish with a short report: which files changed, what was done and why.

### Model and prompt upgrades
- Never switch a model or prompt on a hunch. Run the same test set on the old and the new one, and compare scores.
- Use a fixed golden set of real questions with known good answers (see 302 for how it grows from production failures).
- Change one thing at a time (model, prompt, tools, or retrieval), so you know what caused a change.
- Grade with the cheapest method that can judge the property (see Grading methods).
- Grade the whole run, not only the final answer. For agents, also check the tool calls and the steps taken.
- Shadow-test on sampled live traffic before the switch (see 302).
- Keep the old version ready to roll back to.

### Grading methods
Code-based grading:
- A rule checks the output: exact match, regex, valid JSON or schema, unit tests, tool-call checks, number checks.
- Fast, cheap, repeatable, no judgment needed.
- Default choice. Use it wherever a rule can decide.
- Brittle trap: a strict rule fails correct answers that are worded or formatted differently ("42" vs "forty-two", extra spaces, a different but valid field order). Scores then drop for harmless changes, and the test stops measuring quality.
  - Check the result, not the wording. Compare parsed values, not raw text.
  - Normalize before comparing (case, whitespace, number formats).
  - Accept all valid answers, not just one.
  - Do not use exact match on free text. Use a model grader or a looser check.
  - When a case fails, read it. Decide if the model was wrong or the rule was too strict. Fix the rule if it was too strict.
  - Treat a sudden score drop on a harmless change (new model version, small prompt edit) as a warning sign of brittle tests.

Model-based grading:
- An LLM scores the output against a rubric.
- Use it for what rules cannot check: tone, completeness, faithfulness to sources, helpfulness.
- This is the "LLM as judge" method. Rules for a good judge are below.

Key rules (do not skip these):

- Use a different model than the one being graded. A model tends to favor its own output and repeats its own blind spots. Use a stronger model where you can.
- Calibrate with human-graded examples. Put a few examples in the judge prompt (few-shot) that humans already graded: include good, bad, and borderline cases, each with the grade and a short reason. Re-pick them when the rubric changes.
- Allow "cannot determine". Tell the judge it may answer "cannot determine" when the output, the source, or the rubric does not give enough to decide. A forced guess is worse than an honest "unsure".
- Give rejected outputs an escape hatch. A rejection must never be final on the judge's word alone. Send "cannot determine" results and a sample of rejections to human review, and allow an appeal or a retry. This stops a wrong judge from silently blocking good outputs.

Rubric and output:

- Write a clear, narrow rubric. One property per call.
- Define each score level, with an example for each.
- Prefer pass/fail or a small scale (3-5 points) over fine-grained scores.
- Ask for the reasoning first, then the score, in a fixed format that code can parse.
- Give a reference answer or source text when one exists.

Comparing versions:

- For old vs new, ask "which is better?" instead of scoring each alone. Randomize the order of the two answers.

Known biases to guard against:

- Position bias: favoring the first answer.
- Length bias: favoring longer answers.
- Self-preference: favoring output from its own model family.
- Being fooled by confident-sounding wrong answers.

Trusting the judge:

- Measure how often the judge agrees with human labels on a held-out set (not the few-shot examples). Do this before trusting it.
- Re-check after any change to the judge model, the rubric, or the examples.
- Keep a small set of human-labeled cases as a fixed anchor.
- Re-run borderline cases several times, or use temperature 0 for steadier results.

Cost:

- Use a cheaper judge for large volumes.
- Judge calls repeat the same rubric and few-shot examples. Put them first in the prompt and cache them. For large offline runs, use batch (see `204_cache-and-batch-logic`).
- Use a stronger judge for disagreements and high-risk cases.

Human grading:
- The most accurate, and the slowest and most expensive.
- Use it to:
  - Create the first labels.
  - Calibrate the model grader.
  - Spot-check a sample of results.
  - Judge subjective or high-risk output.

### Test types
Each type covers a different risk. Pick them by the risks the system carries:

| Type | What it covers |
|---|---|
| Unit | One component's logic in isolation (prompt template rendering, parsers, tool input validation) |
| Integration (end to end) | Correctness across components: data passing between retrieval, model, tools and output handling. Failures often sit at the boundaries, even when each part works alone |
| Adversarial | Safety under attack: prompt injection, malformed and oversized inputs, attempts to leak data or misuse tools. These are the cases that must be blocked (see `206_project-guardrails`) |
| Regression | Behavior unchanged against known-good outputs: the golden set against the frozen baseline |
| Smoke | The core paths still work after each deployment |

- A system that handles sensitive data, or that users reach directly, needs integration and adversarial tests as a priority. Unit, regression and smoke tests alone cover neither attacks nor cross-component failures.

### Test stages
Order of tests, from safest to riskiest:
1. Offline eval test: a test run without users. Fast, cheap and repeatable. Run both versions on the golden set. Always start here. No one waits for the result, so use batch (50% off) and cache the shared rubric, judge examples and source documents (see `204_cache-and-batch-logic`). Do not use batch for live splits or canaries.
2. Live traffic split (A/B): a variant branch that works with real data. It is risky and needs monitoring. It splits real traffic between the current version (A) and the new version (B) and compares outcomes. Use it only after the offline tests pass, because offline sets never match live traffic exactly.
3. Canary release: a variant shipped only to a small group of users (for example 5%). Ramp up only if it holds.

Optional stage between 1 and 2: shadow test. Run the new version on live inputs, but do not show its output to users. Compare it to the current one.

How to run a live split or a canary:
- Decide the main metric, the guardrail metrics and the pass rule before you start. Examples: main metric is task success; guardrails are cost per task, latency, refusal rate, escalation rate.
- Assign users or sessions to A or B at random, and keep each user in the same arm for the whole test.
- Change only the thing under test.
- Run long enough to collect enough cases and to cover normal cycles (for example a full week).
- Do not stop early because B looks good. Early results are noise.
- Check that the split is what you planned (for example 5/95). A wrong split means a bug.
- Set a rollback trigger in advance. If a guardrail breaks, switch back at once.
- Use the same graders (code, model, human) on both arms, with the same rubric and judge version.

When not to run a live split:
- The risk is high and a wrong answer is costly. Use offline tests and human review, then a very small canary.
- Traffic is too low to reach a clear result in a reasonable time. Use a larger offline set instead.

### Champion, frozen baseline and goal
- The champion is the version running now. A new version (the challenger) must not break it.
- Define the baseline before you start: the champion's scores on every metric, on the golden set. Write the numbers down.
- Freeze the baseline. Do not re-run or edit it to make the challenger look better. Keep the golden set, the grader, the rubric and the settings fixed too. Refresh the baseline only on purpose, and re-score both versions when you do.
- State the goal in one clear sentence with a number. Example: "raise task success from 82% to 88% without raising cost per task or p95 latency."
- Without a clear goal, the work never ends: there is always one more tweak to try. The goal says when to stop.
- Set a stop rule: when the goal is met, ship it. If it is not met after a set number of tries, stop and rethink the approach.
- Guard the other metrics. A win on the main metric does not count if a guarded metric gets worse beyond its allowed limit.

### Score on several dimensions
- Score every dimension that matters, not one number. Typical set: correctness, completeness, format, safety, tone, cost, latency, refusal rate.
- Grade all of them on every eval run. Use the method that fits each one (code, model or human).
- Keep the scores separate in the report. A single blended score hides trade-offs.
- Mark each metric as the target or as a guard. The target must improve. Each guard must not get worse beyond its limit.
- Check that the metrics do not conflict with each other. Better quality at 3x the cost may not be a win.

### Rigor basics
- Write down the metric and the pass rule before you run the test. Do not choose them after seeing results.
- Compare on the same cases. Run old and new on the same inputs and compare case by case (a paired comparison). This removes much of the noise.
- Small sets are noisy. A 2-point gain on 50 cases means nothing. Report a confidence interval or a range, not just one number. If the gain is inside the noise, call it a tie.
- Outputs vary between runs, even at temperature 0. Run each case several times (for example 3-5) on important tests and use the average or the pass rate.
- Split the golden set into two parts:
  - A dev set: used to tune prompts and settings.
  - A test set: not touched until the final check. If you tune against it, it stops being a test.
- Prevent leakage. Test cases must not appear in prompt examples, few-shot examples, retrieval data, or fine-tuning data.
- Make the set match reality. Sample from real traffic. Include rare and hard cases. Give risky cases more weight.
- Look at slices, not only the overall score. A good average can hide a bad category, a language, or a customer type.
- Read the failures by hand. A score alone does not say why something failed.
- Record what you tested: pinned model ID (not an alias that can change), prompt version, settings, tools, grader and judge versions, date. Without this the result cannot be repeated.
- Keep the grader fixed during a comparison. Changing the judge or rubric between A and B ruins the result.
- Do not run many comparisons and report only the best one. The more you test, the more likely a lucky result.

### When the eval must be rerun
The result is not valid and the eval must be rerun, with proper metrics and goals, when any of these is true:
- The win rests on a few good runs or cases (cherry picking).
- Many metrics changed at once, so you cannot tell which change caused the result.
- Other metrics were not checked or were ignored.
- No baseline was defined, or it was changed during the test.
- The goal was missing or unclear.
- The grader, rubric, golden set or settings changed during the comparison.

Before the rerun: fix the problem, write down the metrics, the guards, the baseline and the goal, then run again. Do not patch the old result.

## Decision criteria
- A project or repo change is done only when every documented command has been run successfully. If one fails, fix the documentation or the change.
- A model or prompt upgrade is ready only when:
  - The new version meets the stated goal against the frozen baseline.
  - No guarded metric got worse beyond its limit (the champion is not broken).
  - No critical case got worse.
  - All metrics were scored, not only the target one.
- Pick the grading method in this order:
  1. Can a rule check it? Use code grading.
  2. If not, can a clear rubric describe it? Use model grading, checked against human labels.
  3. If neither works, or the risk is high, use human grading.
- Choose the test stage by risk:
  - Low risk: offline golden set.
  - Medium risk (user-facing): offline, then shadow, then a live traffic split or a small canary release.
  - High risk: offline with a human review, then shadow, then a very small canary with a fast rollback.
- Combine them. Code grading catches format and hard facts. Model grading covers quality. Humans calibrate and spot-check.
- High-risk systems (money, health, legal, security): the golden set is a release gate, and humans review a sample of results before the switch.

## Detailed explanation
Upgrade test flow:
1. Write down the goal, the target metric, the guarded metrics and the stop rule.
2. Freeze the golden set, the grader and the settings.
3. Run the current version (champion). Record scores on every metric, per method. This is the frozen baseline.
4. Run the new version (challenger) on the same set.
5. Compare every metric, and the individual cases that got worse.
6. Review the regressions by hand. Decide if each is real or a grader mistake.
7. If the scores are good, move to the next stage: shadow test, live traffic split, or canary release, by risk.
8. Switch, watch the same metrics in production, and keep the rollback ready.
9. If any rerun condition applies, fix it and run the eval again.

Why compare case by case: an average can go up while an important case gets worse.

## Anti-patterns
- Documenting commands that were not run.
- Reporting completion without proof.
- Switching models or prompts with no before-and-after scores.
- Changing several things at once, then not knowing which one helped.
- Using a model grader for something a rule can check.
- Brittle code-based tests: exact match on free text, or rules that reject valid answers that are worded or formatted differently.
- Trusting a model grader that was never checked against human labels.
- Judging with the same model that produced the answer.
- A judge with no human-graded examples in its prompt.
- A judge that must pick a grade and cannot say "cannot determine".
- Rejecting an output on the judge's word alone, with no human review or appeal path.
- A vague rubric ("rate the quality"), or judging several properties in one call.
- Human-only grading that cannot scale.
- Grading only the final answer of an agent and ignoring its tool calls.
- A golden set that never changes, or only has easy cases.
- Picking the metric or pass rule after seeing the results.
- Calling a small gain on a small set a win.
- Tuning prompts against the same set used for the final check.
- Test cases leaked into prompt examples or training data.
- Judging only the overall average and ignoring slices.
- Comparing against an unpinned model alias that changed during the test.
- Stopping an A/B test early because one side looks better.
- An A/B test with no guardrail metrics and no rollback trigger.
- Changing the grader or rubric in the middle of a comparison.
- Running large offline evals at full price, uncached and synchronous.
- Using batch for a live split or canary, where results cannot wait.
- Cherry picking: trusting a few successful runs. It may be luck, so it is not a real win.
- Moving metrics: many metrics change at once, so you cannot trace which change caused the win. The result is unreliable.
- Ignoring the other metrics: improving the target while a guarded metric (cost, latency, safety, another quality) gets worse.
- No baseline defined, or a baseline that was changed during the test.
- A goal that is not specified properly, which causes endless loops of tweaking.
- Scoring one blended number instead of every dimension.
- Shipping a challenger that breaks the champion on a metric nobody checked.

## Interactions
- Commands come from `101_task-definition`. Layout comes from `205_folder-organization`.
- Monitoring (302): production failures feed the golden set, and the same graders run on sampled live traffic. 302 also defines the monitoring stages (observe, detect, diagnose, improve) and how dashboards and alerts differ. This file is the "improve" gate.
- Model tiers (103): upgrade tests decide when a cheaper tier is good enough.
- RAG (202): grade retrieval and answers separately.
- Agentic or workflow (102): agent runs are graded on steps and tool calls too.
- Cache and batch (204): offline evals are the best fit for batch plus caching.

## Open questions / not yet decided
None. Defaults used by this file:
- Golden set size: at least 50 cases for low risk, at least 200 for medium and high risk, with at least 10 per category.
- Pass rule: the goal is met against the frozen baseline, no guard is worse beyond its limit (default 2 points, or the noise range if larger), and no critical case is worse.
- Grader: the strongest model available that is not the model being graded.
- Few-shot examples for the judge: 3 to 6, covering pass, fail and borderline. Refresh them when the rubric changes and at least every quarter.
- Human review: all "cannot determine" results and 5-10% of rejections.
- Canary: 5% of traffic for about one week. High risk: 1% with a fast rollback.
- Repeat runs per case: 3.
- This file stays one file. If the judge section grows much larger, move it to its own file.
