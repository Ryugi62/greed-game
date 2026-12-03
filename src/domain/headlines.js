// "Next short" topic sentences generated from real aggregated numbers only.
export const formatInt = (n) => Number(n).toLocaleString('en-US');

export function topicLines(s) {
  if (!s.games) {
    const t = s.testGames ? ` (${formatInt(s.testGames)} builder test games are left out)` : '';
    return [`No fan games yet${t}. Play one round to start the ledger.`];
  }
  const lines = [];
  lines.push(`Out of ${formatInt(s.r1.fans)} fans, ${s.r1.betrayPct}% betrayed in round 1.`);
  lines.push(`In round 2, ${s.r2.bustedPct}% of rooms got greedy and ended with 0 (greed busted), and the median ask was ${s.r2.medianAsk} of 100.`);
  lines.push(`In round 3, ${formatInt(s.r3.fans)} fans took a median of ${s.r3.medianTake} coins, hoping to be the lowest.`);
  return lines;
}

// A ready-to-read script for the creator's next short (under 38 words, about 15 seconds). Real fan numbers only; nothing while the ledger is empty.
export function shortScript(s) {
  if (!s.games) return null;
  return [
    `${formatInt(s.r1.fans)} of you played my greed game.`,
    `Round 1: ${s.r1.betrayPct}% of you chose betray.`,
    `Round 2: ${s.r2.bustedPct}% of rooms got greedy and lost everything.`,
    `Would you trust or betray? Link in the description.`,
  ].join('\n');
}
