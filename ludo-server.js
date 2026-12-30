// server.py'deki Ludo kurallarının Node karşılığı
const { randomInt } = require('crypto');
const { WebSocketServer } = require('ws');
const MAX = 7;
// ludo.html'deki tahta ölçüleriyle aynı olmalı (L: bir kolun kare sayısı)
function geo(n) {
  const [L, H, offs] = n <= 4 ? [13, 5, [0, 8]] : n === 5 ? [14, 5, [0, 8]] : n === 6 ? [8, 4, [0, 5]] : [6, 4, [0]];
  const len = L * Math.max(n, 4), last = len - 1;   // last: ana turdaki son adım
  const safe = new Set();
  for (let p = 0; p < Math.max(n, 4); p++) offs.forEach(o => safe.add(p * L + o));
  return { L, len, last, finish: last + H + 1, safe };
}
const rooms = new Map();

const canMove = (pos, d, finish) => pos === 0 ? d === 6 : pos + d <= finish;
const movable = r => [0, 1, 2, 3].filter(i => canMove(r.tok[r.turn][i], r.dice, r.geo.finish));
const next = r => { r.turn = (r.turn + 1) % r.players.length; };

function start(r) {
  if (r.phase !== 'lobby' || r.players.length < 2) return;
  r.players.forEach((p, i) => p.color = r.players.length === 2 ? i * 2 : i);
  r.geo = geo(r.players.length);
  r.tok = r.players.map(() => [0, 0, 0, 0]);
  Object.assign(r, { turn: 0, phase: 'roll', msg: '', winner: null });
}
function roll(r, chosen) {
  if (r.phase !== 'roll') return;
  r.rigged = [1, 2, 3, 4, 5, 6].includes(chosen);
  r.dice = r.rigged ? chosen : randomInt(1, 7); r.seq++;
  if (movable(r).length) { r.phase = 'move'; r.msg = ''; }
  else { r.msg = `${r.players[r.turn].name}: ${r.dice} geldi, hamle yok`; next(r); }
}
function move(r, i, onWin) {
  const k = r.turn, d = r.dice;
  if (r.phase !== 'move' || ![0, 1, 2, 3].includes(i) || !canMove(r.tok[k][i], d, r.geo.finish)) return;
  const { L, len, last, finish, safe } = r.geo;
  const me = r.players[k], pos = r.tok[k][i] === 0 ? 1 : r.tok[k][i] + d;
  r.tok[k][i] = pos;
  let extra = d === 6 || pos === finish;
  r.msg = '';
  if (pos <= last) {
    const idx = (me.color * L + pos - 1) % len;
    if (!safe.has(idx)) r.players.forEach((o, j) => {
      if (j === k) return;
      r.tok[j].forEach((tp, t) => {
        if (tp >= 1 && tp <= last && (o.color * L + tp - 1) % len === idx) {
          r.tok[j][t] = 0; extra = true; r.msg = `${me.name}, ${o.name} oyuncusunun taşını yedi!`;
        }
      });
    });
  }
  if (r.tok[k].every(x => x === finish)) {
    Object.assign(r, { phase: 'over', winner: k, msg: `${me.name} kazandı!` });
    return onWin(r, k);
  }
  r.phase = 'roll';
  if (!extra) next(r);
}

function attach(server, verify, onWin, isOwner, tagOf) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });

  function send(r) {
    r.touched = Date.now();
    for (const [uid, socks] of r.socks) {
      const you = r.players.findIndex(p => p.uid === uid);
      const msg = JSON.stringify({
        type: 'state', code: r.code, phase: r.phase, tok: r.tok, turn: r.turn, dice: r.dice, seq: r.seq,
        msg: r.msg, winner: r.winner, rigged: r.rigged, you, owner: isOwner(uid),
        players: r.players.map(p => ({ name: p.name, color: p.color, on: r.socks.has(p.uid), tag: tagOf(p.uid) })),
        movable: r.phase === 'move' && you === r.turn ? movable(r) : []
      });
      socks.forEach(ws => ws.send(msg));
    }
    watch(r);
  }
  const playing = r => ['roll', 'move'].includes(r.phase);
  const notice = (r, text) => r.socks.forEach(set => set.forEach(w => w.send(JSON.stringify({ type: 'notice', text }))));
  // oyun sürerken çıkan oyuncunun 30 sn süresi var, sonra yerine bot oynar
  function gone(r, p) {
    r.away ||= new Map();
    const at = Date.now();
    r.away.set(p.uid, at);
    notice(r, `⚠️ ${p.name} oyundan çıktı. 30 saniye içinde dönmezse yerine bot oynayacak.`);
    setTimeout(() => { if (r.away.get(p.uid) === at && playing(r)) notice(r, `🤖 ${p.name} yerine bot oynuyor.`); }, 30000);
  }
  function watch(r) {
    const away = ['roll', 'move'].includes(r.phase) && !r.socks.has(r.players[r.turn].uid) && r.socks.size;
    if (!away) { clearTimeout(r.auto); r.auto = null; return; }
    const left = r.away?.get(r.players[r.turn].uid) ?? Date.now();
    r.auto ||= setTimeout(() => {
      r.auto = null;
      if (r.phase === 'roll') roll(r); else move(r, movable(r)[0], onWin);
      send(r);
    }, Math.max(2000, left + 30000 - Date.now()));
  }

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://x');
    const match = url.pathname.match(/^\/ws\/([A-Za-z0-9]{1,8})$/);
    if (!match) return;   // socket.io kendi yolunu yönetir
    wss.handleUpgrade(req, socket, head, ws => {
      const fail = text => { ws.send(JSON.stringify({ type: 'error', text })); ws.close(); };
      ws.on('error', () => {});
      const user = verify(url.searchParams.get('init') || '');
      if (!user) return fail('Telegram doğrulaması başarısız. Oyunu botun düğmesinden aç.');
      const code = match[1].toUpperCase(), uid = String(user.id);
      let r = rooms.get(code);
      if (!r) {
        if (!url.searchParams.has('create')) return fail('Oda bulunamadı.');
        r = { code, players: [], socks: new Map(), phase: 'lobby', tok: [], turn: 0, dice: 0, seq: 0, msg: '', winner: null };
        rooms.set(code, r);
      }
      if (!r.players.some(p => p.uid === uid)) {
        if (r.phase !== 'lobby' || r.players.length >= MAX) return fail('Oda dolu ya da oyun başlamış.');
        const color = [...Array(MAX).keys()].find(c => !r.players.some(p => p.color === c));
        r.players.push({ uid, name: String(user.first_name || 'Oyuncu').slice(0, 20), color });
      }
      if (!r.socks.has(uid)) r.socks.set(uid, new Set());
      r.socks.get(uid).add(ws);
      send(r);
      if (r.away?.delete(uid) && playing(r)) notice(r, `✅ ${r.players.find(p => p.uid === uid).name} oyuna geri döndü.`);
      if (!(Date.now() - r.greeted < 60000) && isOwner(uid)) {
        r.greeted = Date.now();
        r.socks.forEach(set => set.forEach(w => w.send('{"type":"vip"}')));
      }

      ws.on('message', raw => {
        let m;
        try { m = JSON.parse(raw); } catch { return; }
        const seat = r.players.findIndex(p => p.uid === uid);
        if (!m || m.a === 'ping' || seat < 0) return;
        // odadan bilerek çıkan, oyun sürmüyorsa hemen silinir
        if (m.a === 'leave' && r.phase === 'lobby') { r.players.splice(seat, 1); r.socks.delete(uid); }
        else if (m.a === 'start' && seat === 0) start(r);
        else if (m.a === 'roll' && seat === r.turn) roll(r, isOwner(uid) ? m.v : undefined);
        else if (m.a === 'move' && seat === r.turn) move(r, m.i, onWin);
        else if (m.a === 'again' && r.phase === 'over') {
          r.phase = 'lobby'; r.winner = null; r.msg = '';
          r.players = r.players.filter(p => r.socks.has(p.uid));
        }
        send(r);
      });
      ws.on('close', () => {
        const set = r.socks.get(uid);
        set?.delete(ws);
        if (set && !set.size) {
          r.socks.delete(uid);
          const p = r.players.find(p => p.uid === uid);
          if (p && playing(r)) gone(r, p);
        }
        send(r);
        // davet paylaşırken kısa kopmalarda lobiden atma: 30 sn bekle
        setTimeout(() => {
          if (r.phase === 'lobby' && !r.socks.has(uid)) { r.players = r.players.filter(p => p.uid !== uid); send(r); }
        }, 30000);
      });
    });
  });

  setInterval(() => {
    for (const [code, r] of rooms)
      if (!r.socks.size && Date.now() - r.touched > 600e3) rooms.delete(code);
  }, 60e3);
}
module.exports = { attach, start, roll, move, movable };
