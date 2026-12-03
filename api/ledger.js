import { ledger } from './_store.js';
import { topicLines } from '../src/domain/headlines.js';
import { makeRateLimit } from '../src/domain/rate.js';

// 10 game records per minute per client IP, per server instance. A friends room posts 1 record per game.
const writes = makeRateLimit({ limit: 10, windowMs: 60000 });

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store');
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
      if (!writes.allow(ip, Date.now())) return res.status(429).json({ ok: false, why: 'too many writes' });
      if (JSON.stringify(body || {}).length > 4000) return res.status(413).json({ ok: false, why: 'too large' });
      const r = await ledger.append(body);
      return res.status(r.ok ? 200 : 400).json(r);
    }
    if (req.method === 'GET') {
      // Spike guard: the CDN answers repeat reads for 15 s, so 10,000 visitors cost ~1 blob listing per 15 s.
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=60');
      const stats = await ledger.stats();
      return res.status(200).json({ stats, lines: topicLines(stats), at: Date.now() });
    }
    return res.status(405).json({ ok: false });
  } catch (e) {
    return res.status(500).json({ ok: false, why: 'ledger error' });
  }
}
