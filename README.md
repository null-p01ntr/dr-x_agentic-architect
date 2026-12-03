# Dr. X: architect-advisor MCP server

Read-only remote MCP server (Streamable HTTP) that gives Claude clients the owner's agentic-AI
architecture decisions, guardrails and preferences. No model calls, no API keys, no writes.

Status: phase 1 (scaffold). See `docs/verification.md` for connector/SDK findings.

Layout: `knowledge/` (markdown, empty), `persona/` (persona + response template), `src/`, `deploy/`, `tests/`.
Config comes from environment variables only (see `deploy/.env.example` once added).
