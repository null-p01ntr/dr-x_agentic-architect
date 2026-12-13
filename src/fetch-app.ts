import { createMcpHandler } from '@modelcontextprotocol/server';
import type { Knowledge } from './knowledge.js';
import { buildServer } from './mcp.js';
import type { Playbooks } from './playbooks.js';
import { RateLimiter } from './ratelimit.js';

const MAX_BODY = 256 * 1024;

export interface FetchAppOptions {
  persona: string;
  knowledge: Knowledge;
  playbooks: Playbooks;
  /** Requests per client IP per minute (per isolate). Default 60. */
  rateLimitPerMin?: number;
}

/**
 * Web-standard, auth-free front end for the MCP server: one endpoint, POST /mcp.
 * No Node APIs and no filesystem; used by the Cloudflare Worker (the Node server in http.ts is separate).
 */
export function createFetchApp(o: FetchAppOptions): { fetch: (req: Request) => Promise<Response>; close: () => Promise<void> } {
  const handler = createMcpHandler(() => buildServer(o.persona, o.knowledge, o.playbooks));
  const max = o.rateLimitPerMin ?? 60;
  const perClient = new RateLimiter(max);
  const global = new RateLimiter(max * 5);

  const plain = (status: number, body: string, headers: Record<string, string> = {}) =>
    new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers } });

  return {
    async fetch(req) {
      try {
        const client = req.headers.get('cf-connecting-ip') ?? 'unknown';
        if (!global.allow('*') || !perClient.allow(client)) return plain(429, 'Too Many Requests', { 'retry-after': '60' });

        if (new URL(req.url).pathname !== '/mcp') return plain(404, 'Not Found');
        if (req.method !== 'POST') return plain(405, 'Method Not Allowed', { allow: 'POST' });

        const declared = Number(req.headers.get('content-length') ?? 0);
        if (declared > MAX_BODY) return plain(413, 'Payload Too Large');
        const body = new Uint8Array(await req.arrayBuffer());
        if (body.byteLength > MAX_BODY) return plain(413, 'Payload Too Large');

        const res = await handler.fetch(new Request(req.url, { method: 'POST', headers: req.headers, body }));
        const headers = new Headers(res.headers);
        headers.set('cache-control', 'no-store');
        return new Response(res.body, { status: res.status, headers });
      } catch {
        return plain(500, 'Internal Server Error');
      }
    },
    close: () => handler.close(),
  };
}
