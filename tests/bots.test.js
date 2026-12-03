import test from 'node:test';
import assert from 'node:assert/strict';
import { botTrust, botGreed, botSneak, PERSONAS, assignPersonas } from '../src/domain/bots.js';

const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('personas list', () => { assert.deepEqual([...PERSONAS].sort(), ['betraying', 'random', 'trusting']); });
test('trusting always trusts', () => { for (const r of [0, .3, .99]) assert.equal(botTrust('trusting', () => r), 'trust'); });
test('betraying always betrays', () => { for (const r of [0, .3, .99]) assert.equal(botTrust('betraying', () => r), 'betray'); });
test('random splits at 0.5', () => {
  assert.equal(botTrust('random', () => 0.49), 'trust');
  assert.equal(botTrust('random', () => 0.5), 'betray');
});
test('greed ranges per persona', () => {
  for (const r of [0, 0.5, 0.999]) {
    const t = botGreed('trusting', () => r); assert.ok(t >= 30 && t <= 45, `t ${t}`);
    const b = botGreed('betraying', () => r); assert.ok(b >= 55 && b <= 90, `b ${b}`);
    const x = botGreed('random', () => r); assert.ok(x >= 0 && x <= 100, `x ${x}`);
  }
});
test('sneak ranges per persona', () => {
  for (const r of [0, 0.5, 0.999]) {
    const t = botSneak('trusting', () => r); assert.ok(t >= 10 && t <= 30);
    const b = botSneak('betraying', () => r); assert.ok(b >= 40 && b <= 70);
    const x = botSneak('random', () => r); assert.ok(x >= 1 && x <= 100);
  }
});
test('unknown persona behaves as random', () => {
  assert.equal(botTrust('???', () => 0.1), 'trust');
});
test('assignPersonas gives each bot one persona and cycles all three', () => {
  const p = assignPersonas(3, seq(0, 0.4, 0.8));
  assert.equal(p.length, 3);
  assert.equal(new Set(p).size, 3);
});
test('assignPersonas 0 bots', () => { assert.deepEqual(assignPersonas(0, Math.random), []); });
