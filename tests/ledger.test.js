import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLedger } from '../src/infrastructure/ledger.js';

const fakeStore = () => {
  const m = new Map();
  return {
    async putIfAbsent(path, body) { if (m.has(path)) return 'exists'; m.set(path, body); return 'created'; },
    async list() { return [...m.keys()]; },
    async read(path) { return m.get(path); },
  };
};
const rec = (id, betray = 0) => ({ id, ts: 1700000000000, players: 4, humans: 1, bots: 3, r1: { trust: 1 - betray, betray }, r2: { asks: [40], busted: false, pool: 200, players: 4 }, r3: { takes: [20] } });

test('append stores a valid record once', async () => {
  const l = makeLedger(fakeStore());
  assert.deepEqual(await l.append(rec('game-0001')), { ok: true, duplicate: false });
  assert.deepEqual(await l.append(rec('game-0001')), { ok: true, duplicate: true });
  const s = await l.stats();
  assert.equal(s.games, 1);
});
test('append rejects invalid record without writing', async () => {
  const l = makeLedger(fakeStore());
  const r = await l.append({ id: 'x' });
  assert.equal(r.ok, false);
  assert.equal((await l.stats()).games, 0);
});
test('stats +1 per new game and counts betray', async () => {
  const l = makeLedger(fakeStore());
  await l.append(rec('game-0001', 1));
  await l.append(rec('game-0002', 0));
  const s = await l.stats();
  assert.equal(s.games, 2);
  assert.equal(s.r1.betrayPct, 50);
});
test('stats caps to the newest N records', async () => {
  const l = makeLedger(fakeStore(), { maxRecords: 2 });
  for (const id of ['game-0001', 'game-0002', 'game-0003']) await l.append(rec(id));
  assert.equal((await l.stats()).games, 2);
});

test('builder test games are kept apart from fan games', async () => {
  const l = makeLedger(fakeStore());
  await l.append({ ...rec('game-test-1', 1), test: true });
  await l.append(rec('game-fan-1', 0));
  const s = await l.stats();
  assert.equal(s.games, 1, 'only fan games are counted');
  assert.equal(s.testGames, 1);
  assert.equal(s.r1.betrayPct, 0);
});

test('records stored before fan launch count as test games', async () => {
  const l = makeLedger(fakeStore(), { launchTs: 1800000000000 });
  await l.append(rec('game-old-1', 1));
  const s = await l.stats();
  assert.equal(s.games, 0);
  assert.equal(s.testGames, 1);
});
