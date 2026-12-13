import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createMcpHandler } from '@modelcontextprotocol/server';
import type { Config } from './config.js';
import type { Knowledge } from './knowledge.js';
import { buildServer } from './mcp.js';
import { loadPlaybooks, type Playbooks } from './playbooks.js';

const MAX_BODY = 256 * 1024;
const PREFIX = '/mcp/';

class RateLimiter {
  private hits = new Map<string, { n: number; reset: number }>();
  constructor(private max: number, private windowMs = 60_000) {}
  allow(key: string, now = Date.now()): boolean {
    if (this.hits.size > 10_000) for (const [k, v] of this.hits) if (v.reset <= now) this.hits.delete(k);
    const h = this.hits.get(key);
    if (!h || h.reset <= now) {
      this.hits.set(key, { n: 1, reset: now + this.windowMs });
      return true;
    }
    return ++h.n <= this.max;
  }
}

const digest = (s: string) => createHash('sha256').update(s).digest();

export function createApp(
  cfg: Config,
  persona: string,
  knowledge: Knowledge,
  playbooks: Playbooks = loadPlaybooks(),
): { server: Server; close: () => Promise<void> } {
  const handler = createMcpHandler(() => buildServer(persona, knowledge, playbooks));
  const tokenDigest = cfg.token === null ? null : digest(cfg.token);
  const perClient = new RateLimiter(cfg.rateLimitPerMin);
  const global = new RateLimiter(cfg.rateLimitPerMin * 5);

  const send = (res: ServerResponse, status: number, body = '', headers: Record<string, string> = {}) => {
    res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers });
    res.end(body);
  };

  const server = createServer(async (req, res) => {
    try {
      const client = (cfg.trustProxy && header(req, 'cf-connecting-ip')) || req.socket.remoteAddress || 'unknown';
      if (!global.allow('*') || !perClient.allow(client)) return send(res, 429, 'Too Many Requests', { 'retry-after': '60' });

      // Path gate first: anything but the exact endpoint is a plain 404 (never reveals the path shape).
      // Token mode: /mcp/<token>. Open mode (DRX_OPEN=1): plain /mcp.
      const path = (req.url ?? '').split('?')[0]!;
      if (tokenDigest === null) {
        if (path !== '/mcp') return send(res, 404, 'Not Found');
      } else {
        const supplied = path.startsWith(PREFIX) ? path.slice(PREFIX.length) : '';
        if (!timingSafeEqual(digest(supplied), tokenDigest) || supplied === '') return send(res, 404, 'Not Found');
      }

      if (req.method !== 'POST') return send(res, 405, 'Method Not Allowed', { allow: 'POST' });

      const body = await readBody(req);
      if (body === null) return send(res, 413, 'Payload Too Large');
      const origin = `http://${req.headers.host ?? 'localhost'}`;
      const webReq = new Request(origin + '/mcp', {
        method: 'POST',
        headers: toHeaders(req),
        body: new Uint8Array(body),
      });
      const webRes = await handler.fetch(webReq);
      const headers: Record<string, string> = {};
      webRes.headers.forEach((v, k) => (headers[k] = v));
      headers['cache-control'] = 'no-store';
      res.writeHead(webRes.status, headers);
      res.end(Buffer.from(await webRes.arrayBuffer()));
    } catch {
      if (!res.headersSent) send(res, 500, 'Internal Server Error');
      else res.end();
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;

  return {
    server,
    close: async () => {
      await handler.close();
      await new Promise<void>((r) => server.close(() => r()));
    },
  };
}

function header(req: IncomingMessage, name: string): string | undefined {
  const v = req.headers[name];
  return Array.isArray(v) ? v[0] : v;
}

function toHeaders(req: IncomingMessage): Headers {
  const h = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined || k === 'host' || k === 'content-length' || k === 'transfer-encoding' || k === 'connection') continue;
    h.set(k, Array.isArray(v) ? v.join(', ') : v);
  }
  return h;
}

async function readBody(req: IncomingMessage): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_BODY) return null;
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks);
}
