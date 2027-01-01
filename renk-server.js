// Renk Kapmaca: socket.io /renk alanı, odalar
const crypto = require('crypto');
const game = require('./renk-game');
const { hasLink } = require('./ciz-server');
const MAX = 10, TURN = 30, AWAY = 5;   // kişi sınırı, hamle süresi (sn), bağlantısı kopana tanınan süre

function attach(io, verify, onWin, botName, tagOf) {
  const nsp = io.of('/renk'), rooms = new Map();
  nsp.use((s, next) => {
    const u = verify(s.handshake.auth.initData || '');
    if (!u) return next(new Error('auth'));
    let name = String(u.first_name || 'Oyuncu').slice(0, 20);
    if (hasLink(name)) name = 'Oyuncu';
    s.user = { id: u.id, name };
    next();
  });

  const online = r => r.players.filter(p => p.on);
  const playing = r => !!r.g && r.g.winner === null;

  function send(r) {
    r.touched = Date.now();
    const g = r.g;
    for (const p of online(r)) {
      const inGame = !!g && g.hands.has(p.id);
      const hand = inGame ? g.hands.get(p.id) : [];
      const myTurn = playing(r) && g.turn === p.id;
      // oyun sırasında oturma düzeni, öncesinde odaya giriş sırası
      const seats = g ? g.order.map(id => r.players.find(q => q.id === id)) : r.players;
      nsp.to(p.sid).emit('state', {
        code: r.code, link: `https://t.me/${botName()}?start=renk_${r.code}`, max: MAX,
        you: p.id, host: online(r)[0]?.id,
        phase: !g ? 'lobby' : g.winner === null ? 'play' : 'over',
        players: seats.map(q => ({ id: q.id, name: q.name, on: q.on, tag: tagOf(q.id), cards: g?.hands.get(q.id)?.length ?? 0 })),
        ...(g && {
          turn: g.turn, dir: g.dir, color: g.color, top: game.top(g), deck: g.deck.length, hand,
          playable: myTurn ? hand.filter(k => (g.drawn === null || g.drawn === k.id) && game.playable(g, p.id, k)).map(k => k.id) : [],
          drawn: myTurn ? g.drawn : null,
          canSay: playing(r) && inGame && !g.said.has(p.id) && (hand.length === 1 || (hand.length === 2 && myTurn)),
          canCatch: playing(r) && g.exposed !== null && g.exposed !== p.id,
          winner: g.winner, event: g.event,
          left: Math.max(0, Math.ceil((r.ends - Date.now()) / 1000))
        })
      });
    }
  }

  // sıra değiştiyse süre baştan başlar
  function arm(r) {
    if (!playing(r)) { clearTimeout(r.timer); r.timer = null; r.armed = null; return; }
    const here = r.players.find(p => p.id === r.g.turn)?.on;
    const key = `${r.g.turn}:${r.g.drawn}:${here}`;
    if (r.armed === key) return;
    clearTimeout(r.timer);
    r.armed = key;
    const sec = here ? TURN : AWAY;
    r.ends = Date.now() + sec * 1000;
    r.timer = setTimeout(() => { r.armed = null; game.timeout(r.g); update(r); }, sec * 1000);
  }

  function update(r) {
    if (r.g && r.g.winner !== null && !r.recorded) {
      r.recorded = true;
      // oyuna başlayan herkes sayılır: yarıda çıkan mağlup yazılır
      onWin(r.roster.map(id => ({ id })), r.roster.indexOf(r.g.winner));
      r.winnerName = r.players.find(p => p.id === r.g.winner)?.name;
    }
    arm(r);
    send(r);
  }

  function leave(r, p) {
    r.players = r.players.filter(q => q !== p);
    if (r.g) game.remove(r.g, p.id);
    if (!r.players.length) { clearTimeout(r.timer); rooms.delete(r.code); return; }
    update(r);
  }

  nsp.on('connection', s => {
    const me = s.user;
    let r = null;
    const player = () => r?.players.find(p => p.id === me.id && p.sid === s.id);

    function enter(room) {
      let p = room.players.find(q => q.id === me.id);
      if (!p) {
        if (playing(room)) return s.emit('problem', 'Bu odada oyun başlamış. Bitince katılabilirsin.');
        if (room.players.length >= MAX) return s.emit('problem', `Oda dolu (${MAX}/${MAX}).`);
        // biten oyunun masası yeni gelen için lobiye döner
        room.g = null;
        room.players.push(p = { id: me.id, name: me.name });
      }
      clearTimeout(p.drop);
      Object.assign(p, { sid: s.id, on: true });
      r = room;
      rooms.set(r.code, r);
      s.join(r.code);
      update(r);
      if (!(Date.now() - r.greeted < 60000) && require('./tags').isOwner(me.id)) { r.greeted = Date.now(); nsp.to(r.code).emit('vip'); }
    }

    s.on('create', () => {
      if (r) return;
      enter({ code: crypto.randomBytes(4).toString('hex'), players: [], g: null, timer: null, armed: null, ends: 0 });
    });
    s.on('rooms', reply => typeof reply === 'function' && reply([...rooms.values()]
      .filter(x => online(x).length)
      .slice(-30).reverse()
      .map(x => ({ code: x.code, host: online(x)[0].name, count: x.players.length, max: MAX, playing: playing(x) }))));
    s.on('enter', code => {
      if (r) return;
      const room = rooms.get(String(code));
      if (!room) return s.emit('problem', 'Oda bulunamadı ya da kapanmış.');
      enter(room);
    });

    s.on('start', () => {
      if (!player() || playing(r) || online(r)[0]?.id !== me.id || online(r).length < 2) return;
      r.players = online(r);
      r.roster = r.players.map(p => p.id);
      r.g = game.create(r.roster);
      r.recorded = false;
      r.armed = null;
      update(r);
    });

    const act = fn => (...args) => { if (player() && playing(r) && fn(...args)) update(r); };
    s.on('play', act((id, color) => game.play(r.g, me.id, id, color)));
    s.on('draw', act(() => game.draw(r.g, me.id)));
    s.on('pass', act(() => game.pass(r.g, me.id)));
    s.on('tek', act(() => game.say(r.g, me.id)));
    s.on('catch', act(() => game.catchOut(r.g, me.id)));

    s.on('leave', () => {
      const p = player();
      if (!p) return;
      s.leave(r.code);
      leave(r, p);
      r = null;
    });

    s.on('disconnect', () => {
      const p = player(), room = r;
      if (!p) return;
      p.on = false;
      // kısa kopmalarda yer korunur: lobide 30 sn, oyunda 2 dk
      p.drop = setTimeout(() => {
        if (!p.on && rooms.get(room.code) === room && room.players.includes(p)) leave(room, p);
      }, playing(room) ? 120e3 : 30e3);
      update(room);
    });
  });

  setInterval(() => {
    for (const [code, r] of rooms)
      if (!online(r).length && Date.now() - r.touched > 600e3) { clearTimeout(r.timer); rooms.delete(code); }
  }, 60e3).unref();
}
module.exports = { attach };
