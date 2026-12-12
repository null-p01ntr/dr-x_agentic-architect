# Backlog

## Connector icon not shown in claude.ai (parked 2026-12-12)

**State:** The logo is done and live. The README banner uses `assets/drx_logo.png`. The server sends
`serverInfo.icons` (128px PNG data URI, `src/icon.ts`, built from `assets/drx_icon_128.png`).
claude.ai still shows the generic globe for the Dr. X custom connector.

**Why:** claude.ai ignores `serverInfo.icons` for custom connectors; the Claude Docs page on custom
connectors does not mention icons. Tracked upstream: https://github.com/anthropics/claude-ai-mcp/issues/152
(open). Tried by others without success: data URI, https URL, `/favicon.ico`, `<link rel="icon">`.

**Revisit when:** issue #152 is closed or Anthropic documents a connector icon mechanism. Then re-add the
connector and check; the embedded icon may start working with no change.

**Not worth doing (decided):** one commenter reported an icon appearing after adding `logo_uri` to
`/.well-known/oauth-authorization-server`, but another could not reproduce it. Dr. X uses "No sign-in" with a
token in the URL, so fake OAuth metadata could trigger an OAuth flow and break the connector, and it would need a
new Cloudflare rule outside `mcp/*`.
