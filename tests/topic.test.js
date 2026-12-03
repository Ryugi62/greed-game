import test from 'node:test';
import assert from 'node:assert/strict';
import { topicParts } from '../public/js/topic.js';

test('topic lines bold the fan numbers but not the round number', () => {
  const parts = topicParts('In round 1, 62% of 1,204 fans trusted.');
  assert.deepEqual(parts.filter((p) => p.bold).map((p) => p.text), ['62%', '1,204']);
  assert.equal(parts.map((p) => p.text).join(''), 'In round 1, 62% of 1,204 fans trusted.');
});
