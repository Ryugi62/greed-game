import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRateLimit } from '../src/domain/rate.js';

test('allows up to N writes per window per key, then refuses', () => {
  const rl = makeRateLimit({ limit: 3, windowMs: 60000 });
  const t = 1000;
  assert.equal(rl.allow('ip-a', t), true);
  assert.equal(rl.allow('ip-a', t + 1), true);
  assert.equal(rl.allow('ip-a', t + 2), true);
  assert.equal(rl.allow('ip-a', t + 3), false);
  assert.equal(rl.allow('ip-b', t + 3), true, 'other keys are independent');
});

test('window slides: old writes expire', () => {
  const rl = makeRateLimit({ limit: 1, windowMs: 1000 });
  assert.equal(rl.allow('k', 0), true);
  assert.equal(rl.allow('k', 500), false);
  assert.equal(rl.allow('k', 1001), true);
});
