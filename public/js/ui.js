import { shareLine } from '../core/application/game.js';

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
};
export { h };

const ROUND_TITLES = { trust: 'Trust', greed: 'Greed', sneak: 'Sneak' };
const STATUS = {
  trust: 'Pick in secret. The payout depends on what everyone picks.',
  greed: (pool) => `Ask for 0 to 100 coins. If all asks add up to more than ${pool}, everyone gets 0.`,
  sneak: 'Take 1 to 100 coins. The lowest take gets a +150 bonus. Ties share it.',
};
const nameOf = (v, id) => (v.players.find((p) => p.id === id) || {}).name || '?';

const PREVIEW = [
  ['trust', 'Trust', 'All trust: +100 each. Betray to take 200 alone.'],
  ['greed', 'Greed', 'Ask for coins. Ask too much together and all get 0.'],
  ['sneak', 'Sneak', 'Take the fewest coins to win a +150 bonus.'],
];
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(size, cls, inner) {
  const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('viewBox', '0 0 40 40'); svg.setAttribute('class', cls); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = inner; return svg;
}
const ICON = (k) => svgEl(40, 'icon', {
  trust: '<circle cx="20" cy="20" r="20" fill="#E8F1FF"/><circle cx="15" cy="17" r="4" fill="#1B64DA"/><circle cx="25" cy="17" r="4" fill="#1B64DA"/><path d="M9 29c1-4 4-6 6-6s5 2 5 6M20 29c1-4 3-6 5-6s5 2 6 6" stroke="#1B64DA" stroke-width="3" fill="none" stroke-linecap="round"/>',
  greed: '<circle cx="20" cy="20" r="20" fill="#FFF4DB"/><ellipse cx="20" cy="27" rx="9" ry="3.5" fill="#E8A317"/><ellipse cx="20" cy="22" rx="9" ry="3.5" fill="#FFC342"/><ellipse cx="20" cy="17" rx="9" ry="3.5" fill="#E8A317"/><ellipse cx="20" cy="12" rx="9" ry="3.5" fill="#FFC342"/>',
  betray: '<circle cx="20" cy="20" r="20" fill="#EEF0F3"/><circle cx="20" cy="16" r="5" fill="#191F28"/><path d="M11 31c1-5 5-8 9-8s8 3 9 8" stroke="#191F28" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="29" cy="27" rx="5" ry="2.5" fill="#FFC342"/><ellipse cx="29" cy="23.5" rx="5" ry="2.5" fill="#E8A317"/>',
  sneak: '<circle cx="20" cy="20" r="20" fill="#EEF0F3"/><circle cx="20" cy="20" r="8" fill="#FFC342"/><circle cx="20" cy="20" r="5" fill="none" stroke="#E8A317" stroke-width="2"/><path d="M10 30l4-4M30 30l-4-4" stroke="#6B7684" stroke-width="3" stroke-linecap="round"/>',
}[k]);

export const iconFor = ICON;
export function landing(ctx) {
  return h('div', { class: 'screen' },
    h('main', {},
      h('h1', {}, 'Trust, get greedy, sneak low.'),
      h('p', { class: 'sub' }, 'A 3-round coin game from the prize shorts you watch. Each round takes 20 seconds.'),
      h('div', { class: 'card list', id: 'round-preview', 'aria-label': 'The 3 rounds' },
        PREVIEW.map(([icon, name, line], i) => h('div', { class: 'li preview' }, ICON(icon), h('span', { class: 'pv' }, h('b', {}, `${i + 1}. ${name}`), h('span', { class: 'small' }, line))))),
      h('p', { class: 'small', id: 'ledger-line' }, 'Every finished game adds fans’ picks to a public ledger. ', h('a', { href: '/creator.html' }, 'See what all fans chose'), '.'),
    ),
    h('div', { class: 'cta' },
      h('button', { class: 'btn primary', id: 'btn-play-now', onclick: ctx.playSolo }, 'Play 3 rounds with bots'),
      h('button', { class: 'btn ghost', id: 'btn-friends', onclick: ctx.openFriends }, 'Play with friends'),
    ),
  );
}

export function friends(ctx, code = '') {
  return h('div', { class: 'screen' },
    h('main', {},
      h('h2', {}, 'Play with friends'),
      h('p', { class: 'sub' }, '4 to 8 players. Empty seats are filled with bots.'),
      h('div', { class: 'field' }, h('label', { class: 'small', for: 'nick' }, 'Your nickname (optional)'), h('input', { type: 'text', id: 'nick', maxlength: '16', autocomplete: 'off', placeholder: 'e.g. Mina' })),
      h('div', { class: 'field', id: 'join-box' },
        h('label', { class: 'small', for: 'join-code' }, 'Got a 4-letter code from a friend?'),
        h('input', { type: 'text', id: 'join-code', maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABCD', value: code, oninput: syncJoin }),
        h('p', { class: 'err', id: 'join-err', role: 'alert' })),
    ),
    h('div', { class: 'cta', id: 'friends-cta' },
      h('button', { class: 'btn ghost', id: 'btn-join', onclick: ctx.joinRoom, disabled: true, hidden: true }, 'Join with this code'),
      h('button', { class: 'btn primary', id: 'btn-create', onclick: ctx.createRoom }, 'Create a new room'),
    ),
  );
}
// Join becomes the main button only once a full 4-letter code is typed; until then the host's path (Create) is main.
export function syncJoin() {
  const code = (document.getElementById('join-code')?.value || '').trim();
  const join = document.getElementById('btn-join'), create = document.getElementById('btn-create'), box = document.getElementById('friends-cta');
  if (!join || !create) return;
  const ready = code.length === 4;
  join.disabled = !ready; join.hidden = !ready;
  join.className = 'btn ' + (ready ? 'primary' : 'ghost'); create.className = 'btn ' + (ready ? 'ghost' : 'primary');
}

export function lobby(v, ctx) {
  const link = `${location.origin}/?room=${v.code}`;
  return h('div', { class: 'screen' },
    h('main', {},
      h('h2', {}, ctx.isHost ? 'Your room is open' : 'You are in room ' + v.code),
      ctx.isHost ? [h('p', { class: 'sub' }, 'Share this code. Friends can join until you start.'), h('div', { class: 'code', id: 'room-code' }, v.code), h('button', { class: 'btn ghost', id: 'btn-copy-link', onclick: () => ctx.copy(link, 'btn-copy-link', 'Copy invite link') }, 'Copy invite link')]
        : h('p', { class: 'sub' }, 'Waiting for the host to start.'),
      h('div', { class: 'card list', id: 'players' }, v.players.map((p) => h('div', { class: 'li' + (p.id === ctx.you ? ' you' : '') }, h('span', {}, p.name, p.id === ctx.you && p.name !== 'You' ? h('span', { class: 'tag' }, 'You') : ''))),
        Array.from({ length: Math.max(0, 4 - v.players.length) }, () => h('div', { class: 'li empty' }, h('span', {}, 'Open seat'), h('span', { class: 'tag bot' }, 'bot if empty')))),
      ctx.isHost ? h('p', { class: 'small' }, `${v.players.length} of 4 to 8 seats filled. Empty seats up to 4 are filled with bots (trusting, betraying, random).`) : '',
    ),
    h('div', { class: 'cta' },
      ctx.isHost ? h('button', { class: 'btn primary', id: 'btn-start', onclick: ctx.start }, 'Start game') : '',
      h('button', { class: 'linkbtn', id: 'btn-leave', onclick: ctx.leave }, 'Leave room')),
  );
}

export function round(v, ctx) {
  const mine = v.submitted.includes(ctx.you);
  const pool = 50 * v.players.length;
  const status = typeof STATUS[v.round] === 'function' ? STATUS[v.round](pool) : STATUS[v.round];
  const head = [
    h('div', { class: 'meta' }, h('span', { id: 'progress' }, ''), h('span', { id: 'time-left' }, '')),
    h('div', { class: 'timer' }, h('i', { id: 'timer-bar' })),
    h('h2', { id: 'round-label' }, `Round ${v.roundNo} of 3 · ${ROUND_TITLES[v.round]}`),
    h('p', { class: 'lead', id: 'status' }, mine ? 'Locked in. Waiting for the others.' : status),
  ];
  if (mine) {
    const p = ctx.picked ? ctx.picked() : null;
    const said = p == null ? 'Locked in' : v.round === 'trust' ? (p === 'betray' ? 'Betray' : 'Trust') : v.round === 'greed' ? `Ask for ${p}` : `Take ${p}`;
    return h('div', { class: 'screen' }, h('main', {}, head, h('div', { class: 'card locked', id: 'locked' }, ICON(v.round === 'trust' && p === 'betray' ? 'betray' : v.round), h('span', { class: 'small' }, 'You picked'), h('p', { class: 'topic', id: 'my-lock' }, said), h('p', { class: 'small' }, 'Your pick stays hidden until everyone has chosen or the time is up.'))));
  }
  if (v.round === 'trust') {
    const pay = h('div', { class: 'card list', id: 'payoff', 'aria-label': 'Payouts' },
      h('div', { class: 'li' }, h('span', {}, 'Everyone trusts'), h('b', {}, '+100 each')),
      h('div', { class: 'li' }, h('span', {}, 'You betray, others trust'), h('b', {}, '+200 to you')),
      h('div', { class: 'li' }, h('span', {}, '2+ betray, others trust'), h('b', {}, 'Split 200')),
      h('div', { class: 'li' }, h('span', {}, 'You trust, someone betrays'), h('b', {}, '0 to you')));
    return h('div', { class: 'screen' }, h('main', {}, head, pay),
      h('div', { class: 'cta' }, h('div', { class: 'two' },
        h('button', { class: 'btn dark bigbtn', id: 'btn-betray', onclick: () => ctx.choose('betray') }, 'Betray', h('small', {}, 'Take it alone')),
        h('button', { class: 'btn dark bigbtn', id: 'btn-trust', onclick: () => ctx.choose('trust') }, 'Trust', h('small', {}, 'Share with all')))));
  }
  const greed = v.round === 'greed';
  const min = greed ? 0 : 1; const start = greed ? 25 : 50;
  const big = h('div', { class: 'num', id: 'big-number' }, start);
  const cta = h('button', { class: 'btn primary', id: 'btn-lock', onclick: () => ctx.choose(Number(slider.value)) }, `Lock in ${start}`);
  const fill = (x) => `${(100 * (x - min)) / (100 - min)}%`;
  const slider = h('input', { type: 'range', id: 'slider', min, max: 100, value: start, step: 1, 'aria-label': greed ? 'Coins to ask for' : 'Coins to take', style: `--fill:${fill(start)}`,
    oninput: () => { big.textContent = slider.value; cta.textContent = `Lock in ${slider.value}`; slider.style.setProperty('--fill', fill(Number(slider.value))); } });
  const fair = h('div', { class: 'fair', 'aria-hidden': 'true' }, h('span', {}, String(min)), h('span', {}, greed ? `Fair share: ${pool / v.players.length}` : 'Lowest take wins'), h('span', {}, '100'));
  return h('div', { class: 'screen' }, h('main', {}, head, h('div', { class: 'card' }, big, slider, fair)), h('div', { class: 'cta' }, cta));
}

function resultSummary(v, e) {
  const total = Object.keys(e.choices).length;
  if (e.round === 'trust') {
    const b = Object.values(e.choices).filter((c) => c === 'betray').length;
    return b ? `${b} of ${total} betrayed. Only betrayers were paid.` : `All ${total} trusted. Everyone was paid.`;
  }
  if (e.round === 'greed') {
    const sum = Object.values(e.choices).reduce((a, c) => a + c, 0);
    return e.busted ? `Asks added up to ${sum}, over the ${e.pool} pool. Greed busted: everyone got 0.` : `Asks added up to ${sum} of ${e.pool}. Everyone got what they asked.`;
  }
  const lowest = Math.min(...Object.values(e.choices));
  return `The lowest take was ${lowest} (${e.winners.map((id) => nameOf(v, id)).join(', ')}). Bonus paid.`;
}

export function pickLabel(e, id) {
  const c = e.choices[id];
  if (c == null) return 'No pick';
  if (e.round === 'trust') return c === 'betray' ? 'Picked Betray' : 'Picked Trust';
  return e.round === 'greed' ? `Asked ${c}` : `Took ${c}`;
}
function myPick(e, id) {
  const c = e.choices[id];
  if (c == null) return '';
  if (e.round === 'trust') return c === 'betray' ? 'You betrayed.' : 'You trusted.';
  return e.round === 'greed' ? `You asked for ${c}.` : `You took ${c}.`;
}

export function result(v, ctx) {
  const e = v.result;
  const mine = e.payouts[ctx.you] ?? 0;
  const final = v.phase === 'resultFinal';
  const order = [...v.players].sort((a, b) => (v.scores[b.id] || 0) - (v.scores[a.id] || 0));
  const label = final ? 'See final result' : `Go to round ${v.history.length + 1}`;
  return h('div', { class: 'screen' },
    h('main', {},
      h('div', { class: 'meta' }, h('span', {}, `Round ${v.history.length} of 3 · ${ROUND_TITLES[e.round]}`), h('span', { id: 'time-left' }, '')),
      h('div', {}, h('p', { class: 'small', style: 'text-align:center' }, 'You got this round'), h('div', { class: 'num ' + (mine ? 'pos' : 'zero'), id: 'my-payout', 'data-to': mine }, `+${mine}`)),
      h('p', { class: 'lead', id: 'my-pick', style: 'text-align:center' }, myPick(e, ctx.you)),
      h('p', { class: 'rule', id: 'status', style: 'text-align:center' }, resultSummary(v, e)),
      h('div', { class: 'card list', id: 'board' },
        order.map((p) => h('div', { class: 'li row2' + (p.id === ctx.you ? ' you' : '') },
          h('span', { class: 'who' }, h('span', {}, p.name, p.bot ? h('span', { class: 'tag bot' }, 'bot') : ''), h('span', { class: 'small pick' }, pickLabel(e, p.id))),
          h('span', { class: 'amt' }, h('b', {}, `${v.scores[p.id] || 0} coins`), h('span', { class: 'small' }, `+${e.payouts[p.id] || 0} this round`))))),
    ),
    h('div', { class: 'cta' }, ctx.isHost ? h('button', { class: 'btn primary', id: 'btn-next', onclick: ctx.next }, label) : h('p', { class: 'small', style: 'text-align:center' }, 'The host moves on in a few seconds.')),
  );
}

// 1st gold, 2nd silver, 3rd bronze, 4th and below a plain coin: the picture must agree with the rank.
const METAL = { 1: ['#FFC342', '#E8A317'], 2: ['#D5DBE1', '#A3ADB8'], 3: ['#E3A272', '#B86F3D'] };
export const medalKind = (rank) => (METAL[rank] ? ['gold', 'silver', 'bronze'][rank - 1] : 'coin');
const MEDAL = (rank) => {
  const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('width', '64'); svg.setAttribute('height', '64'); svg.setAttribute('viewBox', '0 0 64 64'); svg.setAttribute('class', 'medal ' + medalKind(rank)); svg.setAttribute('aria-hidden', 'true');
  const m = METAL[rank];
  svg.innerHTML = m
    ? `<path d="M20 4h10l6 18h-10z" fill="#4C8DF6"/><path d="M44 4H34l-6 18h10z" fill="#1B64DA"/><circle cx="32" cy="40" r="20" fill="${m[0]}"/><circle cx="32" cy="40" r="14" fill="none" stroke="${m[1]}" stroke-width="4"/><text x="32" y="47" text-anchor="middle" font-size="20" font-weight="800" fill="${m[1]}" font-family="inherit">${rank}</text>`
    : '<circle cx="32" cy="34" r="22" fill="#FFC342"/><circle cx="32" cy="34" r="15" fill="none" stroke="#E8A317" stroke-width="4"/><path d="M32 26v16" stroke="#E8A317" stroke-width="4" stroke-linecap="round"/>';
  return svg;
};
const SHARE_ICON = () => svgEl(20, 'ico', '<path d="M20 6v20M12 13l8-8 8 8M8 22v10h24V22" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');

export function final(v, ctx) {
  const order = [...v.players].sort((a, b) => (v.scores[b.id] || 0) - (v.scores[a.id] || 0));
  const rank = order.findIndex((p) => p.id === ctx.you) + 1;
  const line = shareLine({ history: v.history });
  return h('div', { class: 'screen' },
    h('main', {},
      h('div', { class: 'share', id: 'share-card' },
        MEDAL(rank),
        h('p', { class: 'small', style: 'color:#C9D2DC' }, `You finished #${rank} of ${order.length} with`),
        h('div', { class: 'num', id: 'my-total', 'data-to': v.scores[ctx.you] || 0 }, v.scores[ctx.you] || 0), h('p', { class: 'unit' }, 'coins'),
        h('p', { id: 'share-line', style: 'margin-top:12px;font-weight:700' }, line),
        h('button', { class: 'btn sharebtn', id: 'btn-share', onclick: () => ctx.copy(line + ' ' + location.origin, 'btn-share-label', 'Copy this line to share') }, SHARE_ICON(), h('span', { id: 'btn-share-label' }, 'Copy this line to share')),
        h('p', { class: 'small', id: 'ledger-note', style: 'color:#C9D2DC;margin-top:12px' }, ctx.isHost ? 'Your picks were added to the fan ledger.' : 'The host adds this game to the fan ledger.')),
      h('div', { class: 'card list' }, order.map((p, i) => h('div', { class: 'li' + (p.id === ctx.you ? ' you' : '') }, h('span', {}, `${i + 1}. ${p.name}`, p.bot ? h('span', { class: 'tag bot' }, 'bot') : ''), h('span', {}, `${v.scores[p.id] || 0} coins`)))),
    ),
    h('div', { class: 'cta compact' },
      h('a', { class: 'btn primary', id: 'btn-creator', href: '/creator.html?you=1', onclick: () => history.replaceState({ s: 'landing' }, '', '/?result=1') }, 'Compare round 1 with all fans'),
      h('button', { class: 'linkbtn', id: 'btn-again', onclick: ctx.playAgain }, 'Play again'),
    ),
  );
}

export function leaveDialog() {
  return h('dialog', { class: 'dlg', id: 'leave-dlg', 'aria-labelledby': 'leave-title' },
    h('h2', { id: 'leave-title' }, 'Leave this game?'),
    h('p', { class: 'rule', id: 'leave-text', style: 'margin-top:8px' }, 'Your coins from this game won’t count. The round timer keeps running while you decide.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', id: 'btn-stay', value: 'stay' }, 'Stay'),
      h('button', { class: 'btn dark', id: 'btn-leave-ok', value: 'leave' }, 'Leave')));
}

export function updateLive(v, ctx, skew) {
  const left = Math.max(0, v.deadline - (Date.now() - skew));
  const total = v.phase === 'round' ? 20000 : 9000;
  const bar = document.getElementById('timer-bar'); if (bar) bar.style.width = `${Math.min(100, (100 * left) / total)}%`;
  const t = document.getElementById('time-left'); if (t) t.textContent = `${Math.ceil(left / 1000)}s left`;
  const p = document.getElementById('progress'); if (p) p.textContent = `${v.submitted.length} of ${v.players.length} locked in`;
}
