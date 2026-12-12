Path: `CLAUDE.md` at the repo root. Configuration, not documentation. Under 150 lines. Detail goes to `docs/` and is linked with `@docs/...` (only link files that exist).

```markdown
# <Project name>

<2-3 sentences: what the project is for.>

## Commands
| Task | Command |
|---|---|
| <build> | `<real command>` |

Only commands that were run successfully. Mark any other "unverified".

## Architecture
<Where each kind of work is done and where data flows. A few lines; link `@docs/...` for more.>

## Rules
- <project-specific rule>

## Don't
- <project-specific "don't">

## References
- @docs/<file>.md
```

Rules: remove any line that would be equally true for any project. No pasted documents. No secrets. For an existing `CLAUDE.md`: read it first, merge, show the diff, never delete it.
