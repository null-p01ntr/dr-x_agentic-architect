# Cloudflare side (document only; nothing here has been applied)

All values are placeholders. Do these in the Cloudflare dashboard (or your own IaC) after the app runs on the host.

## Why bypass Access for one hostname
claude.ai connector requests come from Anthropic's servers and cannot complete an Access login. So this one
hostname gets an Access **Bypass** policy; the secret path token and the WAF rules below are the protection.
Keep every other hostname behind Access.

## 1. DNS / tunnel
- Add a public hostname `<DRX_HOSTNAME>` to the tunnel `<TUNNEL_ID>` pointing at `http://127.0.0.1:8787`
  (or use `cloudflared-ingress.example.yml`, then `cloudflared tunnel route dns <TUNNEL_ID> <DRX_HOSTNAME>`).
- Use a dedicated hostname so the bypass cannot cover anything else.

## 2. Access: Bypass application scoped to hostname + path
- Zero Trust > Access > Applications > Add > Self-hosted.
- Application domain: `<DRX_HOSTNAME>`, path `mcp/*`.
- Policy: action **Bypass**, include **Everyone**.
- Do not create a wildcard app that overlaps other hostnames. Everything outside `/mcp/*` on this hostname
  is blocked by the WAF rule below and 404s at the tunnel.

## 3. WAF custom rules (Security > WAF > Custom rules), in this order
1. **Block non-allowlisted paths** - Action: Block
   `(http.host eq "<DRX_HOSTNAME>" and not starts_with(http.request.uri.path, "/mcp/"))`
2. **Block unexpected methods** - Action: Block
   `(http.host eq "<DRX_HOSTNAME>" and http.request.method ne "POST")`
3. **Optional: Anthropic egress IP allowlist** - Action: Block
   `(http.host eq "<DRX_HOSTNAME>" and not ip.src in {<ANTHROPIC_EGRESS_CIDRS>})`
   Get the current ranges from Anthropic's published IP address list (check the docs, they change). Caveats:
   the list may not cover every surface (e.g. Claude Code on your devices connects to the connector via
   Anthropic's servers for account connectors, but a direct `claude mcp add` from your own machine would come
   from your IP). Enable only after testing both claude.ai chat and Claude Code, and keep a way to turn it off.

## 4. Rate limiting rule (Security > WAF > Rate limiting rules)
- Match: `http.host eq "<DRX_HOSTNAME>"`.
- Characteristics: IP. Example: 30 requests / 1 minute, action Block for 10 minutes.
- The app also rate-limits (`DRX_RATE_LIMIT_PER_MIN`), counting 404s too, to slow token guessing.

## 5. Other hardening
- Turn on Bot Fight / Super Bot Fight only if it does not challenge the connector (test it; a challenge breaks MCP).
- Cache: ensure no cache rule applies to the hostname (the app sends `Cache-Control: no-store`).
- Rotate the token (edit `.env`, restart, update the connector URL) if the URL ever leaks into logs or screenshots.
- Do not enable Cloudflare request logging of full URLs to a place others can read; the path contains the secret.
