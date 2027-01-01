const express = require('express');
const http = require('http');
const crypto = require('crypto');
const { Server } = require('socket.io');
const chess = require('./chess-game');
const ciz = require('./ciz-server');
const renk = require('./renk-server');
const { tagOf, command } = require('./tags');

const TOKEN = process.env.BOT_TOKEN;
const URL_ = process.env.PUBLIC_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN && `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`);
if (!TOKEN || !URL_) {
  console.error('BOT_TOKEN ve PUBLIC_URL (veya Railway domain) gerekli.');
  process.exit(1);
}

const app = express();
app.get('/ludo', (req, res) => res.sendFile(__dirname + '/ludo.html'));
app.get('/config', (req, res) => res.json({ bot: botName, app: '',
  owner: isOwner(verify(String(req.query.init || ''))?.id),
  tag: tagOf(verify(String(req.query.init || ''))?.id) }));
const isOwner = id => (process.env.OWNER_ID || '').split(/[\s,;]+/).includes(String(id));   // birden fazla ID: 111,222
app.get('/ciz', (req, res) => res.sendFile(__dirname + '/ciz.html'));
app.get('/renk', (req, res) => res.sendFile(__dirname + '/renk.html'));
app.get('/', (req, res) => res.sendFile(__dirname + '/index.html'));
const server = http.createServer(app);
const io = new Server(server);
const games = { satranc: chess };   // yeni oyunlar buraya eklenir
const rooms = new Map();
const ludo = require('./ludo-server');
let botName = '';

// Profil istatistikleri: Railway Volume bağlıysa orada kalıcı olur
const fs = require('fs');
const FILE = `${process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname}/stats.json`;
let stats = {};
try { stats = JSON.parse(fs.readFileSync(FILE)); }
catch (e) { if (e.code !== 'ENOENT') { console.error('stats.json okunamadı:', e.message); process.exit(1); } }
const empty = () => ({ win: 0, lose: 0, draw: 0 });
// üstteki sayılar toplam, games içindekiler oyun bazında
const statsOf = id => stats[id] || { ...empty(), games: {} };

function record(game, room, result) {
  room.players.forEach((p, seat) => {
    const s = stats[p.id] = statsOf(p.id);
    const key = result.winner === null ? 'draw' : result.winner === seat ? 'win' : 'lose';
    s[key]++;
    s.games ||= {};   // eski kayıtlarda yok
    (s.games[game] ||= empty())[key]++;
  });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(stats));
  fs.renameSync(FILE + '.tmp', FILE);
}

// Telegram initData imza kontrolü
function verify(initData) {
  const p = new URLSearchParams(initData);
  const hash = p.get('hash') || '';
  p.delete('hash');
  const data = [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const sign = crypto.createHmac('sha256', key).update(data).digest('hex');
  if (sign.length !== hash.length ||
      !crypto.timingSafeEqual(Buffer.from(sign), Buffer.from(hash))) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date')) > 86400) return null;
  return JSON.parse(p.get('user') || 'null');
}

ludo.attach(server, verify, (r, winner) =>
  record('ludo', { players: r.players.map(p => ({ id: p.uid })) }, { winner }), isOwner, tagOf);
ciz.attach(io, verify, (players, winner) => record('ciz', { players }, { winner }), () => botName, tagOf);
renk.attach(io, verify, (players, winner) => record('renk', { players }, { winner }), () => botName, tagOf);

io.use((socket, next) => {
  const user = verify(socket.handshake.auth.initData || '');
  if (!user) return next(new Error('auth'));
  socket.user = { id: user.id, name: user.first_name };
  next();
});

function broadcast(room) {
  room.touched = Date.now();
  const game = games[room.type];
  const view = game.view(room.state, room.resigned);
  if (room.timeout && view.result) view.result.why = 'Rakip 1 dakika içinde dönmedi';
  if (view.over && !room.recorded) {
    room.recorded = true;
    record(room.type, room, view.result);
  }
  for (const id of io.sockets.adapter.rooms.get(room.code) || []) {
    const sock = io.sockets.sockets.get(id);
    const seat = room.players.findIndex(p => p.id === sock.user.id);
    sock.emit('state', {
      code: room.code,
      link: `https://t.me/${botName}?start=${room.code}`,
      players: room.players,
      type: room.type,
      ...game.view(room.state, room.resigned, seat),
      ...(room.timeout && { result: view.result }),
      away: [...(room.gone?.keys() || [])].filter(id => id !== sock.user.id).length > 0
    });
  }
}

io.on('connection', socket => {
  const me = socket.user;
  const current = () => rooms.get(socket.roomCode);

  const present = (room, id) => [...(io.sockets.adapter.rooms.get(room.code) || [])].some(s => io.sockets.sockets.get(s).user.id === id);
  // oyun sürerken çıkanın 60 sn süresi var
  function gone(room) {
    if (!room || room.type !== 'satranc' || room.players.length < 2 || present(room, me.id)) return;
    const seat = room.players.findIndex(p => p.id === me.id);
    room.gone ||= new Map();
    if (seat < 0 || room.gone.has(me.id) || games.satranc.view(room.state, room.resigned).over) return;
    room.gone.set(me.id, setTimeout(() => {
      room.gone.delete(me.id);
      if (games.satranc.view(room.state, room.resigned).over) return;
      room.resigned = room.players.findIndex(p => p.id === me.id);
      room.timeout = true;
      broadcast(room);
    }, 60000));
    broadcast(room);
  }
  socket.on('disconnect', () => gone(current()));
  socket.on('tables', reply => typeof reply === 'function' && reply([...rooms.values()]
    .filter(r => r.type === 'satranc' && r.players.length === 1 && r.players[0].id !== me.id && present(r, r.players[0].id))
    .slice(0, 20).map(r => ({ code: r.code, name: r.players[0].name }))));

  function enter(room) {
    if (!room.players.some(p => p.id === me.id)) {
      if (room.players.length >= games[room.type].seats)
        return socket.emit('problem', 'Bu masa dolu ya da oyun başlamış.');
      room.players.push({ ...me });
    }
    if (socket.roomCode) socket.leave(socket.roomCode);
    socket.roomCode = room.code;
    socket.join(room.code);
    clearTimeout(room.gone?.get(me.id)); room.gone?.delete(me.id);
    broadcast(room);
    if (!(Date.now() - room.greeted < 60000) && require('./tags').isOwner(me.id)) { room.greeted = Date.now(); io.to(room.code).emit('vip'); }
  }

  socket.on('create', type => {
    if (!Object.hasOwn(games, type)) return;
    const code = crypto.randomBytes(4).toString('hex');
    const room = { code, type, players: [], state: games[type].create() };
    rooms.set(code, room);
    enter(room);
  });

  socket.on('join', code => {
    const room = rooms.get(String(code));
    if (room) enter(room);
    else socket.emit('problem', 'Masa bulunamadı. Yeni bir masa kur.');
  });

  socket.on('move', move => {
    const room = current();
    if (!room || room.resigned !== undefined) return;
    const seat = room.players.findIndex(p => p.id === me.id);
    if (seat < 0 || room.players.length < 2) return;
    if (games[room.type].move(room.state, seat, move) || room.state.note) broadcast(room);
  });

  socket.on('profile', reply => typeof reply === 'function' && reply(statsOf(me.id)));
  socket.on('leave', () => { const room = current(); socket.leave(socket.roomCode); socket.roomCode = null; gone(room); });

  socket.on('resign', () => {
    const room = current();
    if (!room || room.type !== 'satranc' || room.players.length < 2 || room.resigned !== undefined) return;
    if (games[room.type].view(room.state).over) return;
    room.resigned = room.players.findIndex(p => p.id === me.id);
    broadcast(room);
  });

  socket.on('rematch', () => {
    const room = current();
    if (!room || !games[room.type].view(room.state, room.resigned).over) return;
    room.state = games[room.type].create(room.players.length);
    delete room.resigned;
    delete room.timeout;
    delete room.recorded;
    room.players.reverse();   // renkler değişir
    broadcast(room);
  });
});

setInterval(() => {
  for (const [code, r] of rooms)
    if (Date.now() - r.touched > 6 * 3600e3) rooms.delete(code);
}, 600e3);

// Bot (long polling)
async function tg(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.description);
  return json.result;
}

async function bot() {
  let offset = 0;
  while (!botName) {
    try {
      botName = (await tg('getMe')).username;
      await tg('deleteWebhook');
    } catch (e) {
      console.error(e.message);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  for (;;) {
    try {
      for (const u of await tg('getUpdates', { offset, timeout: 30 })) {
        offset = u.update_id + 1;
        const m = u.message;
        if (m?.chat.type !== 'private') continue;
        if (m.text === '/id') { await tg('sendMessage', { chat_id: m.chat.id, text: String(m.from.id) }); continue; }
        const answer = m.text?.startsWith('/tag') ? command(m.from.id, m.text) : null;
        if (answer) { await tg('sendMessage', { chat_id: m.chat.id, text: answer }); continue; }
        if (!m.text?.startsWith('/start')) continue;
        const code = m.text.split(' ')[1];
        const url = !code ? URL_
          : code.startsWith('ludo_') ? `${URL_}/ludo?room=${encodeURIComponent(code.slice(5))}`
          : code.startsWith('ciz_') ? `${URL_}/ciz?room=${encodeURIComponent(code.slice(4))}`
          : code.startsWith('renk_') ? `${URL_}/renk?room=${encodeURIComponent(code.slice(5))}`
          : `${URL_}/?room=${encodeURIComponent(code)}`;
        await tg('sendMessage', {
          chat_id: m.chat.id,
          text: code ? 'Bir masaya davet edildin.' : 'Oyun salonuna hoş geldin.',
          reply_markup: { inline_keyboard: [[{ text: code ? 'Masaya otur' : 'Oyunları aç', web_app: { url } }]] }
        });
      }
    } catch (e) {
      console.error(e.message);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

server.listen(process.env.PORT || 3000, () => bot());
