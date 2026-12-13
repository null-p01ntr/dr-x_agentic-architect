import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createFetchApp } from '../src/fetch-app.js';
import { knowledgeFromFiles, loadKnowledge } from '../src/knowledge.js';
import { loadPlaybooks, playbooksFromFiles } from '../src/playbooks.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

async function bundled(): Promise<{ persona: string; knowledge: Record<string, string>; playbooks: Record<string, string> }> {
  const { collectContent } = await import(pathToFileURL(join(ROOT, 'scripts/content.mjs')).href);
  return collectContent(ROOT);
}

function post(app: ReturnType<typeof createFetchApp>, path: string, body: unknown, headers: Record<string, string> = {}) {
  return app.fetch(
    new Request('https://example.test' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
      body: JSON.stringify(body),
    }),
  );
}

async function json(res: Response): Promise<any> {
  const text = await res.text();
  const data = text.split(/\r?\n/).find((l) => l.startsWith('data:'));
  return JSON.parse(data ? data.slice(5) : text);
}

async function makeApp(over: { rateLimitPerMin?: number } = {}) {
  const c = await bundled();
  return createFetchApp({
    persona: c.persona,
    knowledge: knowledgeFromFiles(c.knowledge),
    playbooks: playbooksFromFiles(c.playbooks),
    ...over,
  });
}

test('in-memory loaders match the disk loaders', async () => {
  const c = await bundled();
  const disk = loadKnowledge(ROOT + 'knowledge');
  const mem = knowledgeFromFiles(c.knowledge);
  assert.ok(disk.topics.length > 0);
  assert.deepEqual(mem.topics.map((t) => [t.id, t.title, t.content]), disk.topics.map((t) => [t.id, t.title, t.content]));
  assert.equal(mem.renderIndex(), disk.renderIndex());
  const pdisk = loadPlaybooks(ROOT + 'playbooks');
  const pmem = playbooksFromFiles(c.playbooks);
  assert.equal(pmem.allText(), pdisk.allText());
  assert.ok(pmem.suggest && pmem.review && pmem.claudify);
  assert.equal(c.persona, readFileSync(ROOT + 'persona/persona.md', 'utf8'));
});

test('bundle script writes a module with persona, knowledge and playbooks', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'drx-bundle-')), 'content.generated.ts');
  execFileSync(process.execPath, [join(ROOT, 'scripts/bundle-content.mjs'), out], { stdio: 'pipe' });
  const text = readFileSync(out, 'utf8');
  for (const name of ['persona', 'knowledge', 'playbooks']) assert.match(text, new RegExp(`export const ${name}\\b`));
});

test('worker app: /mcp works without a token, lists the 5 tools, serves the same text as the Node path', async () => {
  const app = await makeApp();
  try {
    const init = await post(app, '/mcp', {
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } },
    });
    assert.equal(init.status, 200);
    const list = await json(await post(app, '/mcp', { jsonrpc: '2.0', id: 2, method: 'tools/list' }));
    assert.deepEqual(list.result.tools.map((t: any) => t.name).sort(), ['dr_x_brief', 'dr_x_claudify', 'dr_x_read', 'dr_x_review', 'dr_x_suggest']);
    const call = await json(await post(app, '/mcp', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'dr_x_brief', arguments: {} } }));
    assert.ok(call.result.content[0].text.length > 100);
  } finally {
    await app.close();
  }
});

test('worker app: only POST /mcp; everything else 404/405', async () => {
  const app = await makeApp();
  try {
    for (const p of ['/', '/mcp/', '/mcp/anything', '/nope']) assert.equal((await post(app, p, {})).status, 404, p);
    assert.equal((await app.fetch(new Request('https://example.test/mcp'))).status, 405);
    assert.equal((await app.fetch(new Request('https://example.test/nope'))).status, 404);
  } finally {
    await app.close();
  }
});

test('worker app: oversized body 413, rate limit 429 per client', async () => {
  const app = await makeApp({ rateLimitPerMin: 3 });
  try {
    const big = await app.fetch(new Request('https://example.test/mcp', { method: 'POST', body: 'x'.repeat(300 * 1024) }));
    assert.equal(big.status, 413);
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await post(app, '/nope', {}, { 'cf-connecting-ip': '1.2.3.4' })).status);
    assert.ok(codes.includes(429), codes.join());
    assert.notEqual((await post(app, '/nope', {}, { 'cf-connecting-ip': '5.6.7.8' })).status, 429);
  } finally {
    await app.close();
  }
});
