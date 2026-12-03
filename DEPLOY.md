# Deploying Dr. X to a Raspberry Pi (Linux ARM64, systemd, Cloudflare Tunnel)

Everything here is a template; substitute `<PLACEHOLDERS>`. Nothing in this repo touches Cloudflare for you.

## 0. Prerequisites on the Pi
- Node.js >= 20 for ARM64 (arm64 tarball from nodejs.org or your distro). Check: `node --version`, `uname -m` (aarch64).
- `cloudflared` already installed and running a tunnel, or install it per Cloudflare's docs.
- Dependencies are pure JavaScript (`@modelcontextprotocol/server`, `zod`); no native build needed.

## 1. Get the code onto the Pi
Either clone your git remote or copy the folder (exclude `node_modules/`, `dist/`, `.env`):

    git clone <YOUR_REPO_URL> <INSTALL_DIR>        # e.g. /opt/dr-x
    # or: rsync -a --exclude node_modules --exclude dist --exclude .env ./ <PI_HOST>:<INSTALL_DIR>/

## 2. Install and build
    cd <INSTALL_DIR>
    npm ci
    npm run build
    npm prune --omit=dev        # optional: drop TypeScript after building
    npm test                    # optional: run before pruning

## 3. Service user and .env
    sudo useradd --system --home <INSTALL_DIR> --shell /usr/sbin/nologin <SERVICE_USER>
    cp deploy/.env.example <INSTALL_DIR>/.env
    node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"   # paste as DRX_TOKEN
    chmod 600 .env && sudo chown <SERVICE_USER>: .env
Keep `DRX_BIND=127.0.0.1`; the tunnel connects locally.

## 4. systemd
    sudo cp deploy/dr-x.service /etc/systemd/system/dr-x.service
    # edit <SERVICE_USER>, <INSTALL_DIR>, <NODE_BINARY> (output of `command -v node`)
    sudo systemctl daemon-reload && sudo systemctl enable --now dr-x
    systemctl status dr-x ; journalctl -u dr-x -n 20      # expect "listening on 127.0.0.1:8787"
Local smoke test (the 404 proves the path gate):

    curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8787/mcp/wrong      # 404
    curl -s -X POST http://127.0.0.1:8787/mcp/<TOKEN> -H 'content-type: application/json' \
      -H 'accept: application/json, text/event-stream' \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

## 5. Tunnel ingress
Add the rule from `deploy/cloudflared-ingress.example.yml` to your cloudflared config (keep the catch-all last),
create the DNS route for `<DRX_HOSTNAME>`, then `sudo systemctl restart cloudflared`.

## 6. Cloudflare steps
Follow `deploy/CLOUDFLARE.md`: Access Bypass app (hostname + `mcp/*`), WAF path/method rules, rate limit,
optional Anthropic egress allowlist.

## 7. Add the connector in claude.ai
Settings > Connectors > Add custom connector. Name: `Dr. X`. URL: `https://<DRX_HOSTNAME>/mcp/<TOKEN>`. No auth.
(Needs a plan that allows custom connectors.) Then in a chat enable it from the + menu. In Claude Code, signed in
with the same account, check `claude mcp list` shows it (tool names look like `mcp__claude_ai_Dr._X__dr_x_brief`).

## 8. Test
1. External: `curl -i https://<DRX_HOSTNAME>/` -> 404/blocked; `https://<DRX_HOSTNAME>/mcp/wrong` -> 404; GET on the real path -> 405 or blocked.
2. claude.ai chat (and phone): "plan it with dr x: <something>" -> Claude should call `dr_x_brief` and answer in the template.
3. Claude Code in any project: same phrase.
4. With an empty knowledge base it must say so and not invent preferences.

## Operations
- Update knowledge: edit markdown, commit, `git pull` on the Pi, `sudo systemctl restart dr-x`.
- Rotate token: new value in `.env`, restart, update the connector URL.
- Logs contain no token or URL: only method-less startup lines and errors.
