import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { loadKnowledge } from '../src/knowledge.js';
import { loadPlaybooks, personaRules, REVIEW_AREAS, suggest, review, claudify } from '../src/playbooks.js';
import { brief, read } from '../src/mcp.js';
import { startApp, callTool, fixtureDir, PERSONA } from './helpers.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const real = () => loadPlaybooks(ROOT + 'playbooks');

function fixturePlaybooks() {
  const dir = fixtureDir({
    'suggest.md': 'SUGGEST PROTOCOL',
    'review.md': 'REVIEW PROTOCOL',
    'review/dev-setup.md': 'CHECK DEV',
    'review/safety.md': 'CHECK SAFETY',
    'claudify.md': 'CLAUDIFY PROTOCOL',
    'architect.md': 'ARCHITECT RULES',
    'templates/INDEX.md': '- [adr](adr.md) - decision record\n',
    'templates/adr.md': 'ADR BODY',
  });
  return loadPlaybooks(dir);
}

test('personaRules drops the response template', () => {
  assert.equal(personaRules(PERSONA), '# Test persona');
  assert.equal(personaRules('no template here'), 'no template here');
});

test('suggest: persona rules, goal and protocol; no planning template', async () => {
  const s = await startApp({}, {}, fixturePlaybooks());
  try {
    const out = await callTool(s.url, 'dr_x_suggest', { goal: 'a support bot' });
    assert.match(out, /Test persona/);
    assert.match(out, /a support bot/);
    assert.match(out, /SUGGEST PROTOCOL/);
    assert.doesNotMatch(out, /Decisions that apply/);
  } finally { await s.close(); }
});

test('review: all areas by default, filtered when asked, missing area noted', async () => {
  const s = await startApp({}, {}, fixturePlaybooks());
  try {
    const all = await callTool(s.url, 'dr_x_review', {});
    assert.match(all, /REVIEW PROTOCOL/);
    assert.match(all, /CHECK DEV/);
    assert.match(all, /CHECK SAFETY/);
    assert.match(all, /"design" playbook is not installed|review\/design/);
    const some = await callTool(s.url, 'dr_x_review', { areas: ['dev-setup'], focus: 'check my repo' });
    assert.match(some, /CHECK DEV/);
    assert.doesNotMatch(some, /CHECK SAFETY/);
    assert.match(some, /Not included \(say so in the report\): design, safety, operations/);
    assert.match(some, /check my repo/);
  } finally { await s.close(); }
});

test('claudify: steps with template index, then templates by id, unknown listed', async () => {
  const s = await startApp({}, {}, fixturePlaybooks());
  try {
    const steps = await callTool(s.url, 'dr_x_claudify', { mode: 'existing', findings: 'DEV-1 fails' });
    assert.match(steps, /CLAUDIFY PROTOCOL/);
    assert.match(steps, /## Mode\nexisting/);
    assert.match(steps, /DEV-1 fails/);
    assert.match(steps, /\[adr\]\(adr\.md\) - decision record/);
    const tpl = await callTool(s.url, 'dr_x_claudify', { mode: 'new', templates: ['adr', 'nope'] });
    assert.match(tpl, /ADR BODY/);
    assert.doesNotMatch(tpl, /CLAUDIFY PROTOCOL/);
    assert.match(tpl, /Unknown template\(s\): nope/);
    assert.match(tpl, /Valid templates: adr/);
  } finally { await s.close(); }
});

test('no playbooks installed: tools say so instead of improvising', async () => {
  const s = await startApp();
  try {
    for (const [name, args] of [['dr_x_suggest', { goal: 'x' }], ['dr_x_review', {}], ['dr_x_claudify', { mode: 'new' }]] as const) {
      assert.match(await callTool(s.url, name, args), /not installed on this server/, name);
    }
    assert.match(await callTool(s.url, 'dr_x_claudify', { mode: 'new', templates: ['adr'] }), /not installed/);
  } finally { await s.close(); }
});

test('invalid inputs are rejected', async () => {
  const s = await startApp({}, {}, fixturePlaybooks());
  try {
    const { rpc } = await import('./helpers.js');
    const bad = await rpc(s.url, 'tools/call', { name: 'dr_x_claudify', arguments: { mode: 'sideways' } });
    assert.ok(bad.json.error || bad.json.result?.isError);
    const bad2 = await rpc(s.url, 'tools/call', { name: 'dr_x_review', arguments: { areas: ['nope'] } });
    assert.ok(bad2.json.error || bad2.json.result?.isError);
  } finally { await s.close(); }
});

test('caller: architect rules only when the caller is an architect', async () => {
  const s = await startApp({ 'a.md': 'A' }, {}, fixturePlaybooks());
  try {
    for (const [name, args] of [
      ['dr_x_brief', { task: 't' }],
      ['dr_x_suggest', { goal: 'g' }],
      ['dr_x_review', {}],
      ['dr_x_claudify', { mode: 'existing' }],
    ] as const) {
      assert.doesNotMatch(await callTool(s.url, name, args), /ARCHITECT RULES/, `${name} default`);
      assert.doesNotMatch(await callTool(s.url, name, { ...args, caller: 'user' }), /ARCHITECT RULES/, `${name} user`);
      assert.match(await callTool(s.url, name, { ...args, caller: 'architect' }), /ARCHITECT RULES/, `${name} architect`);
    }
    const tpl = await callTool(s.url, 'dr_x_claudify', { mode: 'new', templates: ['adr'], caller: 'architect' });
    assert.doesNotMatch(tpl, /ARCHITECT RULES/);
  } finally { await s.close(); }
});

test('caller: architect without architect.md says it is not installed', async () => {
  const s = await startApp();
  try {
    assert.match(await callTool(s.url, 'dr_x_brief', { task: 't', caller: 'architect' }), /"architect" playbook is not installed/);
  } finally { await s.close(); }
});

// --- Checks against the real repo content ---

const ID = /\b\d{3}_[a-z0-9]+(?:-[a-z0-9]+)*\b/g;

test('real playbooks: every knowledge topic is referenced by at least one playbook', () => {
  const k = loadKnowledge(ROOT + 'knowledge');
  assert.ok(k.topics.length >= 14, 'knowledge topics loaded');
  const text = real().allText();
  const missing = k.topics.map((t) => t.id).filter((id) => !text.includes(id));
  assert.deepEqual(missing, [], `topics not covered by any playbook: ${missing.join(', ')}`);
});

test('real playbooks: every referenced topic id exists (no typos)', () => {
  const ids = new Set(loadKnowledge(ROOT + 'knowledge').topics.map((t) => t.id));
  const used = new Set(real().allText().match(ID) ?? []);
  const unknown = [...used].filter((id) => !ids.has(id));
  assert.deepEqual(unknown, [], `unknown topic ids: ${unknown.join(', ')}`);
});

test('real playbooks: all four review areas and all templates are installed', () => {
  const pb = real();
  assert.ok(pb.suggest && pb.review && pb.claudify && pb.architect);
  for (const a of REVIEW_AREAS) assert.ok(pb.reviewAreas[a], a);
  assert.deepEqual(pb.templates.topics.map((t) => t.id).sort(), ['adr', 'agent', 'claude-md', 'command', 'hook', 'settings-json']);
});

test('real playbooks: check ids are unique, and every template named in claudify.md exists', () => {
  const pb = real();
  const rows = Object.values(pb.reviewAreas).join('\n').match(/^\| (?:DEV|DES|SAF|OPS)-\d+ /gm) ?? [];
  assert.ok(rows.length >= 40, `expected >= 40 checks, got ${rows.length}`);
  assert.equal(new Set(rows).size, rows.length, 'duplicate check ids');
  const named = [...(pb.claudify ?? '').matchAll(/\| `([a-z-]+)`(?:, `([a-z-]+)`)? \|$/gm)].flatMap((m) => [m[1], m[2]]).filter(Boolean) as string[];
  assert.ok(named.length >= 5);
  for (const n of named) assert.ok(pb.templates.find(n), `template ${n} missing`);
});

test('real playbooks: token size stays bounded', () => {
  const pb = real();
  const approx = (s: string) => Math.ceil(s.length / 4);
  assert.ok(approx(pb.suggest!) < 3000, 'suggest');
  assert.ok(approx(pb.claudify!) < 2500, 'claudify');
  const reviewAll = approx(pb.review! + Object.values(pb.reviewAreas).join(''));
  assert.ok(reviewAll < 7000, `review ${reviewAll}`);
});

test('real persona: rules, not an identity to adopt', () => {
  const p = readFileSync(ROOT + 'persona/persona.md', 'utf8');
  assert.doesNotMatch(p, /^You are\b/m);
  assert.doesNotMatch(p, /cite the topic id|with topic ids/i);
  assert.match(p, /^# Response template/m);
});

test('real knowledge: no authoring comments left in topics', () => {
  for (const t of loadKnowledge(ROOT + 'knowledge').topics) assert.doesNotMatch(t.content, /<!--/, t.id);
});

test('real architect rules: bounded size', () => {
  assert.ok(Math.ceil(real().architect!.length / 4) < 900, 'architect');
});

test('real knowledge: every topic has a # title, and protocols ask for titles, not ids', () => {
  for (const t of loadKnowledge(ROOT + 'knowledge').topics) assert.notEqual(t.title, t.id, `${t.id} has no # heading`);
  assert.doesNotMatch(real().allText(), /cite the (?:dr\. x )?topic id|topic id on every|\(topic id\)/i);
});

test('real content: served text never shows topic ids or topic numbers', () => {
  const k = loadKnowledge(ROOT + 'knowledge');
  const pb = real();
  const persona = readFileSync(ROOT + 'persona/persona.md', 'utf8');
  const served: Record<string, string> = {
    brief: brief(persona, k, 't', pb, 'architect'),
    suggest: k.humanize(suggest(persona, pb, 'g', 'architect')),
    review: k.humanize(review(persona, pb, undefined, 'f', 'architect')),
    claudify: k.humanize(claudify(persona, pb, 'existing', 'x', undefined, 'architect')),
    read: read(k, k.topics.map((t) => t.id)),
  };
  const nums = [...new Set(k.topics.map((t) => t.id.slice(0, 3)))].join('|');
  const code = new RegExp(`\\b\\d{3}_[a-z]|(?<![\\w.$%/-])(?:${nums})(?![\\w%/])`);
  for (const [name, text] of Object.entries(served)) {
    const m = code.exec(text);
    assert.equal(m, null, `${name} shows "${m?.[0]}" near: ${m ? text.slice(Math.max(0, m.index - 60), m.index + 20) : ''}`);
  }
});
