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
  const root = $('okey'); root.replaceChildren();
  const box = cls => { const d = document.createElement('div'); d.className = cls; root.append(d); return d; };

  const others = box('seats');
  for (const k of [3, 2, 1]) {
    const s = (seat + k) % 4, p = state.players[s], d = document.createElement('div');
    d.className = s === state.turn && full ? 'now' : '';
    d.textContent = p ? `${p.name} (${state.counts[s]})${state.opened[s] ? ' açtı' : ''}` : 'Boş';
    d.append(tileEl(state.top[s])); others.append(d);
  }
  const melds = box('melds');
  state.melds.forEach((m, i) => {
    const d = document.createElement('div'); d.append(...m.tiles.map(tileEl));
    d.onclick = () => { if (mine && picked !== null) send({ add: { tile: picked, meld: i } }); };
    melds.append(d);
  });
  const mid = box('mid');
  const labelled = (text, t, fn) => {
    const d = document.createElement('div'); d.append(tileEl(t), text); d.onclick = fn; mid.append(d);
  };
  labelled('Gösterge', state.show);
  labelled(`Ortadan çek (${state.pile})`, null, () => mine && !state.drawn && send({ draw: 'pile' }));
  labelled('Yandan al', state.top[(seat + 3) % 4], () => mine && !state.drawn && send({ draw: 'left' }));
  labelled('Senin attığın', state.top[seat]);

  const rack = box('rack');
  slots.forEach((id, i) => {
    const t = state.hand.find(x => x.id === id), el = t ? tileEl(t) : document.createElement('i');
    if (!t) el.className = 'slot';
    if (t && id === picked) el.classList.add('up');
    el.onclick = () => {
      if (picked === null) picked = id;
      else { const from = slots.indexOf(picked); [slots[from], slots[i]] = [slots[i], slots[from]]; picked = null; }
      drawOkey();
    };
    rack.append(el);
  });
  const acts = box('acts');
  button(acts, 'Seri diz', () => arrange(state.hint));
  button(acts, 'Çift diz', () => arrange(state.hintPairs));
  button(acts, 'Seri aç', () => send({ open: groupsOnRack() }), mine && state.drawn);
  button(acts, 'Çift aç', () => send({ open: groupsOnRack(2), pairs: true }), mine && state.drawn);
  button(acts, 'Taşı at', () => send({ discard: picked }), mine && state.drawn && picked !== null);
  button(acts, 'Geri bırak', () => send({ undo: true }), mine && state.took !== null);

  const who = s => s === seat ? 'Sen' : state.players[s].name;
  $('msg').textContent = !full ? `Oyuncu bekleniyor (${state.players.length}/4).`
    : state.over ? state.result.scores.map((v, s) => `${who(s)}: ${v}`).join(', ')
    : state.note && mine ? state.note
    : mine ? (state.drawn ? 'Aç, işle ya da taş at.' : 'Taş çek.') : `${state.players[state.turn].name} oynuyor…`;
  if (state.over && !ended) {
    ended = true;
    const w = state.result.winner;
    showEnd(w === null ? 'draw' : w === seat ? 'win' : 'lose');
  } else if (!state.over && ended) { ended = false; closeEnd(); }
}
