// Çiz ve tahmin et (Gartic.io tarzı): socket.io /ciz alanı
const crypto = require('crypto');
const WORDS = `elma armut muz çilek karpuz kedi köpek aslan fil zürafa balık kuş yılan tavşan kaplumbağa kelebek arı örümcek penguen timsah
ev okul hastane cami köprü kale çadır apartman masa sandalye yatak dolap ayna lamba saat telefon bilgisayar televizyon buzdolabı
araba otobüs tren uçak gemi bisiklet helikopter roket traktör güneş ay yıldız bulut yağmur kar şimşek gökkuşağı ağaç çiçek dağ deniz ada volkan
göz kulak burun el ayak diş saç kalp şemsiye gözlük şapka ayakkabı çanta anahtar kilit makas kalem kitap balon uçurtma top
gitar davul piyano keman pasta dondurma pizza hamburger simit çay kahve ekmek peynir yumurta doktor polis itfaiyeci aşçı korsan robot hayalet`.split(/\s+/);
const PICK = 15, DRAW = 80, SHOW = 5;
// link yasağı: adres, t.me, "site . com", "site nokta com"
const LINK = /(https?|tg):\/\/|www\.|(t|telegram)\s*\.\s*me\b|[\p{L}\d-]{2,}(\s*(\[\.\]|\(\.\))\s*|\.|\s+\.\s*|\s+nokta\s+)(com|net|org|info|io|gg|xyz|me|co|tr|ru|app|dev|site|online|shop|link|ly|tv|cc|biz|club|top|live)(?![\p{L}\d])/iu;
const hasLink = t => LINK.test(t.normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF]/g, ''));
// izin verilen oda ayarları (ilk değer varsayılan değil, d alanı varsayılan)
const LIST = { mode: ['round', 'score'], max: [4, 6, 10, 20, 30], access: ['invite', 'public'] };
// elle yazılan sayılar sınırlar içine çekilir: [en az, en çok, varsayılan]
const NUMBER = { rounds: [1, 200, 10], target: [10, 1000, 100] };
const settings = raw => Object.fromEntries([
  ...Object.entries(LIST).map(([k, list]) => [k, list.includes(raw?.[k]) ? raw[k] : k === 'max' ? 30 : list[0]]),
  ...Object.entries(NUMBER).map(([k, [min, max, d]]) => [k, Number(raw?.[k]) ? Math.min(max, Math.max(min, Math.round(Number(raw[k])))) : d])
]);
// bilme sırasına göre puan: 1. 5, 2. 4, 3. 3 ...
const POINTS = [5, 4, 3, 3, 2, 2, 2, 1, 1];
// çizen bilenlerden az alır: herkes bilirse 3, bir kısmı bilirse o oranda (yarımlı)
const drawerShare = (n, all) => Math.round(6 * Math.min(n, all) / all) / 2;
const info = o => `${o.mode === 'round' ? 'toplam ' + o.rounds + ' el' : o.target + ' puana kadar'}, en fazla ${o.max} kişi, ${o.access === 'public' ? 'herkese açık' : 'sadece davet'}`;
const lower = t => t.toLocaleLowerCase('tr').trim();
const distance1 = (a, b) => {   // tek harf farkı mı
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};

function attach(io, verify, onWin, botName, tagOf) {
  const nsp = io.of('/ciz'), rooms = new Map();
  nsp.use((s, next) => {
    const u = verify(s.handshake.auth.initData || '');
    if (!u) return next(new Error('auth'));
    s.user = { id: u.id, name: String(u.first_name || 'Oyuncu').slice(0, 20) };
    if (hasLink(s.user.name)) s.user.name = 'Oyuncu';
    next();
  });

  const online = r => r.players.filter(p => p.on);
  const say = (r, text, kind = 'info', to = r.code, tag = null) => nsp.to(to).emit('chat', { text, kind, tag });
  function send(r) {
    r.touched = Date.now();
    for (const p of online(r)) {
      const drawer = r.drawer === p.id, knows = drawer || r.guessed.has(p.id) || r.phase === 'reveal';
      nsp.to(p.sid).emit('state', {
        code: r.code, link: `https://t.me/${botName()}?start=ciz_${r.code}`, phase: r.phase,
        you: p.id, host: online(r)[0]?.id, drawer: r.drawer, turn: r.turns, mode: r.opt.mode, rounds: r.opt.rounds, target: r.opt.target, max: r.opt.max, info: info(r.opt),
        left: Math.max(0, Math.ceil((r.ends - Date.now()) / 1000)),
        word: !r.word ? '' : knows ? r.word : [...r.word].map((c, i) => r.hints.has(i) ? c : '_').join(' '),
        choices: drawer && r.phase === 'pick' ? r.choices : [],
        players: r.players.map(q => ({ id: q.id, name: q.name, score: q.score, on: q.on, ok: r.guessed.has(q.id), tag: tagOf(q.id) }))
      });
    }
  }
  const stop = r => { clearTimeout(r.timer); clearInterval(r.hinter); };
  function after(r, sec, fn) { stop(r); r.ends = Date.now() + sec * 1000; r.timer = setTimeout(fn, sec * 1000); }

  function turn(r) {
    r.guessed.clear(); r.hints.clear(); r.word = ''; r.strokes = [];
    nsp.to(r.code).emit('redraw', []);
    if (online(r).length < 2) return finish(r);
    if (r.opt.mode === 'score' && r.players.some(p => p.score >= r.opt.target)) return finish(r);
    if (r.opt.mode === 'round' && r.turns >= r.opt.rounds) return finish(r);
    if (r.used.size > WORDS.length - 3) r.used.clear();
    let p;
    while (!(p = r.players.find(q => q.id === r.queue[0] && q.on))) {
      if (r.queue.length) { r.queue.shift(); continue; }
      r.round++; r.queue = online(r).map(q => q.id);
    }
    r.queue.shift();
    r.drawer = p.id; r.phase = 'pick'; r.turns++;
    r.choices = [];
    while (r.choices.length < 3) {
      const w = WORDS[crypto.randomInt(WORDS.length)];
      if (!r.used.has(w) && !r.choices.includes(w)) r.choices.push(w);
    }
    after(r, PICK, () => draw(r, r.choices[0]));
    send(r);
  }
  function draw(r, word) {
    r.phase = 'draw'; r.word = word; r.used.add(word);
    after(r, DRAW, () => reveal(r, 'Süre doldu.'));
    r.hinter = setInterval(() => {   // en fazla harflerin yarısı açılır
      if (r.hints.size >= Math.floor(word.length / 2)) return;
      let i; do i = crypto.randomInt(word.length); while (r.hints.has(i));
      r.hints.add(i); send(r);
    }, DRAW * 250);
    send(r);
  }
  function reveal(r, why) {
    r.phase = 'reveal';
    say(r, `${why} Kelime: ${r.word}`);
    after(r, SHOW, () => turn(r));
    send(r);
  }
  function finish(r) {
    stop(r); r.phase = 'over'; r.drawer = null; r.word = ''; r.ends = 0;
    const best = Math.max(...r.players.map(p => p.score));
    const winner = r.players.findIndex(p => p.score === best);
    const tie = r.players.filter(p => p.score === best).length > 1;
    if (best > 0) onWin(r.players, tie ? null : winner);
    send(r);
  }
  const allGuessed = r => online(r).every(p => p.id === r.drawer || r.guessed.has(p.id));

  nsp.on('connection', s => {
    const me = s.user;
    let r;
    const player = () => r?.players.find(p => p.id === me.id && p.sid === s.id);

    s.on('create', raw => {
      if (r) return;
      const room = { code: crypto.randomBytes(4).toString('hex'), opt: settings(raw), players: [], phase: 'lobby', drawer: null,
        round: 0, turns: 0, queue: [], word: '', choices: [], strokes: [], guessed: new Set(), hints: new Set(), used: new Set(), ends: 0 };
      enter(room);
    });
    s.on('rooms', reply => typeof reply === 'function' && reply([...rooms.values()]
      .filter(x => x.opt.access === 'public' && online(x).length && x.players.length < x.opt.max)
      .slice(-30).map(x => ({ code: x.code, host: online(x)[0].name, count: online(x).length, max: x.opt.max,
        playing: ['pick', 'draw', 'reveal'].includes(x.phase), info: info(x.opt) }))));
    s.on('enter', code => {
      if (r) return;
      const room = rooms.get(String(code));
      if (!room) return s.emit('problem', 'Oda bulunamadı ya da kapanmış.');
      enter(room);
    });
    function enter(room) {
      let p = room.players.find(q => q.id === me.id);
      if (!p) {
        if (room.players.length >= room.opt.max) return s.emit('problem', 'Oda dolu.');
        room.players.push(p = { id: me.id, name: me.name, score: 0 });
        if (room.round && room.phase !== 'over') room.queue.push(me.id);   // sonradan katılan da çizer
        say(room, `${p.name} odaya katıldı.`, 'info', room.code);
      }
      Object.assign(p, { sid: s.id, on: true });
      r = room; rooms.set(r.code, r);
      s.join(r.code);
      s.emit('redraw', r.strokes);
      send(r);
      if (!(Date.now() - r.greeted < 60000) && require('./tags').isOwner(me.id)) { r.greeted = Date.now(); s.nsp.to(r.code).emit('vip'); }
    }

    s.on('start', () => {
      if (!player() || !['lobby', 'over'].includes(r.phase) || online(r)[0]?.id !== me.id || online(r).length < 2) return;
      r.players = online(r);
      r.players.forEach(p => p.score = 0);
      r.used.clear(); r.round = 1; r.turns = 0; r.queue = r.players.map(p => p.id);
      turn(r);
    });
    s.on('pick', i => { if (player() && r.phase === 'pick' && r.drawer === me.id && r.choices[i]) draw(r, r.choices[i]); });

    // sıra bir sonrakine geçer, el sayısı harcanmaz
    s.on('pass', () => {
      if (!player() || r.phase !== 'pick' || r.drawer !== me.id) return;
      say(r, `${me.name} çizmek istemedi.`, 'info', r.code);
      r.turns--; turn(r);
    });

    // çizgi: [x1,y1,x2,y2,renk,kalınlık,hareketNo], koordinatlar 0..1
    s.on('line', l => {
      if (!player() || r.phase !== 'draw' || r.drawer !== me.id || r.strokes.length >= 6000) return;
      if (!Array.isArray(l) || l.length !== 7 || ![0, 1, 2, 3, 5, 6].every(i => Number.isFinite(l[i]))
        || !/^#[0-9a-f]{6}$/i.test(l[4])) return;
      r.strokes.push(l);
      s.to(r.code).emit('line', l);
    });
    const redraw = () => nsp.to(r.code).emit('redraw', r.strokes);
    s.on('undo', () => {
      if (!player() || r.phase !== 'draw' || r.drawer !== me.id || !r.strokes.length) return;
      const n = r.strokes.at(-1)[6];
      r.strokes = r.strokes.filter(l => l[6] !== n); redraw();
    });
    s.on('clear', () => { if (player() && r.phase === 'draw' && r.drawer === me.id) { r.strokes = []; redraw(); } });

    s.on('skip', () => { if (player() && r.phase === 'draw' && r.drawer === me.id) reveal(r, 'Çizen pas geçti.'); });

    s.on('chat', raw => {
      const p = player(), text = String(raw || '').trim().slice(0, 60);
      if (!p || !text || Date.now() - (p.last || 0) < 500) return;
      p.last = Date.now();
      if (hasLink(String(raw))) return say(r, 'Link paylaşmak yasak, mesajın silindi.', 'close', s.id);
      if (r.phase !== 'lobby' && r.phase !== 'over' && r.phase !== 'reveal' && p.id === r.drawer)
        return say(r, 'Çizen kişi tur bitene kadar yazamaz.', 'info', s.id);
      if (r.phase === 'draw') {
        const guess = lower(text), knows = r.guessed.has(p.id);
        // kelimeyi bilenler sohbet edebilir ama kelimeyi yazamaz
        if (knows && guess.includes(r.word)) return say(r, 'Kelimeyi sohbette yazamazsın.', 'info', s.id);
        if (!knows && guess === r.word) {
          const guessers = online(r).filter(q => q.id !== r.drawer).length;
          const points = POINTS[r.guessed.size] ?? 1, before = r.guessed.size;
          r.guessed.add(p.id);
          p.score += points;
          const d = r.players.find(q => q.id === r.drawer);
          if (d) d.score += drawerShare(before + 1, Math.max(1, guessers)) - drawerShare(before, Math.max(1, guessers));
          say(r, `${p.name} doğru bildi! +${points}`, 'good');
          say(r, '🔒 Tur bitene kadar yazdıklarını yalnızca bilenler ve çizen görür.', 'secret', s.id);
          return allGuessed(r) ? reveal(r, 'Herkes bildi.') : send(r);
        }
        if (!knows && distance1(guess, r.word)) return say(r, `“${text}” çok yakın!`, 'close', s.id);
      }
      if (r.phase === 'draw' && lower(text).includes(r.word)) return say(r, 'Kelimeyi cümle içinde yazma.', 'info', s.id);
      // kelimeyi bilenin mesajı tur bitene kadar bilmeyenlere gitmez
      if (r.phase === 'draw' && r.guessed.has(p.id)) {
        const insiders = online(r).filter(q => q.id === r.drawer || r.guessed.has(q.id)).map(q => q.sid);
        return say(r, `🔒 ${p.name}: ${text}`, 'secret', insiders, tagOf(p.id));
      }
      say(r, `${p.name}: ${text}`, 'msg', r.code, tagOf(p.id));
    });

    s.on('disconnect', () => {
      const p = player();
      if (!p) return;
      p.on = false;
      if (r.phase === 'lobby') r.players = r.players.filter(q => q !== p);
      if (['pick', 'draw', 'reveal'].includes(r.phase) && online(r).length < 2) return finish(r);
      if (r.phase === 'pick' && r.drawer === me.id) return turn(r);
      if (r.phase === 'draw' && r.drawer === me.id) return reveal(r, 'Çizen ayrıldı.');
      if (r.phase === 'draw' && allGuessed(r)) return reveal(r, 'Herkes bildi.');
      send(r);
    });
  });

  setInterval(() => {
    for (const [code, r] of rooms)
      if (!online(r).length && Date.now() - r.touched > 600e3) { stop(r); rooms.delete(code); }
  }, 60e3).unref();
}
module.exports = { attach, hasLink };
