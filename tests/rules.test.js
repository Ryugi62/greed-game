import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTrust, resolveGreed, resolveSneak, POOL_PER_PLAYER, clampAsk } from '../src/domain/rules.js';

const ids = ['a', 'b', 'c', 'd'];

test('R1: all trust pays everyone 100', () => {
  const r = resolveTrust({ a: 'trust', b: 'trust', c: 'trust', d: 'trust' });
  assert.deepEqual(r, { a: 100, b: 100, c: 100, d: 100 });
});
test('R1: one betrayer takes 200, trusters get 0', () => {
  const r = resolveTrust({ a: 'betray', b: 'trust', c: 'trust', d: 'trust' });
  assert.deepEqual(r, { a: 200, b: 0, c: 0, d: 0 });
});
test('R1: two betrayers split 200', () => {
  const r = resolveTrust({ a: 'betray', b: 'betray', c: 'trust', d: 'trust' });
  assert.deepEqual(r, { a: 100, b: 100, c: 0, d: 0 });
});
test('R1: three betrayers split with integer floor', () => {
  const r = resolveTrust({ a: 'betray', b: 'betray', c: 'betray', d: 'trust' });
  assert.deepEqual(r, { a: 66, b: 66, c: 66, d: 0 });
});
test('R1: all betray, each gets less than trusting would pay (n=4)', () => {
  const r = resolveTrust({ a: 'betray', b: 'betray', c: 'betray', d: 'betray' });
  assert.deepEqual(r, { a: 50, b: 50, c: 50, d: 50 });
});
test('R1: unknown choice counts as trust', () => {
  const r = resolveTrust({ a: 'x', b: 'trust' });
  assert.deepEqual(r, { a: 100, b: 100 });
});

test('R2: pool is 50 per player', () => {
  assert.equal(POOL_PER_PLAYER, 50);
});
test('R2: asks within pool are paid in full', () => {
  const { payouts, busted, pool } = resolveGreed({ a: 50, b: 50, c: 50, d: 50 });
  assert.equal(busted, false);
  assert.equal(pool, 200);
  assert.deepEqual(payouts, { a: 50, b: 50, c: 50, d: 50 });
});
test('R2: sum exactly equal to pool is not a bust', () => {
  const { busted } = resolveGreed({ a: 100, b: 100, c: 0, d: 0 });
  assert.equal(busted, false);
});
test('R2: sum over pool by 1 busts everyone to 0', () => {
  const { payouts, busted } = resolveGreed({ a: 100, b: 100, c: 1, d: 0 });
  assert.equal(busted, true);
  assert.deepEqual(payouts, { a: 0, b: 0, c: 0, d: 0 });
});
test('R2: asks are clamped to 0..100 integers', () => {
  assert.equal(clampAsk(-5), 0);
  assert.equal(clampAsk(250), 100);
  assert.equal(clampAsk(33.7), 34);
  assert.equal(clampAsk('abc'), 25);
});
test('R2: clamped inside resolve', () => {
  const { payouts } = resolveGreed({ a: 999, b: 0 });
  assert.equal(payouts.a, 100);
});

test('R3: lowest take gets a 150 bonus', () => {
  const { payouts, winners } = resolveSneak({ a: 10, b: 40, c: 70, d: 99 });
  assert.deepEqual(winners, ['a']);
  assert.deepEqual(payouts, { a: 160, b: 40, c: 70, d: 99 });
});
test('R3: tied lowest split the bonus (floor)', () => {
  const { payouts, winners } = resolveSneak({ a: 5, b: 5, c: 70, d: 99 });
  assert.deepEqual(winners.sort(), ['a', 'b']);
  assert.equal(payouts.a, 80);
  assert.equal(payouts.b, 80);
});
test('R3: takes clamp to 1..100', () => {
  const { payouts } = resolveSneak({ a: 0, b: 500 });
  assert.equal(payouts.a, 1 + 150);
  assert.equal(payouts.b, 100);
});
