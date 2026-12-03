// Spike test: N requests with C in flight against one path of the live deployment.
// Usage: node scripts/load.mjs <base> <path> <requests> <concurrency>
const [base = 'https://greed-game-iota.vercel.app', path = '/api/health', n = '500', c = '50'] = process.argv.slice(2);
const total = Number(n), conc = Number(c), times = [];
let errors = 0, next = 0;
const codes = {};
async function worker() {
  while (next < total) {
    next += 1;
    const t0 = performance.now();
    try {
      const r = await fetch(base + path, { headers: { 'cache-control': 'no-cache' } });
      await r.arrayBuffer();
      codes[r.status] = (codes[r.status] || 0) + 1;
      if (!r.ok) errors += 1;
    } catch { errors += 1; codes.network = (codes.network || 0) + 1; }
    times.push(performance.now() - t0);
  }
}
const t0 = performance.now();
await Promise.all(Array.from({ length: conc }, worker));
const wall = (performance.now() - t0) / 1000;
times.sort((a, b) => a - b);
const q = (p) => Math.round(times[Math.min(times.length - 1, Math.floor(p * times.length))]);
console.log(JSON.stringify({ path, requests: total, concurrency: conc, errors, codes, p50: q(0.5), p95: q(0.95), max: Math.round(times.at(-1)), rps: Math.round(total / wall) }));
