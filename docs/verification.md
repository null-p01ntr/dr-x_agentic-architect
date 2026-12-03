# Verification findings (phase 1)

Checked via web search on 2026-12-03 against claude.com / support.claude.com docs and the npm registry.
Items marked UNCONFIRMED should be re-checked against the live docs before relying on them.

## 1. claude.ai custom connector requirements
- Remote MCP servers over HTTPS. A URL ending in `/sse` selects legacy SSE; otherwise Streamable HTTP.
  Streamable HTTP is not stated outright in the snippets I saw (UNCONFIRMED, but it is the current standard).
- Auth options: OAuth 2.0, **no authentication**, or static header credentials.
- **Authless is supported**, so a secret path works: the connector is configured with the full URL
  (`https://host/mcp/<token>`) and no auth. Caveat: it is effectively authless and the URL is the secret.
  Treat the token like a password and rotate if it leaks.
- The MCP auth spec forbids access tokens in the *query string*. A path segment is different, but prefer
  the path form and never log URLs.
- Calls originate from Anthropic's cloud, not the user's device, so the server must be publicly reachable.
- Plan: sources disagree on whether Free plans get one custom connector; Pro/Max/Team/Enterprise do.

## 2. Claude Code and account connectors
- Docs say connectors added on claude.ai are available in Claude Code (terminal and cloud) when signed in
  with the same Claude account. Per-conversation toggle behaviour in Claude Code: UNCONFIRMED.
  (Test after deployment with `claude mcp list`.)

## 3. Mobile app
- Mobile can use previously configured remote connectors. Add them on web/desktop first. In claude.ai you
  enable the connector per conversation from the + menu.

## 4. Official MCP SDK
- TypeScript: `@modelcontextprotocol/sdk` 1.32.2 (v1, many deps: express, hono, jose...) and the new
  `@modelcontextprotocol/server` 2.4.0 (deps: zod, core only; Node >=20; pure JS, fine on ARM64).
  Stateless Streamable HTTP is supported. Python also has an official SDK; I did not confirm its current state.
- **Recommendation: TypeScript with `@modelcontextprotocol/server` v2**, no web framework (plain `node:http`).
  Smallest dependency tree, fast start. I will confirm the v2 API against its docs at the start of phase 2.
  Fallback: v1 SDK if v2's handler API doesn't fit.
- Python 3.9 on this machine is too old for the current Python SDK, another reason for TypeScript.
