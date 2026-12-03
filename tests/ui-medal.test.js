import test from 'node:test';
import assert from 'node:assert/strict';
import { medalKind } from '../public/js/ui.js';
import { resolveTrust, TRUST_REWARD, BETRAY_POT } from '../src/domain/rules.js';

test('medal follows the rank: gold, silver, bronze, then a plain coin', () => {
  assert.deepEqual([1, 2, 3, 4, 8].map(medalKind), ['gold', 'silver', 'bronze', 'coin', 'coin']);
});

test('the round 1 payoff table on screen matches the rule', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const all = Object.fromEntries(ids.map((i) => [i, 'trust']));
  assert.equal(resolveTrust(all).a, 100); assert.equal(TRUST_REWARD, 100);
  assert.equal(resolveTrust({ ...all, a: 'betray' }).a, 200); assert.equal(BETRAY_POT, 200);
  assert.equal(resolveTrust({ ...all, a: 'betray', b: 'betray' }).a, 100);
  assert.equal(resolveTrust({ ...all, a: 'betray' }).b, 0);
});
