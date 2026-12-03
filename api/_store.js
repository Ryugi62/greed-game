import { put, list, get } from '@vercel/blob';
import { makeLedger, FAN_LAUNCH_TS } from '../src/infrastructure/ledger.js';

const blobStore = {
  async putIfAbsent(path, body) {
    try {
      await put(path, body, { access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json' });
      return 'created';
    } catch (e) {
      if (/already exists/i.test(String(e && e.message))) return 'exists';
      throw e;
    }
  },
  async list() {
    const out = [];
    let cursor;
    do {
      const r = await list({ prefix: 'games/', cursor, limit: 1000 });
      for (const b of r.blobs) out.push(b.pathname);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  },
  async read(path) {
    const r = await get(path, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return new Response(r.stream).text();
  },
};
export const ledger = makeLedger(blobStore, { launchTs: FAN_LAUNCH_TS });
