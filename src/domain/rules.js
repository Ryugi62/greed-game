// Pure round rules. No framework, no I/O, no randomness.
export const TRUST_REWARD = 100;
export const BETRAY_POT = 200;
export const POOL_PER_PLAYER = 50;
export const ASK_MAX = 100;
export const SNEAK_MAX = 100;
export const SNEAK_BONUS = 150;
export const DEFAULT_ASK = 25;
export const DEFAULT_TAKE = 50;

export function clampAsk(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_ASK;
  return Math.min(ASK_MAX, Math.max(0, Math.round(n)));
}
export function clampTake(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_TAKE;
  return Math.min(SNEAK_MAX, Math.max(1, Math.round(n)));
}

// choices: { playerId: 'trust' | 'betray' }  (anything else counts as trust)
export function resolveTrust(choices) {
  const ids = Object.keys(choices);
  const betrayers = ids.filter((id) => choices[id] === 'betray');
  const out = {};
  if (betrayers.length === 0) {
    for (const id of ids) out[id] = TRUST_REWARD;
    return out;
  }
  const share = Math.floor(BETRAY_POT / betrayers.length);
  for (const id of ids) out[id] = choices[id] === 'betray' ? share : 0;
  return out;
}

// asks: { playerId: number }
export function resolveGreed(asks) {
  const ids = Object.keys(asks);
  const clamped = {};
  let sum = 0;
  for (const id of ids) { clamped[id] = clampAsk(asks[id]); sum += clamped[id]; }
  const pool = POOL_PER_PLAYER * ids.length;
  const busted = sum > pool;
  const payouts = {};
  for (const id of ids) payouts[id] = busted ? 0 : clamped[id];
  return { payouts, busted, pool, sum };
}

// takes: { playerId: number }
export function resolveSneak(takes) {
  const ids = Object.keys(takes);
  const clamped = {};
  for (const id of ids) clamped[id] = clampTake(takes[id]);
  const min = Math.min(...ids.map((id) => clamped[id]));
  const winners = ids.filter((id) => clamped[id] === min);
  const bonus = Math.floor(SNEAK_BONUS / winners.length);
  const payouts = {};
  for (const id of ids) payouts[id] = clamped[id] + (winners.includes(id) ? bonus : 0);
  return { payouts, winners, bonus };
}
