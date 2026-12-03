// Public-repo hygiene: judges open the README first; it must lead with the live demo,
// compare existing products, disclose test data, and carry no private working notes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const LIVE = 'https://greed-game-iota.vercel.app';

test('README exists and the live demo link is in the first 12 lines', () => {
  assert.ok(existsSync('README.md'), 'README.md missing');
  const head = readFileSync('README.md', 'utf8').split('\n').slice(0, 12).join('\n');
  assert.ok(head.includes(LIVE), 'live URL not in README head');
});

test('README compares at least 3 existing products with links', () => {
  const md = readFileSync('README.md', 'utf8');
  const sec = md.split('## Compared with')[1];
  assert.ok(sec, 'no "## Compared with" section');
  const rows = sec.split('\n## ')[0].split('\n').filter((l) => /^\|.*https?:\/\//.test(l));
  assert.ok(rows.length >= 3, `only ${rows.length} compared products`);
});

test('README discloses that current ledger games are test games and states limits', () => {
  const md = readFileSync('README.md', 'utf8');
  assert.match(md, /test games/i);
  assert.match(md, /## Known limits/);
  assert.match(md, /not measured/i);
});

test('tracked text files carry no private working notes (Hangul, vault paths, wiki links)', () => {
  const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n')
    .filter((f) => f && !/\.(png|jpg|lock)$/.test(f) && f !== 'package-lock.json');
  const bad = [];
  for (const f of [...files, 'README.md']) {
    if (!existsSync(f)) continue;
    const s = readFileSync(f, 'utf8');
    if (/[\uAC00-\uD7A3]|\[\[[^\]'"]+\]\]|jarvis|projects\//i.test(s)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});
