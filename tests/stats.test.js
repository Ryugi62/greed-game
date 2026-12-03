import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate, median, emptyStats } from '../src/domain/stats.js';
import { topicLines, formatInt } from '../src/domain/headlines.js';

const rec = (o = {}) => ({
  id: 'g' + Math.random(), ts: 1, players: 4, humans: 1, bots: 3,
  r1: { trust: 1, betray: 0 }, r2: { asks: [40], busted: false, pool: 200, players: 4 }, r3: { takes: [20] }, ...o
});

test('median', () => {
  assert.equal(median([]), null);
  assert.equal(median([5]), 5);
  assert.equal(median([1, 9, 3]), 3);
  assert.equal(median([1, 2, 3, 4]), 2.5);
});
test('empty stats', () => {
  const s = aggregate([]);
  assert.deepEqual(s, emptyStats());
  assert.equal(s.games, 0);
});
test('aggregate counts games and human r1 choices', () => {
  const s = aggregate([rec({ r1: { trust: 1, betray: 0 } }), rec({ r1: { trust: 0, betray: 1 } }), rec({ r1: { trust: 0, betray: 2 }, humans: 2 })]);
  assert.equal(s.games, 3);
  assert.equal(s.r1.fans, 4);
  assert.equal(s.r1.betray, 3);
  assert.equal(s.r1.betrayPct, 75);
});
test('aggregate r2 bust rate and ask stats', () => {
  const s = aggregate([rec({ r2: { asks: [90], busted: true, pool: 200, players: 4 } }), rec({ r2: { asks: [10, 20], busted: false, pool: 200, players: 4 }, humans: 2 })]);
  assert.equal(s.r2.bustedPct, 50);
  assert.equal(s.r2.medianAsk, 20);
  assert.equal(s.r2.fans, 3);
});
test('aggregate r3 take stats and lowest', () => {
  const s = aggregate([rec({ r3: { takes: [10, 30] }, humans: 2 }), rec({ r3: { takes: [50] } })]);
  assert.equal(s.r3.meanTake, 30);
  assert.equal(s.r3.medianTake, 30);
});
test('histogram buckets of 10 for asks', () => {
  const s = aggregate([rec({ r2: { asks: [0, 5, 99, 100], busted: false, pool: 200, players: 4 }, humans: 4 })]);
  assert.equal(s.r2.histogram.length, 10);
  assert.equal(s.r2.histogram[0], 2);
  assert.equal(s.r2.histogram[9], 2);
});
test('formatInt thousands separator', () => { assert.equal(formatInt(1240), '1,240'); assert.equal(formatInt(7), '7'); });
test('topic lines empty ledger is honest', () => {
  const l = topicLines(aggregate([]));
  assert.equal(l.length, 1);
  assert.match(l[0], /No fan games yet/);
  assert.doesNotMatch(l[0], /\d%/);
});
test('topic line round 1 uses real counts', () => {
  const games = Array.from({ length: 5 }, (_, i) => rec({ r1: i < 3 ? { trust: 0, betray: 1 } : { trust: 1, betray: 0 } }));
  const l = topicLines(aggregate(games));
  assert.equal(l[0], 'Out of 5 fans, 60% betrayed in round 1.');
});
test('topic line thousands', () => {
  const s = emptyStats(); s.games = 2; s.r1 = { fans: 1240, trust: 471, betray: 769, betrayPct: 62 };
  s.r2 = { fans: 10, busted: 1, bustedPct: 10, medianAsk: 40, meanAsk: 40, histogram: Array(10).fill(0) };
  s.r3 = { fans: 10, meanTake: 5, medianTake: 5 };
  assert.equal(topicLines(s)[0], 'Out of 1,240 fans, 62% betrayed in round 1.');
});
test('topic lines include greed and sneak lines when data exists', () => {
  const l = topicLines(aggregate([rec()]));
  assert.equal(l.length, 3);
  assert.match(l[1], /greed/i);
  assert.match(l[2], /round 3/i);
});

import { topicLines as _tl } from '../src/domain/headlines.js';
test('topic lines say how many builder test games were left out when no fan games exist', () => {
  const lines = _tl({ games: 0, testGames: 3 });
  assert.match(lines[0], /No fan games yet/);
  assert.match(lines[0], /3 builder test games/);
});
