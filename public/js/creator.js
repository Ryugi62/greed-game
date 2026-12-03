const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n).toLocaleString('en-US');
let mine = null;
try { const s = JSON.parse(sessionStorage.getItem('gg-final') || 'null'); if (s && s.v && s.v.history && s.v.history[0]) mine = s.v.history[0].choices[s.you] || null; } catch { mine = null; }
if (mine) { $('fan-card').hidden = false; $('h1').textContent = 'You vs all fans'; $('sub').textContent = 'Every finished game adds to this ledger. Creators turn it into their next short.'; }

function bar(trust, betray) {
  const t = document.createElement('i'); t.className = 'seg trust'; t.style.flex = String(trust || 0.0001);
  const b = document.createElement('i'); b.className = 'seg betray'; b.style.flex = String(betray || 0.0001);
  return [t, b];
}
function failed() {
  $('lines').replaceChildren(Object.assign(document.createElement('p'), { className: 'err', textContent: 'Could not reach the ledger. Check your connection, then try again.' }), Object.assign(document.createElement('button'), { className: 'btn ghost', id: 'btn-retry', textContent: 'Try again', onclick: load }));
  $('split').replaceChildren(); $('split-note').textContent = '-';
  $('hist').replaceChildren(); $('ask-note').textContent = '-';
  if (mine) $('you-line').textContent = mine === 'betray' ? 'You betrayed in round 1.' : 'You trusted in round 1.';
  $('total-games').textContent = '-';
}
async function load() {
  try {
    const r = await fetch('/api/ledger', { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const { stats: s, lines, at } = await r.json();
    $('total-games').textContent = fmt(s.games);
    if (mine) $('you-line').textContent = !s.games ? 'You are the first pick in the ledger.' : mine === 'betray' ? `You betrayed in round 1, like ${s.r1.betrayPct}% of fans.` : `You trusted in round 1, like ${100 - s.r1.betrayPct}% of fans.`;
    $('split').replaceChildren(...bar(s.r1.trust, s.r1.betray));
    $('split-note').textContent = s.games ? `Trust ${fmt(s.r1.trust)} · Betray ${fmt(s.r1.betray)}` : 'No fan picks yet. Play one game to start the ledger.';
    const max = Math.max(1, ...s.r2.histogram);
    $('hist').replaceChildren(...s.r2.histogram.map((n, i) => { const b = document.createElement('i'); b.style.height = (100 * n / max) + '%'; b.title = `${i * 10}-${i * 10 + 9}: ${n}`; return b; }));
    $('ask-note').textContent = s.games ? `Median ask ${s.r2.medianAsk}. ${s.r2.bustedPct}% of rooms asked too much and got 0.` : '';
    $('lines').replaceChildren(...lines.map((t) => { const p = document.createElement('p'); p.className = 'topic'; p.textContent = t; return p; }));
    $('updated').textContent = 'Updated ' + new Date(at).toLocaleTimeString();
  } catch { failed(); }
}
load(); setInterval(() => { if (!document.getElementById('btn-retry')) load(); }, 10000);
