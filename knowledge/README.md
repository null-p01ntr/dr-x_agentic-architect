# Knowledge base (placeholder)

This directory holds Dr. X's knowledge as plain markdown: your architecture decisions,
guardrails, tuning preferences and monitoring-tool notes. It is intentionally empty.
Dr. X must never invent content; if nothing here covers a question, it says so.

The server reads every `*.md` file under this directory (except this `README.md`) at startup.
Edit, commit, restart to publish changes. Nothing is written back.

## Conventions

### `INDEX.md` (optional)
If present at `knowledge/INDEX.md`, it takes priority and defines the index shown by `dr_x_brief`.
One entry per line:

    - [topic-id](relative/path.md) - one-line summary of when this applies

`topic-id` is what `dr_x_read` accepts. Without an `INDEX.md`, the server derives topic ids
from file paths (e.g. `decisions/0001-foo.md` -> `decisions/0001-foo`).

### Decision records (ADRs)
Name files `NNNN-short-slug.md` (zero-padded sequence), e.g. `decisions/0001-<slug>.md`.
Suggested sections: Status, Context, Decision, Consequences, Applies when.

### Other files
Any other markdown (guardrails, tuning, monitoring) can live in any subfolder.
