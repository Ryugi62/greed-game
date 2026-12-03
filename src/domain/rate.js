// Sliding-window write limit per key (e.g. client IP). Pure: the caller passes the clock.
export function makeRateLimit({ limit = 10, windowMs = 60000 } = {}) {
  const hits = new Map();
  return {
    allow(key, now) {
      const xs = (hits.get(key) || []).filter((t) => now - t < windowMs);
      if (xs.length >= limit) { hits.set(key, xs); return false; }
      xs.push(now); hits.set(key, xs);
      if (hits.size > 5000) for (const k of hits.keys()) { if (k !== key) { hits.delete(k); break; } }
      return true;
    },
  };
}
