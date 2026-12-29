const express = require('express');
const http = require('http');
const crypto = require('crypto');
const { Server } = require('socket.io');
const chess = require('./chess-game');
const kahve = require('./kahve-game');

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
  owner: isOwner(verify(String(req.query.init || ''))?.id) }));
const isOwner = id => !!process.env.OWNER_ID && String(id) === process.env.OWNER_ID.trim();
app.get('/kahve-ui.js', (req, res) => res.sendFile(__dirname + '/kahve-ui.js'));
app.get('/', (req, res) => res.sendFile(__dirname + '/index.html'));
const server = http.createServer(app);
const io = new Server(server);
const games = { satranc: chess, kahve };   // yeni oyunlar buraya eklenir
const rooms = new Map();
const ludo = require('./ludo-server');
let botName = '';

// Profil istatistikleri: Railway Volume bağlıysa orada kalıcı olur
const fs = require('fs');
const FILE = `${process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname}/stats.json`;
let stats = {};
try { stats = JSON.parse(fs.readFileSync(FILE)); }
catch (e) { if (e.code !== 'ENOENT') { console.error('stats.json okunamadı:', e.message); process.exit(1); } }
const statsOf = id => stats[id] || { win: 0, lose: 0, draw: 0 };

function record(room, result) {
  room.players.forEach((p, seat) => {
    const s = stats[p.id] = statsOf(p.id);
    s[result.winner === null ? 'draw' : result.winner === seat ? 'win' : 'lose']++;
  });
  fs.writeFile(FILE, JSON.stringify(stats), e => e && console.error(e.message));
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
  record({ players: r.players.map(p => ({ id: p.uid })) }, { winner }), isOwner);

io.use((socket, next) => {
  const user = verify(socket.handshake.auth.initData || '');
  if (!user) return next(new Error('auth'));
  socket.user = { id: user.id, name: user.first_name };
  next();
});

const host = room => room.players.find(p => !p.bot);
const freeChar = room => {
  const free = [0, 1, 2, 3, 4, 5].filter(c => !room.players.some(p => p.char === c));
  return free[crypto.randomInt(free.length)];
};
const online = (room, id) => [...(io.sockets.adapter.rooms.get(room.code) || [])]
  .some(s => io.sockets.sockets.get(s).user.id === id);
// başlamamış odadan çıkan koltuğunu bırakır
function quit(code, id) {
  const room = rooms.get(code);
  if (!room || room.type !== 'kahve' || room.started || online(room, id)) return;
  room.players = room.players.filter(p => p.id !== id);
  if (host(room)) broadcast(room); else rooms.delete(code);
}

function broadcast(room) {
  room.touched = Date.now();
  if (room.type === 'kahve' && !room.started) {   // başlamadan kimse kart görmez
    io.to(room.code).emit('state', { code: room.code, type: room.type, waiting: true, players: room.players,
      host: host(room)?.id, link: `https://t.me/${botName}?start=${room.code}` });
    return;
  }
  const game = games[room.type];
  const view = game.view(room.state, room.resigned);
  // açılış animasyonu bitmeden botlar oynamasın
  if (room.state.reveal && room.state.reveal.id !== room.shown) { room.shown = room.state.reveal.id; room.wait = Date.now() + 6500; }
  // botlu oyunlar istatistiğe yazılmaz
  if (view.over && !room.recorded && !room.players.some(p => p.bot)) {
    room.recorded = true;
    record(room, view.result);
  }
  // herkes yalnızca kendi elini görür
  for (const id of io.sockets.adapter.rooms.get(room.code) || []) {
    const sock = io.sockets.sockets.get(id);
    const seat = room.players.findIndex(p => p.id === sock.user.id);
    sock.emit('state', {
      code: room.code,
      link: `https://t.me/${botName}?start=${room.code}`,
      players: room.players,
      type: room.type,
      ...game.view(room.state, room.resigned, seat)
    });
  }
  if (!view.over && room.players[room.state.turn]?.bot && !room.timer)
    room.timer = setTimeout(() => {
      room.timer = null;
      try { game.botPlay(room.state); broadcast(room); }
      catch (e) { console.error('bot:', e); }
    }, Math.max(1500, (room.wait || 0) - Date.now()));
}

io.on('connection', socket => {
  const me = socket.user;
  const current = () => rooms.get(socket.roomCode);

  function enter(room) {
    if (!room.players.some(p => p.id === me.id)) {
      if (room.started || room.players.length >= games[room.type].seats)
        return socket.emit('problem', 'Bu masa dolu ya da oyun başlamış.');
      room.players.push({ ...me, char: freeChar(room) });
    }
    if (socket.roomCode) socket.leave(socket.roomCode);
    socket.roomCode = room.code;
    socket.join(room.code);
    broadcast(room);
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
    if (seat < 0 || (room.type === 'kahve' ? !room.started : room.players.length < 2)) return;
    if (games[room.type].move(room.state, seat, move) || room.state.note) broadcast(room);
  });

  socket.on('profile', reply => typeof reply === 'function' && reply(statsOf(me.id)));
  socket.on('leave', () => { const code = socket.roomCode; socket.leave(code); socket.roomCode = null; quit(code, me.id); });

  socket.on('start', () => {
    const room = current();
    if (!room || room.type !== 'kahve' || room.started || host(room)?.id !== me.id || room.players.length < 3) return;
    room.state = games.kahve.create(room.players.length);
    room.started = true; room.wait = Date.now() + 6000;
    broadcast(room);
  });
  socket.on('rooms', reply => typeof reply === 'function' && reply([...rooms.values()]
    .filter(r => r.type === 'kahve' && !r.started && r.players.length < 4 && online(r, host(r)?.id))
    .slice(-20).map(r => ({ code: r.code, host: host(r).name, count: r.players.length }))));
  socket.on('disconnect', () => { const code = socket.roomCode; setTimeout(() => quit(code, me.id), 60000); });

  socket.on('bots', () => {
    const room = current();
    if (!room || room.type !== 'kahve' || room.started || host(room)?.id !== me.id || room.players.length >= 4) return;
    const n = room.players.filter(p => p.bot).length + 1;
    room.players.push({ id: `bot${n}`, name: `Bot ${n}`, bot: true, char: freeChar(room) });
    broadcast(room);
  });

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
    room.wait = Date.now() + 6000;
    delete room.resigned;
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
        if (!m.text?.startsWith('/start')) continue;
        const code = m.text.split(' ')[1];
        const url = !code ? URL_
          : code.startsWith('ludo_') ? `${URL_}/ludo?room=${encodeURIComponent(code.slice(5))}`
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
