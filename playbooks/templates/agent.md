Path: `.claude/agents/<name>.md`. Create only for a job that benefits from a separate context (for example code-reviewer, test-writer).

```markdown
---
name: <short-name>
description: <when to use this subagent, in one or two sentences>
tools: <only the tools the job needs, e.g. Read, Grep, Glob>
---
<The subagent's instructions: its job, its inputs, and the exact output format it must return.>
```

Rules: least privilege (list only needed tools; add write tools on purpose). No placeholder or empty files.
