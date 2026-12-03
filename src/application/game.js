import { resolveTrust, resolveGreed, resolveSneak, clampAsk, clampTake, DEFAULT_ASK, DEFAULT_TAKE, POOL_PER_PLAYER } from '../domain/rules.js';

export const ROUNDS = ['trust', 'greed', 'sneak'];
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;
export const playerCountOk = (n) => n >= MIN_PLAYERS && n <= MAX_PLAYERS;

export function newGame({ id, players }) {
  const scores = {};
  for (const p of players) scores[p.id] = 0;
  return { id, players, round: 'trust', choices: {}, scores, history: [] };
}
export const isDone = (g) => g.round === 'done';
export const pending = (g) => g.players.map((p) => p.id).filter((id) => !(id in g.choices));

function normalize(round, value) {
  if (round === 'trust') {
    if (value !== 'trust' && value !== 'betray') throw new Error('invalid trust choice');
    return value;
  }
  if (!Number.isFinite(Number(value))) throw new Error('invalid number');
  return round === 'greed' ? clampAsk(value) : clampTake(value);
}

export function submit(g, playerId, value) {
  if (isDone(g)) throw new Error('game finished');
  if (!g.players.some((p) => p.id === playerId)) throw new Error('unknown player');
  if (playerId in g.choices) throw new Error('already submitted');
  return { ...g, choices: { ...g.choices, [playerId]: normalize(g.round, value) } };
}

export function timeoutDefaults(g) {
  const def = g.round === 'trust' ? 'trust' : g.round === 'greed' ? DEFAULT_ASK : DEFAULT_TAKE;
  const choices = { ...g.choices };
  for (const id of pending(g)) choices[id] = def;
  return { ...g, choices };
}

export function resolveRound(g, { force = false } = {}) {
  if (isDone(g)) throw new Error('game finished');
  let cur = g;
  if (pending(cur).length) {
    if (!force) throw new Error('pending players');
    cur = timeoutDefaults(cur);
  }
  const entry = { round: cur.round, choices: cur.choices };
  let payouts;
  if (cur.round === 'trust') payouts = resolveTrust(cur.choices);
  else if (cur.round === 'greed') { const r = resolveGreed(cur.choices); payouts = r.payouts; entry.busted = r.busted; entry.pool = r.pool; }
  else { const r = resolveSneak(cur.choices); payouts = r.payouts; entry.winners = r.winners; }
  entry.payouts = payouts;
  const scores = { ...cur.scores };
  for (const id of Object.keys(payouts)) scores[id] += payouts[id];
  const next = ROUNDS[ROUNDS.indexOf(cur.round) + 1] || 'done';
  return { ...cur, scores, history: [...cur.history, entry], round: next, choices: {} };
}

export function buildRecord(g, ts) {
  if (!isDone(g)) throw new Error('game not finished');
  const humans = g.players.filter((p) => !p.bot).map((p) => p.id);
  const [h1, h2, h3] = g.history;
  const betray = humans.filter((id) => h1.choices[id] === 'betray').length;
  return {
    id: g.id, ts, players: g.players.length, humans: humans.length, bots: g.players.length - humans.length,
    r1: { trust: humans.length - betray, betray },
    r2: { asks: humans.map((id) => h2.choices[id]), busted: h2.busted, pool: h2.pool, players: g.players.length },
    r3: { takes: humans.map((id) => h3.choices[id]) },
  };
}

const isInt = (n) => Number.isInteger(n);
export function validateRecord(r) {
  const bad = (why) => ({ ok: false, why });
  if (!r || typeof r !== 'object') return bad('not an object');
  if (typeof r.id !== 'string' || r.id.length < 6 || r.id.length > 64 || !/^[A-Za-z0-9_-]+$/.test(r.id)) return bad('id');
  if (!isInt(r.ts) || r.ts <= 0) return bad('ts');
  if (!isInt(r.players) || !playerCountOk(r.players)) return bad('players');
  if (!isInt(r.humans) || r.humans < 1 || r.humans > r.players) return bad('humans');
  if (r.bots !== r.players - r.humans) return bad('bots');
  if (r.test !== undefined && r.test !== true) return bad('test');
  const { r1, r2, r3 } = r;
  if (!r1 || !isInt(r1.trust) || !isInt(r1.betray) || r1.trust < 0 || r1.betray < 0 || r1.trust + r1.betray !== r.humans) return bad('r1');
  if (!r2 || !Array.isArray(r2.asks) || r2.asks.length !== r.humans || !r2.asks.every((a) => isInt(a) && a >= 0 && a <= 100)) return bad('r2.asks');
  if (typeof r2.busted !== 'boolean' || r2.players !== r.players || r2.pool !== POOL_PER_PLAYER * r.players) return bad('r2');
  if (!r3 || !Array.isArray(r3.takes) || r3.takes.length !== r.humans || !r3.takes.every((t) => isInt(t) && t >= 1 && t <= 100)) return bad('r3');
  return { ok: true };
}

export function shareLine(g) {
  const h1 = g.history[0];
  const ids = Object.keys(h1.choices);
  const betray = ids.filter((id) => h1.choices[id] === 'betray').length;
  return `In my game, ${Math.round((100 * betray) / ids.length)}% betrayed in round 1. Could you stay honest?`;
}

// A human who disconnects or goes idle becomes a bot, so the ledger only counts fans who actually played.
export function markAway(g, playerId) {
  if (!g.players.some((p) => p.id === playerId)) throw new Error('unknown player');
  return { ...g, players: g.players.map((p) => (p.id === playerId && !p.bot ? { ...p, bot: 'random' } : p)) };
}
