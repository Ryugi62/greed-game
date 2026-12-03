// Host-authoritative controller. Runs in the host's browser (also for solo play).
import { newGame, submit, pending, resolveRound, isDone, buildRecord, markAway, MIN_PLAYERS, MAX_PLAYERS } from '../core/application/game.js';
import { botTrust, botGreed, botSneak, assignPersonas } from '../core/domain/bots.js';

export const ROUND_MS = 20000;
export const RESULT_MS = 9000;

const botNames = ['Mochi', 'Pico', 'Juno', 'Tango', 'Nori', 'Ziggy', 'Pip', 'Bao'];
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function createHost({ code, hostName, onView, postRecord = defaultPost, rng = Math.random, now = Date.now }) {
  let phase = 'lobby';
  let humans = [{ id: 'host', name: hostName || 'You', bot: null }];
  let game = null;
  let deadline = 0;
  let timers = [];
  let ticker = null;
  let recordSent = false;
  let lastResult = null;
  const listeners = new Set();

  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const view = () => ({
    phase, code, hostId: 'host',
    players: (game ? game.players : humans).map((p) => ({ id: p.id, name: p.name, bot: !!p.bot })),
    round: game ? game.round : null,
    roundNo: game ? Math.min(3, game.history.length + (phase === 'round' ? 1 : 0)) : 0,
    deadline,
    submitted: game ? game.players.map((p) => p.id).filter((id) => id in game.choices) : [],
    history: game ? game.history : [],
    scores: game ? game.scores : {},
    result: lastResult,
    now: now(),
  });
  const emit = () => { const v = view(); onView(v); listeners.forEach((f) => f(v)); };

  function scheduleBots() {
    clearTimers();
    for (const p of game.players) {
      if (!p.bot) continue;
      timers.push(setTimeout(() => {
        if (phase !== 'round' || (p.id in game.choices)) return;
        const persona = game.players.find((x) => x.id === p.id).bot;
        const v = game.round === 'trust' ? botTrust(persona, rng) : game.round === 'greed' ? botGreed(persona, rng) : botSneak(persona, rng);
        act(p.id, v);
      }, 700 + Math.floor(rng() * 2300)));
    }
  }

  function startRound() {
    phase = 'round';
    deadline = now() + ROUND_MS;
    scheduleBots();
    emit();
  }

  function finishRound(force) {
    clearTimers();
    if (force) {
      for (const id of pending(game)) { const p = game.players.find((x) => x.id === id); if (!p.bot) game = markAway(game, id); }
    }
    game = resolveRound(game, { force });
    lastResult = game.history[game.history.length - 1];
    phase = isDone(game) ? 'resultFinal' : 'result';
    deadline = now() + RESULT_MS;
    emit();
  }

  function act(playerId, value) {
    if (phase !== 'round' || !game) return;
    try { game = submit(game, playerId, value); } catch { return; }
    if (pending(game).length === 0) finishRound(false); else emit();
  }

  async function sendRecord() {
    if (recordSent) return;
    recordSent = true;
    try {
      const rec = buildRecord(game, now());
      if (rec.humans >= 1) await postRecord(rec);
    } catch { /* no humans completed the game: nothing to record */ }
  }

  function next() {
    if (phase === 'resultFinal') { phase = 'final'; deadline = 0; sendRecord(); emit(); return; }
    if (phase === 'result') startRound();
  }

  function start() {
    if (phase !== 'lobby') return;
    const need = Math.max(0, MIN_PLAYERS - humans.length);
    const personas = assignPersonas(need, rng);
    const bots = personas.map((persona, i) => ({ id: 'bot' + (i + 1), name: botNames[i % botNames.length], bot: persona }));
    game = newGame({ id: 'g' + newId(), players: [...humans, ...bots] });
    recordSent = false;
    startRound();
  }

  return {
    code,
    view,
    start,
    next,
    act,
    humanCount: () => humans.length,
    canJoin: () => phase === 'lobby' && humans.length < MAX_PLAYERS,
    join(id, name) {
      if (!this.canJoin() || humans.some((h) => h.id === id)) return false;
      humans.push({ id, name: String(name || 'Player').slice(0, 16), bot: null });
      emit();
      return true;
    },
    leave(id) {
      if (phase === 'lobby') { humans = humans.filter((h) => h.id !== id); emit(); return; }
      if (game && game.players.some((p) => p.id === id)) {
        game = markAway(game, id);
        if (phase === 'round') { scheduleBots(); if (pending(game).length === 0) finishRound(false); else emit(); }
      }
    },
    subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
    startTicker() {
      ticker = setInterval(() => {
        if (phase === 'round' && now() > deadline) finishRound(true);
        else if ((phase === 'result' || phase === 'resultFinal') && now() > deadline) next();
      }, 250);
    },
    stop() { clearTimers(); clearInterval(ticker); },
  };
}

// ?test=1 marks builder test games so they never count as fan data.
const isTestRun = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('test') === '1';
async function defaultPost(rec) {
  const body = isTestRun() ? { ...rec, test: true } : rec;
  const r = await fetch('/api/ledger', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
  return r.ok;
}
