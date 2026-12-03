import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

test('refuses missing or short token', () => {
  assert.throws(() => loadConfig({}), /DRX_TOKEN/);
  assert.throws(() => loadConfig({ DRX_TOKEN: 'short' }), /DRX_TOKEN/);
  assert.throws(() => loadConfig({ DRX_TOKEN: 'a'.repeat(31) }), /DRX_TOKEN/);
});

test('rejects non URL-safe token', () => {
  assert.throws(() => loadConfig({ DRX_TOKEN: 'a/b'.repeat(20) }), /URL-safe/);
});

test('defaults: loopback bind, port 8787', () => {
  const c = loadConfig({ DRX_TOKEN: 'a'.repeat(32) });
  assert.equal(c.bind, '127.0.0.1');
  assert.equal(c.port, 8787);
});

test('validates port', () => {
  assert.throws(() => loadConfig({ DRX_TOKEN: 'a'.repeat(32), DRX_PORT: 'abc' }), /DRX_PORT/);
});
