// Stub for local UX walkthroughs only: a static local server has no /api, so this fakes the ledger response (production uses the real /api/ledger).
(() => {
  const real = window.fetch.bind(window);
  window.fetch = (url, opts) => {
    if (String(url).includes('/api/ledger')) {
      if (opts && opts.method === 'POST') return Promise.resolve(new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }));
      const body = { stats: { games: 12, testGames: 3, r1: { fans: 14, trust: 6, betray: 8, betrayPct: 57 }, r2: { fans: 14, busted: 4, bustedPct: 33, medianAsk: 40, meanAsk: 41, histogram: [1,2,3,4,2,1,0,1,0,0] }, r3: { fans: 14, meanTake: 22, medianTake: 18 } }, lines: ['Out of 14 fans, 57% betrayed in round 1.', 'In round 2, 33% of rooms got greedy and ended with 0 (greed busted), and the median ask was 40 of 100.', 'In round 3, 14 fans took a median of 18 coins, hoping to be the lowest.'], at: Date.now() };
      return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } }));
    }
    return real(url, opts);
  };
})();
