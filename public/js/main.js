import { createHost } from './host.js';
import { hostRoom, joinRoom, makeCode } from './net.js';
import * as ui from './ui.js';

const app = document.getElementById('app');
let ctx = { you: 'host', isHost: true };
let picked = null;
let host = null, guest = null, last = null, key = '', skew = 0, mode = 'landing';
const SAVED = 'gg-final';
function setMode(m) { mode = m; document.body.classList.toggle('ingame', m === 'game'); }
function countUp() {
  document.querySelectorAll('[data-to]').forEach((el) => {
    const to = Number(el.dataset.to), plus = el.textContent.startsWith('+') ? '+' : '';
    if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 600); el.textContent = plus + Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const dlg = ui.leaveDialog(); document.body.append(dlg);
dlg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => dlg.close(b.value)));
dlg.addEventListener('close', () => { if (dlg.returnValue === 'leave') { setMode('landing'); sessionStorage.removeItem(SAVED); location.assign('/'); } });
function askLeave() {
  if (dlg.open) return;
  const lobby = last && last.phase === 'lobby';
  document.getElementById('leave-title').textContent = lobby ? 'Leave this room?' : 'Leave this game?';
  document.getElementById('leave-text').textContent = lobby ? (ctx.isHost ? 'The room closes for everyone in it.' : 'You can join again with the same code.') : 'Your coins from this game won’t count.';
  dlg.returnValue = ''; dlg.showModal(); document.getElementById('btn-stay').focus();
}

const nick = () => (document.getElementById('nick')?.value || '').trim().slice(0, 16);
function copy(text, id, label) {
  const b = document.getElementById(id);
  const done = () => { if (b) { b.textContent = 'Copied'; setTimeout(() => (b.textContent = label), 1500); } };
    const fallback = () => { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } t.remove(); if (ok) done(); else if (b) b.textContent = 'Copy blocked. Long-press the text to copy.'; };
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(done, fallback);
}
function show(node) { app.replaceChildren(node); window.scrollTo(0, 0); countUp(); }

function render(v) {
  last = v; skew = Date.now() - v.now;
  const mine = v.submitted.includes(ctx.you);
  if (v.phase === 'round' && !mine) picked = null;
  const k = [v.phase, v.round, v.history.length, mine, v.phase === 'lobby' ? v.players.length : ''].join('|');
  if (k !== key) {
    key = k;
    const fn = { lobby: ui.lobby, round: ui.round, result: ui.result, resultFinal: ui.result, final: ui.final }[v.phase];
    if (v.phase === 'final') {
      setMode('final'); history.replaceState({ s: 'final' }, '');
      try { sessionStorage.setItem(SAVED, JSON.stringify({ v, you: ctx.you, isHost: ctx.isHost })); } catch { /* storage full or blocked: result just won't come back */ }
    } else if (mode !== 'game') { setMode('game'); history.pushState({ s: 'game' }, ''); }
    show(fn(v, ctx));
  }
  ui.updateLive(v, ctx, skew);
}
setInterval(() => { if (last && (last.phase === 'round' || last.phase === 'result' || last.phase === 'resultFinal')) ui.updateLive(last, ctx, skew); }, 250);

const actions = {
  copy,
  home() { setMode('landing'); show(ui.landing(actions)); fillLedgerLine(); },
  openFriends(code = '') { setMode('friends'); history.pushState({ s: 'friends' }, ''); show(ui.friends(actions, typeof code === 'string' ? code : '')); ui.syncJoin(); },
  leave: () => askLeave(),
  playAgain() { sessionStorage.removeItem(SAVED); if (guest) { location.assign('/'); return; } host?.stop(); host = null; guest = null; key = ''; setMode('landing'); actions.playSolo(); },
  choose: (value) => { picked = value; return guest ? guest.choose(value) : host.act('host', value); },
  picked: () => picked,
  next: () => host.next(),
  start: () => host.start(),
  playSolo() {
    ctx = { ...actions, you: 'host', isHost: true };
    host = createHost({ code: 'SOLO', hostName: nick() || 'You', onView: render });
    host.start(); host.startTicker();
  },
  async createRoom() {
    const b = document.getElementById('btn-create'); if (b.getAttribute('aria-busy') === 'true') return; b.setAttribute('aria-busy', 'true'); b.textContent = 'Opening room...';
    ctx = { ...actions, you: 'host', isHost: true };
    host = createHost({ code: makeCode(), hostName: nick() || 'You', onView: render });
    try { await hostRoom(host, () => {}); host.startTicker(); render(host.view()); }
    catch { b.removeAttribute('aria-busy'); b.textContent = 'Create a new room'; document.getElementById('join-err')?.replaceChildren('Could not reach the room service. Try again, or play with bots.'); }
  },
  async joinRoom() {
    const code = document.getElementById('join-code').value.trim().toUpperCase();
    const err = document.getElementById('join-err');
    if (code.length !== 4) { err.textContent = 'Enter the 4-letter code from the host.'; return; }
    err.textContent = 'Joining...';
    ctx = { ...actions, you: null, isHost: false };
    try {
      guest = await joinRoom(code, nick() || 'Player', (v) => { ctx.you = v.you; render(v); }, (why) => {
        if (why === 'full') { setMode('friends'); show(ui.friends(actions, code)); document.getElementById('join-err').textContent = 'That room already started or is full. Ask for a new code.'; }
        else if (last && last.phase !== 'final') { location.assign('/?left=1'); }
      });
    } catch { err.textContent = 'Room not found. Check the code and try again.'; }
  },
};
ctx = { ...actions, you: 'host', isHost: true };
history.replaceState({ s: 'landing' }, '');
const room = new URLSearchParams(location.search).get('room');
let saved = null; try { saved = JSON.parse(sessionStorage.getItem(SAVED) || 'null'); } catch { saved = null; }
// The last result card comes back only when asked for (Creator's "Back to my result" = /?result=1); every other "/" is a fresh Start.
const qs = new URLSearchParams(location.search), wantResult = qs.has('result');
if (wantResult || qs.has('play') || qs.has('left')) history.replaceState({ s: 'landing' }, '', '/');
if (room) { actions.home(); actions.openFriends(room.toUpperCase().slice(0, 4)); }
else if (qs.has('play')) { sessionStorage.removeItem(SAVED); actions.home(); actions.playSolo(); }
else if (wantResult && saved && saved.v) { ctx = { ...actions, you: saved.you, isHost: saved.isHost }; last = saved.v; setMode('final'); show(ui.final(saved.v, ctx)); }
else actions.home();
if (qs.has('left')) document.querySelector('main')?.prepend(ui.h('p', { class: 'notice', id: 'left-notice', role: 'status' }, 'The host left, so that game ended. Start a new one below.'));
window.addEventListener('popstate', () => {
  if (mode === 'game') { history.pushState({ s: 'game' }, ''); if (dlg.open) dlg.close('stay'); else askLeave(); }
  else if (mode === 'friends') actions.home();
  else if (mode === 'final') actions.home();
});
window.addEventListener('beforeunload', (e) => { if (mode === 'game' && !dlg.returnValue) { e.preventDefault(); e.returnValue = ''; } });
document.querySelector('.brand')?.addEventListener('click', (e) => { if (mode === 'game') { e.preventDefault(); askLeave(); } });
async function fillLedgerLine() {
  try {
    const r = await fetch('/api/ledger', { cache: 'no-store' }); if (!r.ok) return;
    const { stats: s } = await r.json(); const el = document.getElementById('ledger-line');
    if (!el || !s.games) return;
    el.replaceChildren(`So far ${s.r1.betrayPct}% of ${s.r1.fans.toLocaleString('en-US')} fans betrayed in round 1. `, Object.assign(document.createElement('a'), { href: '/creator.html', textContent: 'See what all fans chose' }), '.');
  } catch { /* offline: keep the plain line */ }
}
window.__greed = { get view() { return last; } };
