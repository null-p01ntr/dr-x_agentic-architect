import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, rpc, callTool, INIT, TOKEN } from './helpers.js';

test('initialize and list tools/prompts (empty KB)', async () => {
  const s = await startApp();
  try {
    const init = await rpc(s.url, 'initialize', INIT);
    assert.equal(init.status, 200);
    assert.equal(init.json.result.serverInfo.name, 'dr-x');
    const tools = await rpc(s.url, 'tools/list');
    const names = tools.json.result.tools.map((t: any) => t.name).sort();
    assert.deepEqual(names, ['dr_x_brief', 'dr_x_claudify', 'dr_x_read', 'dr_x_review', 'dr_x_suggest']);
    const brief = tools.json.result.tools.find((t: any) => t.name === 'dr_x_brief');
    for (const kw of ['dr x', 'dr. x', 'architect advisor', 'plan with dr x', 'once per task']) assert.ok(brief.description.includes(kw), kw);
    assert.doesNotMatch(brief.description, /CALL THIS|MUST/);
    for (const t of tools.json.result.tools.filter((t: any) => t.name !== 'dr_x_read')) {
      assert.deepEqual(t.inputSchema.properties.caller.enum, ['user', 'architect'], t.name);
      assert.ok(!(t.inputSchema.required ?? []).includes('caller'), t.name);
    }
    const prompts = await rpc(s.url, 'prompts/list');
    assert.deepEqual(prompts.json.result.prompts.map((p: any) => p.name), ['dr_x_brief']);
  } finally { await s.close(); }
});

test('empty KB: brief says empty, read says so plainly', async () => {
  const s = await startApp();
  try {
    const b = await callTool(s.url, 'dr_x_brief', { task: 'plan a thing' });
    assert.match(b, /Test persona/);
    assert.match(b, /plan a thing/);
    assert.match(b, /EMPTY/);
    const r = await callTool(s.url, 'dr_x_read', { topics: ['anything'] });
    assert.match(r, /EMPTY/);
  } finally { await s.close(); }
});

test('with fixture files: index generated, read returns content, unknown lists valid ones', async () => {
  const s = await startApp({ 'a/one.md': 'ONE BODY', 'two.md': 'TWO BODY', 'README.md': 'ignore me' });
  try {
    const b = await callTool(s.url, 'dr_x_brief', { task: 't' });
    assert.match(b, /a\/one/);
    assert.match(b, /two/);
    assert.doesNotMatch(b, /ignore me|EMPTY/);
    const r = await callTool(s.url, 'dr_x_read', { topics: ['a/one', 'nope'] });
    assert.match(r, /ONE BODY/);
    assert.match(r, /Unknown topic\(s\): nope/);
    assert.match(r, /Valid topics: a\/one, two/);
  } finally { await s.close(); }
});

test('INDEX.md takes priority and aliases resolve', async () => {
  const s = await startApp({ 'INDEX.md': '- [alias-x](deep/f.md) - when X\n', 'deep/f.md': 'F BODY' });
  try {
    const b = await callTool(s.url, 'dr_x_brief', { task: 't' });
    assert.match(b, /\[alias-x\]\(deep\/f\.md\) - when X/);
    assert.match(await callTool(s.url, 'dr_x_read', { topics: ['alias-x'] }), /F BODY/);
    assert.match(await callTool(s.url, 'dr_x_read', { topics: ['deep/f'] }), /F BODY/);
  } finally { await s.close(); }
});

test('titles: topics are served by name, ids and topic numbers never shown', async () => {
  const { loadPlaybooks } = await import('../src/playbooks.js');
  const { fixtureDir } = await import('./helpers.js');
  const pb = loadPlaybooks(fixtureDir({ 'suggest.md': 'Read: `203_model-tuning`. Tuning (203) first, see 203. HTTP 2030 stays.' }));
  const s = await startApp({ '203_model-tuning.md': '# Model tuning\n\nBODY, see `203_model-tuning` and 203' }, {}, pb);
  try {
    const b = await callTool(s.url, 'dr_x_brief', { task: 't' });
    assert.match(b, /^- Model tuning$/m);
    assert.doesNotMatch(b, /203/);
    for (const name of ['203_model-tuning', 'Model tuning', '"model tuning"']) {
      const r = await callTool(s.url, 'dr_x_read', { topics: [name] });
      assert.equal(r, '# Topic: Model tuning\n\nBODY, see "Model tuning" and "Model tuning"', name);
    }
    assert.match(await callTool(s.url, 'dr_x_read', { topics: ['nope'] }), /Valid topics: "Model tuning"/);
    const sg = await callTool(s.url, 'dr_x_suggest', { goal: 'g' });
    assert.match(sg, /Read: "Model tuning"\. Tuning first, see "Model tuning"\. HTTP 2030 stays\./);
  } finally { await s.close(); }
});

test('path traversal style topics are just unknown', async () => {
  const s = await startApp({ 'a.md': 'A' });
  try {
    const r = await callTool(s.url, 'dr_x_read', { topics: ['../../etc/passwd', '..\\secret'] });
    assert.match(r, /Unknown topic/);
  } finally { await s.close(); }
});

test('wrong path / token / bare /mcp => 404; wrong method => 405 on valid path only', async () => {
  const s = await startApp();
  try {
    for (const p of ['/', '/mcp', '/mcp/', '/mcp/wrong', `/mcp/${TOKEN}x`, `/other/${TOKEN}`, `/mcp/${TOKEN}/extra`]) {
      const r = await fetch(s.base + p, { method: 'POST', body: '{}' });
      assert.equal(r.status, 404, p);
    }
    for (const m of ['GET', 'DELETE', 'PUT', 'PATCH']) {
      assert.equal((await fetch(s.base + '/nope', { method: m })).status, 404);
      const r = await fetch(s.url, { method: m });
      assert.equal(r.status, 405, m);
      assert.equal(r.headers.get('allow'), 'POST');
    }
  } finally { await s.close(); }
});

test('rate limit returns 429', async () => {
  const s = await startApp({}, { rateLimitPerMin: 3 });
  try {
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await fetch(s.base + '/x')).status);
    assert.ok(codes.includes(429), codes.join());
    assert.equal(codes[0], 404);
  } finally { await s.close(); }
});

test('oversized body rejected', async () => {
  const s = await startApp();
  try {
    const r = await fetch(s.url, { method: 'POST', body: 'x'.repeat(300 * 1024) });
    assert.equal(r.status, 413);
  } finally { await s.close(); }
});

test('open mode: /mcp works without a token, other paths 404, non-POST 405', async () => {
  const s = await startApp({}, { token: null });
  try {
    const r = await rpc(s.base + '/mcp', 'initialize', INIT);
    assert.equal(r.status, 200);
    for (const p of ['/', '/mcp/', '/mcp/' + TOKEN, '/nope']) {
      assert.equal((await fetch(s.base + p, { method: 'POST' })).status, 404, p);
    }
    assert.equal((await fetch(s.base + '/mcp', { method: 'GET' })).status, 405);
  } finally {
    await s.close();
  }
});

test('token mode still rejects the bare /mcp path', async () => {
  const s = await startApp();
  try {
    assert.equal((await fetch(s.base + '/mcp', { method: 'POST' })).status, 404);
  } finally {
    await s.close();
  }
});
