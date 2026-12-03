import test from 'node:test';
import assert from 'node:assert/strict';
import { topicParts } from '../public/js/topic.js';

test('topic lines bold the fan numbers but not the round number', () => {
  const parts = topicParts('In round 1, 62% of 1,204 fans trusted.');
  assert.deepEqual(parts.filter((p) => p.bold).map((p) => p.text), ['62%', '1,204']);
  assert.equal(parts.map((p) => p.text).join(''), 'In round 1, 62% of 1,204 fans trusted.');
});

import { shortScript } from '../src/domain/headlines.js';
test('short script uses only real fan numbers, fits 15 seconds, and points to the description link', () => {
  const s = { games: 12, testGames: 3, r1: { fans: 30, betrayPct: 40 }, r2: { bustedPct: 25, medianAsk: 35 }, r3: { fans: 30, medianTake: 12 } };
  const t = shortScript(s);
  assert.match(t, /30 of you/); assert.match(t, /40%/); assert.match(t, /25%/);
  assert.match(t, /Link in the description/);
  assert.doesNotMatch(t, /https?:/); assert.doesNotMatch(t, /partner/);
  assert.ok(t.split(/\s+/).length <= 38, 'too long to read in 15 seconds');
});
test('short script is withheld while there are no fan games', () => {
  assert.equal(shortScript({ games: 0, testGames: 3 }), null);
});
