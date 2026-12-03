// Bot personas. rng is injected: () => number in [0,1).
export const PERSONAS = ['trusting', 'betraying', 'random'];
const span = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

export function botTrust(persona, rng) {
  if (persona === 'trusting') return 'trust';
  if (persona === 'betraying') return 'betray';
  return rng() < 0.5 ? 'trust' : 'betray';
}
export function botGreed(persona, rng) {
  if (persona === 'trusting') return span(rng, 30, 45);
  if (persona === 'betraying') return span(rng, 55, 90);
  return span(rng, 0, 100);
}
export function botSneak(persona, rng) {
  if (persona === 'trusting') return span(rng, 10, 30);
  if (persona === 'betraying') return span(rng, 40, 70);
  return span(rng, 1, 100);
}
export function assignPersonas(count, rng) {
  if (count <= 0) return [];
  const offset = Math.floor(rng() * PERSONAS.length);
  return Array.from({ length: count }, (_, i) => PERSONAS[(offset + i) % PERSONAS.length]);
}
