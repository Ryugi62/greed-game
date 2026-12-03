// PeerJS adapter: host accepts guests, guests send choices. Public PeerJS broker is used for signalling only.
const PREFIX = 'greedgame-hta-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const makeCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

const sleepFail = (ms, msg) => new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms));

export function hostRoom(host, onStatus) {
  return new Promise((resolve, reject) => {
    const peer = new window.Peer(PREFIX + host.code);
    const conns = new Map();
    const sendTo = (c, v) => { if (c.open) c.send({ t: 'view', view: { ...v, you: c.peer } }); };
    host.subscribe((v) => { for (const c of conns.values()) sendTo(c, v); });
    peer.on('open', () => resolve({ close: () => { peer.destroy(); } }));
    peer.on('error', (e) => { onStatus && onStatus('error: ' + e.type); reject(e); });
    peer.on('connection', (c) => {
      c.on('open', () => {
        // first message tells us the nickname; refuse when the room is full or started
        c.on('data', (m) => {
          if (m.t === 'join') {
            if (!host.join(c.peer, m.name)) { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); return; }
            conns.set(c.peer, c);
            sendTo(c, host.view());
          } else if (m.t === 'choice') host.act(c.peer, m.value);
        });
      });
      c.on('close', () => { if (conns.delete(c.peer)) host.leave(c.peer); });
    });
  });
}

export function joinRoom(code, name, onView, onClosed) {
  return new Promise((resolve, reject) => {
    const peer = new window.Peer();
    const fail = (e) => { try { peer.destroy(); } catch {} reject(e); };
    const timer = setTimeout(() => fail(new Error('Room not found')), 9000);
    peer.on('error', (e) => { clearTimeout(timer); fail(e); });
    peer.on('open', () => {
      const c = peer.connect(PREFIX + code.toUpperCase(), { reliable: true });
      c.on('open', () => {
        clearTimeout(timer);
        c.send({ t: 'join', name });
        resolve({ choose: (value) => c.send({ t: 'choice', value }), close: () => peer.destroy(), id: peer.id });
      });
      c.on('data', (m) => { if (m.t === 'view') onView(m.view); else if (m.t === 'full') onClosed('full'); });
      c.on('close', () => onClosed('closed'));
    });
  });
}
