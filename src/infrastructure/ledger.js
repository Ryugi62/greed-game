import { validateRecord } from '../application/game.js';
import { aggregate } from '../domain/stats.js';

// store: { putIfAbsent(path, jsonString) -> 'created'|'exists', list() -> paths, read(path) -> jsonString }
export function makeLedger(store, { maxRecords = 2000 } = {}) {
  return {
    async append(record) {
      const v = validateRecord(record);
      if (!v.ok) return { ok: false, why: v.why };
      const res = await store.putIfAbsent(`games/${record.id}.json`, JSON.stringify(record));
      return { ok: true, duplicate: res === 'exists' };
    },
    async stats() {
      const paths = (await store.list()).sort().slice(-maxRecords);
      const records = [];
      for (let i = 0; i < paths.length; i += 20) {
        const batch = await Promise.all(paths.slice(i, i + 20).map(async (p) => { try { return JSON.parse(await store.read(p)); } catch { return null; } }));
        for (const r of batch) if (r && validateRecord(r).ok) records.push(r);
      }
      return aggregate(records);
    },
  };
}
