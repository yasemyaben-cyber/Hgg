let slots = Array(32).fill(null), picked = null;
const COLORS = ['#c0392b', '#1d1d1d', '#1f5fb4', '#d68a00'];
const tileEl = t => {
  const el = document.createElement('i'); el.className = 'tile';
  if (t) { el.textContent = t.f ? '★' : t.n; el.style.color = t.f ? '#2e8b57' : COLORS[t.c]; }
  return el;
};
const button = (parent, text, fn, on = true) => {
  const b = document.createElement('button'); b.textContent = text; b.disabled = !on; b.onclick = fn; parent.append(b);
};
function arrange(groups) {
  const next = Array(32).fill(null); let i = 0;
  const used = new Set(groups.flat());
  for (const g of [...groups, ...state.hand.filter(t => !used.has(t.id)).sort((a, b) => a.c - b.c || a.n - b.n).map(t => [t.id])]) {
    if (i % 16 + g.length > 16) i += 16 - i % 16;
    if (i + g.length > 32) i = next.indexOf(null);
    for (const id of g) { while (next[i] !== null) i++; next[i++] = id; }
    if (g.length > 1 && i % 16) i++;
  }
  slots = next.slice(0, 32); drawOkey();
}
// ıstakada yan yana duran taşlar bir per sayılır
function groupsOnRack(size) {
  const out = []; let run = [];
  slots.forEach((id, i) => {
    if (id !== null) run.push(id);
    if (id === null || i % 16 === 15) { if (size ? run.length === size : run.length > 2) out.push(run); run = []; }
  });
  return out;
}
let prev = null, rotated = false, wantSlot = null, ac, muted = false;
// taş sesleri kodla üretilir; tarayıcı sesi ilk dokunuşta açar
addEventListener('pointerdown', () => {
  const A = window.AudioContext || window.webkitAudioContext;
  if (A) { ac ||= new A(); ac.resume(); }
}, true);
function clack(delay = 0, freq = 2200) {
  if (muted || !ac) return;
  const buf = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length / 8));
  const src = ac.createBufferSource(), band = ac.createBiquadFilter(), gain = ac.createGain();
  src.buffer = buf; band.type = 'bandpass'; band.frequency.value = freq; gain.gain.value = 1.4;
  src.connect(band).connect(gain).connect(ac.destination); src.start(ac.currentTime + delay);
}
function chime(notes) {
  if (muted || !ac) return;
  notes.forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11;
    o.frequency.value = f; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .35);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .4);
  });
}
// ıstakadaki perin puanı (geçersizse 0)
const wildTile = t => !t.f && t.c === state.okey.c && t.n === state.okey.n;
function meldValue(tiles) {
  const L = tiles.length, f = tiles.filter(t => !wildTile(t)).map(t => t.f ? state.okey : t);
  const nums = new Set(f.map(t => t.n)), cols = new Set(f.map(t => t.c));
  if (L < 3 || !f.length) return 0;
  if (L <= 4 && nums.size === 1 && cols.size === f.length) return f[0].n * L;
  if (cols.size === 1 && nums.size === f.length && L <= 13)
    for (let a = 14 - L; a >= 1; a--) if (f.every(t => t.n >= a && t.n < a + L)) return (2 * a + L - 1) * L / 2;
  return 0;
}
const isPairOn = ([a, b]) => wildTile(a) || wildTile(b) ||
  ((a.f ? state.okey : a).c === (b.f ? state.okey : b).c && (a.f ? state.okey : a).n === (b.f ? state.okey : b).n);
function draggable(el, onDrop) {
  el.classList.add('grab');
  el.onpointerdown = e => {
    let ghost;
    const move = ev => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 8) return;
        ghost = el.cloneNode(true); ghost.classList.add('ghost'); if (rotated) ghost.classList.add('r');
        document.body.append(ghost); el.style.opacity = .3; clack(0, 3000);
      }
      ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!ghost) return;
      ghost.remove(); el.style.opacity = '';
      const to = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop]');
      if (ev.type === 'pointerup' && to) { clack(); onDrop(to.dataset.drop); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
}
function banner(text) {
  const b = document.createElement('div'); b.className = 'banner' + (rotated ? ' r' : ''); b.textContent = text;
  document.body.append(b);
  b.animate([{ scale: .2, opacity: 0 }, { scale: 1.15, opacity: 1, offset: .2 }, { scale: 1, opacity: 1, offset: .8 }, { scale: 1.4, opacity: 0 }],
    1600).onfinish = () => b.remove();
}
// deneme masası: sunucu olmadan sürükleme, ses ve animasyon
const tile = (id, c, n) => ({ id, c, n });
function demoOkey() {
  const groups = [[tile(1,0,10), tile(2,0,11), tile(3,0,12), tile(4,0,13)], [tile(5,2,11), tile(6,2,12), tile(7,2,13)], [tile(8,0,9), tile(9,1,9), tile(10,2,9)]];
  const rest = [[1,2],[1,2],[3,5],[3,5],[0,1],[1,7],[2,4],[3,8],[0,6],[1,13],[3,3]].map(([c, n], i) => tile(11 + i, c, n));
  const me = { id: tg.initDataUnsafe.user.id, name: 'Sen' };
  demo = true; prev = null; slots = Array(32).fill(null);
  state = { type: 'okey101', players: [me, ...[1,2,3].map(i => ({ id: -i, name: `Bot ${i}` }))], turn: 0, drawn: true,
    show: tile(90,3,6), okey: { c: 3, n: 7 }, pile: 20, hand: [...groups.flat(), ...rest], counts: [21,21,21,21],
    opened: [null,null,null,null], melds: [], top: [null, null, null, tile(91,1,4)], note: '', took: null,
    hint: groups.map(g => g.map(t => t.id)), hintPairs: [[11,12],[13,14]], over: false, result: null };
  draw();
}
function demoSend(m) {
  const n = structuredClone(state), hand = n.hand;
  if (m.draw && !n.drawn && n.pile) {
    const t = m.draw === 'left' && n.top[3] ? n.top[3] : tile(100 + n.pile, n.pile % 4, 1 + n.pile % 13);
    if (m.draw === 'left') n.top[3] = null; else n.pile--;
    hand.push(t); n.drawn = true;
  } else if (m.discard !== undefined && n.drawn) {
    const i = hand.findIndex(t => t.id === m.discard);
    if (i < 0) return;
    n.top[0] = hand.splice(i, 1)[0]; n.drawn = false;
  } else if (m.open) {
    const gs = m.open.map(g => g.map(id => hand.find(t => t.id === id)));
    const total = gs.reduce((a, g) => a + meldValue(g), 0);
    if (m.pairs ? gs.length < 5 : !gs.every(meldValue) || (!n.opened[0] && total < 101)) n.note = m.pairs ? 'En az 5 çift gerekli.' : `Geçerli en az 101 gerekli (${total}).`;
    else {
      n.opened[0] = m.pairs ? 'cift' : 'seri'; n.note = '';
      n.melds.push(...gs.map(tiles => ({ pair: !!m.pairs, tiles })));
      n.hand = hand.filter(t => !m.open.flat().includes(t.id));
    }
  } else return;
  n.counts[0] = n.hand.length;
  state = n; draw();
}


const AVATARS = ['😎', '🧔', '👩', '👴'];
// ekran döndürülmüşse ekran kaymasını masanın eksenine çevir
function fly(from, el, delay = 0) {
  if (!from || !el) return;
  const to = el.getBoundingClientRect();
  let dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.height / 2 - to.y - to.height / 2;
  if (rotated) [dx, dy] = [dy, -dx];
  el.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.25) rotate(-12deg)`, zIndex: 9 }, { transform: 'none', zIndex: 9 }],
    { duration: 420, delay, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
}
function setRotated(on) {
  rotated = on; document.body.classList.toggle('rot', on);
  if (on && tg.isVersionAtLeast?.('8.0')) tg.requestFullscreen();
  drawOkey();
}
// telefon gerçekten yan çevrilirse ikinci kez döndürme
addEventListener('resize', () => { if (rotated && innerWidth > innerHeight) setRotated(false); });

function drawOkey() {
  tg.disableVerticalSwipes?.();
  const seat = Math.max(state.players.findIndex(p => p.id === tg.initDataUnsafe.user.id), 0);
  const full = state.players.length === 4, mine = full && !state.over && state.turn === seat;
  document.body.classList.add('playing');
  $('lobby').hidden = true; document.querySelector('.hero').hidden = true; $('table').hidden = false;
  $('invite').hidden = full; $('bots').hidden = full; $('resign').hidden = true; $('rematch').hidden = !state.over;

  const ids = state.hand.map(t => t.id);
  slots = slots.map(id => ids.includes(id) ? id : null);
  for (const id of ids) if (!slots.includes(id)) {
    const at = wantSlot !== null && slots[wantSlot] === null ? wantSlot : slots.indexOf(null);
    slots[at] = id; wantSlot = null;
  }
  if (!ids.includes(picked)) picked = null;
  const send = m => demo ? demoSend(m) : socket.emit('move', m);
  const swap = (from, to) => { [slots[from], slots[to]] = [slots[to], slots[from]]; picked = null; drawOkey(); };
  const throwTile = id => { if (mine && state.drawn && id !== null) send({ discard: id }); };
  const pull = source => to => {
    if (mine && !state.drawn && (to === 'r' || to[0] === 's')) { wantSlot = to[0] === 's' ? +to.slice(1) : null; send({ draw: source }); }
  };
  const root = $('okey');
  const rectOf = k => root.querySelector(`[data-k="${k}"]`)?.getBoundingClientRect();
  const news = prev?.state !== state;   // yalnızca sunucudan yeni durum gelince canlandır
  const old = {};
  root.querySelectorAll('[data-k]').forEach(e => old[e.dataset.k] = e.getBoundingClientRect());
  root.replaceChildren();
  const make = (parent, cls, text) => {
    const d = document.createElement('div'); d.className = cls; if (text) d.textContent = text; parent.append(d); return d;
  };
  const keyed = (el, k) => { el.dataset.k = k; return el; };

  const bar = make(root, 'top');
  button(bar, '☰', () => document.querySelector('#table .back').click());
  const who = s => s === seat ? 'Sen' : state.players[s].name;
  make(bar, 'info', !full ? `Oyuncu bekleniyor (${state.players.length}/4)`
    : state.over ? state.result.scores.map((v, s) => `${who(s)}: ${v}`).join(', ')
    : state.note && mine ? state.note
    : mine ? (state.drawn ? 'Aç, işle ya da taş at' : 'Sıra sende, taş çek') : `${state.players[state.turn].name} oynuyor…`);
  if (!full) { button(bar, 'Davet', () => $('invite').click()); button(bar, 'Botlarla doldur', () => $('bots').click()); }
  if (state.over) button(bar, 'Yeni el', () => $('rematch').click());
  button(bar, muted ? '🔇' : '🔊', () => { muted = !muted; drawOkey(); });
  if (demo) button(bar, 'Kazan', () => showEnd('win'));
  if (rotated || innerHeight > innerWidth) button(bar, rotated ? '📱 Dikey' : '🔄 Yatay', () => setRotated(!rotated));

  const player = (k, area) => {
    const s = (seat + k) % 4, p = state.players[s];
    const d = make(root, `who ${area}` + (full && s === state.turn && !state.over ? ' now' : ''));
    keyed(make(d, 'face', p ? AVATARS[s] : '+'), 'face' + s);
    make(d, 'name', p ? p.name : 'Boş');
    make(d, 'count', `${state.counts[s]} taş${state.opened[s] ? ', açtı' : ''}`);
    // soldaki oyuncunun attığı alınabilir
    const t = state.top[s], el = keyed(tileEl(t), 'top' + s);
    if (!t) el.classList.add('empty');
    if (k === 3) { el.classList.toggle('take', mine && !state.drawn && !!t); el.onclick = () => mine && !state.drawn && send({ draw: 'left' }); if (t) draggable(el, pull('left')); }
    d.append(el);
  };
  player(3, 'left'); player(2, 'north'); player(1, 'right');

  const felt = make(root, 'felt');
  const deck = make(felt, 'deck');
  const pile = keyed(tileEl(null), 'pile'); pile.classList.add('pile'); pile.textContent = state.pile;
  pile.classList.toggle('take', mine && !state.drawn);
  pile.onclick = () => mine && !state.drawn && send({ draw: 'pile' });
  draggable(pile, pull('pile'));
  deck.append(pile, tileEl(state.show)); make(deck, 'name', 'Gösterge');
  const zone = make(deck, 'zone' + (mine && state.drawn ? ' ready' : ''), 'Taş at');
  zone.dataset.drop = 'd'; zone.onclick = () => throwTile(picked);
  const melds = make(felt, 'melds');
  state.melds.forEach((m, i) => {
    const d = make(melds, 'meld'); d.dataset.drop = 'm' + i; d.append(...m.tiles.map((t, j) => keyed(tileEl(t), 'm' + t.id)));
    d.onclick = () => mine && picked !== null && send({ add: { tile: picked, meld: i } });
  });

  const rack = make(root, 'rack'); rack.dataset.drop = 'r';
  slots.forEach((id, i) => {
    const t = state.hand.find(x => x.id === id), el = t ? keyed(tileEl(t), 'h' + id) : document.createElement('i');
    if (!t) el.className = 'slot';
    if (t && id === picked) el.classList.add('up');
    el.onclick = () => {
      if (picked === null) picked = id;
      else { const from = slots.indexOf(picked); [slots[from], slots[i]] = [slots[i], slots[from]]; picked = null; }
      drawOkey();
    };
    el.dataset.drop = 's' + i;
    if (t) draggable(el, to => {
      if (to[0] === 's') swap(slots.indexOf(t.id), +to.slice(1));
      else if (to === 'd') throwTile(t.id);
      else if (to[0] === 'm' && mine) send({ add: { tile: t.id, meld: +to.slice(1) } });
    });
    rack.append(el);
  });
  const acts = make(root, 'acts');
  const onRack = size => groupsOnRack(size).map(g => g.map(id => state.hand.find(t => t.id === id)));
  const total = onRack().reduce((a, g) => a + meldValue(g), 0), pairCount = onRack(2).filter(isPairOn).length;
  make(acts, 'score' + (total >= 101 ? ' ok' : ''), state.opened[seat] ? `Açtın (perde ${total})` : `Sayı: ${total} / 101`);
  make(acts, 'score' + (pairCount >= 5 ? ' ok' : ''), `Çift: ${pairCount} / 5`);
  button(acts, 'Seri diz', () => arrange(state.hint));
  button(acts, 'Çift diz', () => arrange(state.hintPairs));
  button(acts, 'Seri aç', () => send({ open: groupsOnRack() }), mine && state.drawn);
  button(acts, 'Çift aç', () => send({ open: groupsOnRack(2), pairs: true }), mine && state.drawn);
  button(acts, 'Geri bırak', () => send({ undo: true }), mine && state.took !== null);

  // animasyonlar: öncekiyle farkı bul
  const el = k => root.querySelector(`[data-k="${k}"]`);
  if (!prev || (prev.state.over && !state.over)) {
    rack.querySelectorAll('[data-k]').forEach((t, i) => { fly(rectOf('pile'), t, i * 45); clack(i * .045); });   // dağıtım
  } else if (news) {
    const was = prev.state;
    for (const t of state.hand) if (!was.hand.some(x => x.id === t.id))
      fly(state.pile < was.pile ? old.pile : old['top' + (seat + 3) % 4], el('h' + t.id));
    if (state.pile < was.pile) clack();
    state.opened.forEach((o, s) => {
      if (!o || was.opened[s]) return;
      banner(`${who(s)} elini açtı!`); chime([523, 659, 784, 1047]);
      tg.HapticFeedback?.notificationOccurred('success');
    });
    state.melds.flatMap(m => m.tiles).filter(t => !was.melds.some(x => x.tiles.some(y => y.id === t.id)))
      .forEach((t, i) => clack(.3 + i * .08));
    if (state.turn !== was.turn && mine) chime([880, 1175]);
    state.top.forEach((t, s) => {
      if (t && state.counts[s] < was.counts[s] && t.id !== was.top[s]?.id) clack(.38, 1500);
      if (t && state.counts[s] < was.counts[s] && t.id !== was.top[s]?.id)
        fly(s === seat ? old['h' + t.id] : old['face' + s], el('top' + s));
      else if (s !== seat && state.counts[s] > was.counts[s]) fly(old.pile, el('face' + s));
    });
    state.melds.forEach(m => m.tiles.forEach((t, j) => {
      if (!was.melds.some(x => x.tiles.some(y => y.id === t.id)))
        fly(old['h' + t.id] || old['face' + was.turn], el('m' + t.id), j * 70);
    }));
    if (state.turn !== was.turn && mine) tg.HapticFeedback?.impactOccurred('medium');
  }
  prev = { state };

  if (state.over && !ended) {
    ended = true;
    const w = state.result.winner;
    endTimer = setTimeout(() => showEnd(w === null ? 'draw' : w === seat ? 'win' : 'lose'), 900);
  } else if (!state.over && ended) { ended = false; closeEnd(); }
}
