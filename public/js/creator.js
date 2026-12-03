import { topicParts } from './topic.js';
import { shortScript } from '../core/domain/headlines.js';
const FAN_LINK = location.origin + '/?ref=goddot';
let script = null, held = 0;
function setText(el, s) { if (el.textContent !== s) el.textContent = s; }
function selectText(el) { const r = document.createRange(); r.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
async function copy(btn, text, el, label) {
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; $('copy-note').textContent = label + ' copied.'; setTimeout(() => { btn.textContent = btn.dataset.label; $('copy-note').textContent = ''; }, 2000); }
  catch { held = Date.now(); el.scrollIntoView({ block: 'nearest' }); selectText(el); $('copy-note').textContent = 'We selected the text for you. ' + (matchMedia('(hover: hover)').matches ? 'Press Cmd+C or Ctrl+C to copy it.' : 'Press and hold it, then tap Copy.'); setTimeout(() => { $('copy-note').textContent = ''; }, 6000); }
}
const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n).toLocaleString('en-US');
let mine = null;
try { const s = new URLSearchParams(location.search).get('you') === '1' ? JSON.parse(sessionStorage.getItem('gg-final') || 'null') : null; if (s && s.v && s.v.history && s.v.history[0]) mine = s.v.history[0].choices[s.you] || null; } catch { mine = null; }
if (mine) { document.querySelector('nav a[aria-current]')?.removeAttribute('aria-current'); $('script-card').hidden = true; $('topic-card').hidden = true; $('btn-cta').hidden = true; $('btn-play').hidden = false; $('fan-card').hidden = false; $('h1').textContent = 'You vs all fans'; $('sub').textContent = 'See how your round 1 pick compares with every fan who played.'; }

function bar(trust, betray, you) {
  const all = trust + betray || 1, tp = Math.round((100 * trust) / all);
  const seg = (cls, n, label) => { const i = document.createElement('i'); i.className = 'seg ' + cls; i.style.flex = String(n || 0.0001); i.textContent = n ? label : ''; return i; };
  return [seg('trust', trust, (you === 'trust' ? 'You · ' : '') + `Trust ${tp}%`), seg('betray', betray, (you === 'betray' ? 'You · ' : '') + `Betray ${100 - tp}%`)];
}
function topic(text) {
  const p = document.createElement('p'); p.className = 'topic';
  topicParts(text).forEach((part) => p.append(part.bold ? Object.assign(document.createElement('b'), { textContent: part.text }) : part.text));
  return p;
}
function failed() {
  $('topic-card').hidden = true; $('btn-retry').hidden = false;
  $('r1-card').hidden = true; $('r2-card').hidden = true;
  if (mine) $('you-line').textContent = mine === 'betray' ? 'You betrayed in round 1.' : 'You trusted in round 1.';
  $('total-line').hidden = true;
  script = null; setText($('script'), 'Could not reach the ledger. Check your connection, then try again.'); setCta();
}
async function load() {
  try {
    const r = await fetch('/api/ledger');
    if (!r.ok) throw new Error(String(r.status));
    const { stats: s, lines, at } = await r.json();
    $('btn-retry').hidden = true; $('topic-card').hidden = Boolean(mine);
    $('total-games').textContent = fmt(s.games); $('total-fans').textContent = fmt(s.r1.fans); $('test-note').textContent = s.testGames ? `, ${fmt(s.testGames)} builder test games left out` : '';
    script = shortScript(s); setText($('script'), script || 'No fan games yet, so there is no script. Share the fan link below; the script appears after the first fan game.'); setCta(); $('total-line').hidden = false; $('r2-card').hidden = false; $('r1-card').hidden = Boolean(mine && s.games);
    if (mine) $('you-line').textContent = !s.games ? 'You are the first pick in the ledger.' : mine === 'betray' ? `You betrayed in round 1, like ${s.r1.betrayPct}% of fans.` : `You trusted in round 1, like ${100 - s.r1.betrayPct}% of fans.`;
    $('split').replaceChildren(...bar(s.r1.trust, s.r1.betray));
    if (mine && s.games) $('you-split').replaceChildren(...bar(s.r1.trust, s.r1.betray, mine));
    $('split-note').textContent = s.games ? `Trust ${fmt(s.r1.trust)} · Betray ${fmt(s.r1.betray)}` : 'No fan picks yet. Play one game to start the ledger.';
    const max = Math.max(1, ...s.r2.histogram);
    $('hist').replaceChildren(...s.r2.histogram.map((n, i) => { const b = document.createElement('i'); b.style.height = (100 * n / max) + '%'; b.title = `${i * 10}-${i * 10 + 9}: ${n}`; return b; }));
    $('ask-note').textContent = s.games ? `Median ask ${s.r2.medianAsk} of 100.` : '';
    $('lines').replaceChildren(...(script ? lines.slice(2) : lines).map(topic)); // the script already says the round 1 and 2 numbers
    $('updated').textContent = 'Updated ' + new Date(at).toLocaleTimeString();
  } catch { failed(); }
}
function setCta() { const b = $('btn-cta'), l = script ? 'Copy script' : 'Copy fan link'; if (b.dataset.label !== l) { b.dataset.label = l; b.textContent = l; } $('btn-copy-link').hidden = !script; }
$('fan-link').textContent = FAN_LINK; $('btn-copy-link').dataset.label = 'Copy link'; setCta();
$('btn-cta').onclick = (e) => (script ? copy(e.currentTarget, script, $('script'), 'Script') : copy(e.currentTarget, FAN_LINK, $('fan-link'), 'Fan link'));
$('btn-copy-link').onclick = (e) => copy(e.currentTarget, FAN_LINK, $('fan-link'), 'Fan link');
$('btn-retry').onclick = load;
load(); setInterval(() => { if ($('btn-retry').hidden && Date.now() - held > 60000) load(); }, 10000);
