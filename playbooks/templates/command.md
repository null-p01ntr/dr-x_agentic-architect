Path: `.claude/commands/<name>.md`. Create only for a job that recurs (for example add a module, prepare a PR, write tests) and that you have run.

```markdown
---
description: <one line: what this command does>
---
<Instructions for the job, in imperative steps. Refer only to real files and to commands that were verified.>

$ARGUMENTS
```

Rules: no placeholder or empty files. Never invent a command or script.
