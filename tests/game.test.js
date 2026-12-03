import test from 'node:test';
import assert from 'node:assert/strict';
import { markAway, newGame, submit, pending, resolveRound, timeoutDefaults, isDone, buildRecord, validateRecord, shareLine, playerCountOk } from '../src/application/game.js';

const mk = () => newGame({ id: 'game-0001', players: [
  { id: 'h1', name: 'You', bot: null },
  { id: 'b1', name: 'Bot A', bot: 'trusting' },
  { id: 'b2', name: 'Bot B', bot: 'betraying' },
  { id: 'b3', name: 'Bot C', bot: 'random' },
]});

test('player count 4..8', () => {
  assert.equal(playerCountOk(3), false); assert.equal(playerCountOk(4), true);
  assert.equal(playerCountOk(8), true); assert.equal(playerCountOk(9), false);
});
test('newGame starts at round trust with zero scores', () => {
  const g = mk();
  assert.equal(g.round, 'trust');
  assert.equal(g.scores.h1, 0);
  assert.deepEqual(pending(g).sort(), ['b1', 'b2', 'b3', 'h1']);
});
test('submit removes player from pending and rejects double', () => {
  let g = mk();
  g = submit(g, 'h1', 'trust');
  assert.equal(pending(g).includes('h1'), false);
  assert.throws(() => submit(g, 'h1', 'betray'), /already/);
  assert.throws(() => submit(g, 'zzz', 'betray'), /unknown/);
});
test('resolveRound requires everyone or force', () => {
  let g = mk();
  assert.throws(() => resolveRound(g), /pending/);
  g = resolveRound(g, { force: true });
  assert.equal(g.round, 'greed');
});
test('timeoutDefaults fills missing with defaults', () => {
  let g = mk();
  g = timeoutDefaults(g);
  assert.equal(pending(g).length, 0);
  assert.equal(g.choices.h1, 'trust');
});
test('full game flow updates scores and reaches done', () => {
  let g = mk();
  for (const [h, b1, b2, b3] of [['trust', 'trust', 'betray', 'trust'], [25, 30, 80, 40], [50, 10, 60, 30]]) {
    g = submit(g, 'h1', h); g = submit(g, 'b1', b1); g = submit(g, 'b2', b2); g = submit(g, 'b3', b3);
    g = resolveRound(g);
  }
  assert.equal(isDone(g), true);
  assert.equal(g.round, 'done');
  assert.equal(g.history.length, 3);
  assert.equal(g.history[0].payouts.b2, 200);
  assert.equal(g.scores.b2 >= 200, true);
  // r2: sum 25+30+80+40 = 175 <= 200 => paid
  assert.equal(g.history[1].busted, false);
});
test('history stores choices for the record', () => {
  let g = mk();
  g = submit(g, 'h1', 'betray'); g = submit(g, 'b1', 'trust'); g = submit(g, 'b2', 'trust'); g = submit(g, 'b3', 'trust');
  g = resolveRound(g);
  assert.equal(g.history[0].choices.h1, 'betray');
});
test('buildRecord counts humans only and validates', () => {
  let g = mk();
  const plan = [['betray', 'trust', 'trust', 'trust'], [90, 80, 80, 80], [5, 10, 20, 30]];
  for (const [h, b1, b2, b3] of plan) {
    g = submit(g, 'h1', h); g = submit(g, 'b1', b1); g = submit(g, 'b2', b2); g = submit(g, 'b3', b3);
    g = resolveRound(g);
  }
  const r = buildRecord(g, 1700000000000);
  assert.equal(r.humans, 1); assert.equal(r.bots, 3); assert.equal(r.players, 4);
  assert.deepEqual(r.r1, { trust: 0, betray: 1 });
  assert.deepEqual(r.r2.asks, [90]);
  assert.equal(r.r2.busted, true);
  assert.deepEqual(r.r3.takes, [5]);
  assert.equal(validateRecord(r).ok, true);
  assert.equal(JSON.stringify(r).includes('Bot A'), false);
  assert.equal(JSON.stringify(r).includes('You'), false);
});
test('buildRecord refuses unfinished game', () => {
  assert.throws(() => buildRecord(mk(), 1), /not finished/);
});
test('validateRecord rejects bad shapes and caps', () => {
  const base = { id: 'abc12345', ts: 1700000000000, players: 4, humans: 1, bots: 3, r1: { trust: 1, betray: 0 }, r2: { asks: [10], busted: false, pool: 200, players: 4 }, r3: { takes: [10] } };
  assert.equal(validateRecord(base).ok, true);
  assert.equal(validateRecord({ ...base, id: '' }).ok, false);
  assert.equal(validateRecord({ ...base, players: 20 }).ok, false);
  assert.equal(validateRecord({ ...base, humans: 0 }).ok, false);
  assert.equal(validateRecord({ ...base, r1: { trust: 5, betray: 5 } }).ok, false);
  assert.equal(validateRecord({ ...base, r2: { ...base.r2, asks: [500] } }).ok, false);
  assert.equal(validateRecord({ ...base, r3: { takes: [0] } }).ok, false);
  assert.equal(validateRecord(null).ok, false);
});
test('shareLine uses this game betray percent over all players', () => {
  let g = mk();
  g = submit(g, 'h1', 'trust'); g = submit(g, 'b1', 'betray'); g = submit(g, 'b2', 'betray'); g = submit(g, 'b3', 'trust');
  g = resolveRound(g);
  assert.equal(shareLine(g), 'In my game, 50% betrayed in round 1. Could you stay honest?');
});

test('markAway turns a human into a bot, excluded from the record', () => {
  let g = mk();
  g = markAway(g, 'h1');
  assert.equal(g.players.find((p) => p.id === 'h1').bot, 'random');
  assert.equal(g.players.filter((p) => !p.bot).length, 0);
  assert.throws(() => markAway(g, 'zzz'), /unknown/);
});
