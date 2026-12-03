// Ledger aggregation over human choices only.
export const BUCKETS = 10;
export function emptyStats() {
  return {
    games: 0,
    r1: { fans: 0, trust: 0, betray: 0, betrayPct: 0 },
    r2: { fans: 0, busted: 0, bustedPct: 0, medianAsk: null, meanAsk: null, histogram: Array(BUCKETS).fill(0) },
    r3: { fans: 0, meanTake: null, medianTake: null },
  };
}
export function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const mean1 = (xs) => (xs.length ? Math.round((10 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 10 : null);

export function aggregate(records) {
  if (!records.length) return emptyStats();
  const s = emptyStats();
  const asks = [], takes = [];
  let busted = 0;
  for (const r of records) {
    s.games += 1;
    s.r1.trust += r.r1.trust; s.r1.betray += r.r1.betray;
    if (r.r2.busted) busted += 1;
    for (const a of r.r2.asks) { asks.push(a); s.r2.histogram[Math.min(BUCKETS - 1, Math.floor(a / 10))] += 1; }
    for (const t of r.r3.takes) takes.push(t);
  }
  s.r1.fans = s.r1.trust + s.r1.betray;
  s.r1.betrayPct = pct(s.r1.betray, s.r1.fans);
  s.r2.fans = asks.length; s.r2.busted = busted; s.r2.bustedPct = pct(busted, s.games);
  s.r2.medianAsk = median(asks); s.r2.meanAsk = mean1(asks);
  s.r3.fans = takes.length; s.r3.meanTake = mean1(takes); s.r3.medianTake = median(takes);
  return s;
}
