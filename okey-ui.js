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
let prev = null, rotated = false;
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
  const seat = Math.max(state.players.findIndex(p => p.id === tg.initDataUnsafe.user.id), 0);
  const full = state.players.length === 4, mine = full && !state.over && state.turn === seat;
  document.body.classList.add('playing');
  $('lobby').hidden = true; document.querySelector('.hero').hidden = true; $('table').hidden = false;
  $('invite').hidden = full; $('bots').hidden = full; $('resign').hidden = true; $('rematch').hidden = !state.over;

  const ids = state.hand.map(t => t.id);
  slots = slots.map(id => ids.includes(id) ? id : null);
  for (const id of ids) if (!slots.includes(id)) slots[slots.indexOf(null)] = id;
  if (!ids.includes(picked)) picked = null;
  const send = m => socket.emit('move', m);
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
    if (k === 3) { el.classList.toggle('take', mine && !state.drawn && !!t); el.onclick = () => mine && !state.drawn && send({ draw: 'left' }); }
    d.append(el);
  };
  player(3, 'left'); player(2, 'north'); player(1, 'right');

  const felt = make(root, 'felt');
  const deck = make(felt, 'deck');
  const pile = keyed(tileEl(null), 'pile'); pile.classList.add('pile'); pile.textContent = state.pile;
  pile.classList.toggle('take', mine && !state.drawn);
  pile.onclick = () => mine && !state.drawn && send({ draw: 'pile' });
  deck.append(pile, tileEl(state.show)); make(deck, 'name', 'Gösterge');
  const melds = make(felt, 'melds');
  state.melds.forEach((m, i) => {
    const d = make(melds, 'meld'); d.append(...m.tiles.map((t, j) => keyed(tileEl(t), 'm' + t.id)));
    d.onclick = () => mine && picked !== null && send({ add: { tile: picked, meld: i } });
  });

  const rack = make(root, 'rack');
  slots.forEach((id, i) => {
    const t = state.hand.find(x => x.id === id), el = t ? keyed(tileEl(t), 'h' + id) : document.createElement('i');
    if (!t) el.className = 'slot';
    if (t && id === picked) el.classList.add('up');
    el.onclick = () => {
      if (picked === null) picked = id;
      else { const from = slots.indexOf(picked); [slots[from], slots[i]] = [slots[i], slots[from]]; picked = null; }
      drawOkey();
    };
    rack.append(el);
  });
  const acts = make(root, 'acts');
  button(acts, 'Seri diz', () => arrange(state.hint));
  button(acts, 'Çift diz', () => arrange(state.hintPairs));
  button(acts, 'Seri aç', () => send({ open: groupsOnRack() }), mine && state.drawn);
  button(acts, 'Çift aç', () => send({ open: groupsOnRack(2), pairs: true }), mine && state.drawn);
  button(acts, 'Taşı at', () => send({ discard: picked }), mine && state.drawn && picked !== null);
  button(acts, 'Geri bırak', () => send({ undo: true }), mine && state.took !== null);

  // animasyonlar: öncekiyle farkı bul
  const el = k => root.querySelector(`[data-k="${k}"]`);
  if (!prev || (prev.state.over && !state.over)) {
    rack.querySelectorAll('[data-k]').forEach((t, i) => fly(rectOf('pile'), t, i * 45));   // dağıtım
  } else if (news) {
    const was = prev.state;
    for (const t of state.hand) if (!was.hand.some(x => x.id === t.id))
      fly(state.pile < was.pile ? old.pile : old['top' + (seat + 3) % 4], el('h' + t.id));
    state.top.forEach((t, s) => {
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
