import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/http.js';
import { loadKnowledge } from '../src/knowledge.js';
import { loadPlaybooks, type Playbooks } from '../src/playbooks.js';
import type { Config } from '../src/config.js';

export const TOKEN = 'T'.repeat(40);
export const PERSONA = '# Test persona\n\n# Response template\n1. Decisions that apply';

/** Creates a temp knowledge dir from a {relativePath: content} map (test fixtures only). */
export function fixtureDir(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'drx-test-'));
  for (const [p, c] of Object.entries(files)) {
    const full = join(dir, p);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, c);
  }
  return dir;
}

export async function startApp(
  files: Record<string, string> = {},
  over: Partial<Config> = {},
  playbooks: Playbooks = loadPlaybooks(),
) {
  const dir = fixtureDir(files);
  const cfg: Config = { token: TOKEN, port: 0, bind: '127.0.0.1', knowledgeDir: dir, personaFile: '', playbooksDir: '', rateLimitPerMin: 1000, trustProxy: false, ...over };
  const app = createApp(cfg, PERSONA, loadKnowledge(dir), playbooks);
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  return { base, url: `${base}/mcp/${TOKEN}`, close: app.close };
}

let id = 0;
export async function rpc(url: string, method: string, params: unknown = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
  });
  const text = await res.text();
  let json: any;
  const data = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.startsWith('data:'));
  try { json = JSON.parse(data ? data.slice(5) : text); } catch { json = text; }
  return { status: res.status, json };
}

export const INIT = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } };
export async function callTool(url: string, name: string, args: unknown): Promise<string> {
  const r = await rpc(url, 'tools/call', { name, arguments: args });
  return r.json.result.content[0].text as string;
}
