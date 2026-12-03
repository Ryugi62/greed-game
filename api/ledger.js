import { ledger } from './_store.js';
import { topicLines } from '../src/domain/headlines.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (JSON.stringify(body || {}).length > 4000) return res.status(413).json({ ok: false, why: 'too large' });
      const r = await ledger.append(body);
      return res.status(r.ok ? 200 : 400).json(r);
    }
    if (req.method === 'GET') {
      const stats = await ledger.stats();
      return res.status(200).json({ stats, lines: topicLines(stats), at: Date.now() });
    }
    return res.status(405).json({ ok: false });
  } catch (e) {
    return res.status(500).json({ ok: false, why: 'ledger error' });
  }
}
