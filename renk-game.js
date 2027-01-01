// Renk Kapmaca: renk ve sayı eşleştirme kart oyunu (2-10 kişi). Yalnızca kurallar.
const { randomInt } = require('crypto');
// kart: {id, c: 'r'|'y'|'g'|'b'|null, v: '0'..'9'|'skip'|'rev'|'d2'|'wild'|'d4'}
const COLORS = ['r', 'y', 'g', 'b'];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function makeDeck() {
  const d = [], add = (c, v) => d.push({ id: d.length, c, v });
  for (const c of COLORS) {
    add(c, '0');
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', 'd2']) { add(c, v); add(c, v); }
  }
  for (let i = 0; i < 4; i++) { add(null, 'wild'); add(null, 'd4'); }
  return shuffle(d);
}
function create(ids) {
  const deck = makeDeck();
  const hands = new Map(ids.map(id => [id, deck.splice(0, 7)]));
  // ilk açılan kart her zaman sayı kartıdır
  const first = deck.splice(deck.findIndex(k => /^\d$/.test(k.v)), 1)[0];
  return { order: ids.slice(), hands, deck, pile: [first], color: first.c, turn: ids[randomInt(ids.length)],
    dir: 1, drawn: null, said: new Set(), exposed: null, winner: null, event: null, seq: 0 };
}
const top = g => g.pile[g.pile.length - 1];
const seatAfter = (g, id, steps = 1) => {
  const n = g.order.length;
  return g.order[((g.order.indexOf(id) + g.dir * steps) % n + n) % n];
};
const note = (g, type, by, extra) => { g.event = { seq: ++g.seq, type, by, ...extra }; };

// +4 yalnızca elde geçerli renkten kart yoksa atılabilir
function playable(g, id, k) {
  if (k.v === 'd4') return !g.hands.get(id).some(x => x.c === g.color);
  return k.v === 'wild' || k.c === g.color || k.v === top(g).v;
}
function take(g, id, n) {
  let got = 0;
  for (; got < n; got++) {
    if (!g.deck.length) g.deck = shuffle(g.pile.splice(0, g.pile.length - 1));
    if (!g.deck.length) break;
    g.hands.get(id).push(g.deck.pop());
  }
  if (g.hands.get(id).length > 1) g.said.delete(id);
  return got;
}
function advance(g, steps = 1) { g.turn = seatAfter(g, g.turn, steps); g.drawn = null; }

function play(g, id, cardId, color) {
  if (g.winner !== null || g.turn !== id) return false;
  const hand = g.hands.get(id), k = hand.find(x => x.id === cardId);
  if (!k || (g.drawn !== null && g.drawn !== cardId) || !playable(g, id, k)) return false;
  if (!k.c && !COLORS.includes(color)) return false;
  g.exposed = null;
  hand.splice(hand.indexOf(k), 1);
  g.pile.push(k);
  g.color = k.c || color;
  if (!hand.length) { g.winner = id; note(g, 'win', id); return true; }
  if (hand.length === 1 && !g.said.has(id)) g.exposed = id;   // "TEK" demeyi unuttu
  let steps = 1, victim = null;
  if (k.v === 'rev') { g.dir *= -1; if (g.order.length === 2) steps = 2; }
  if (k.v === 'skip') steps = 2;
  if (k.v === 'd2' || k.v === 'd4') {
    victim = seatAfter(g, id);
    take(g, victim, k.v === 'd2' ? 2 : 4);
    steps = 2;
  }
  note(g, k.v, id, { victim });
  advance(g, steps);
  return true;
}
// kart çek: çekilen oynanabiliyorsa sıra bekler, yoksa geçer
function draw(g, id) {
  if (g.winner !== null || g.turn !== id || g.drawn !== null) return false;
  g.exposed = null;
  const got = take(g, id, 1), k = got && g.hands.get(id).at(-1);
  note(g, 'draw', id);
  if (k && playable(g, id, k)) g.drawn = k.id; else advance(g);
  return true;
}
function pass(g, id) {
  if (g.winner !== null || g.turn !== id || g.drawn === null) return false;
  note(g, 'pass', id);
  advance(g);
  return true;
}
// "TEK!": sırası gelen 2 kartla önceden ya da tek kart kalınca sonradan söyler
function say(g, id) {
  const n = g.hands.get(id)?.length;
  if (g.winner !== null || g.said.has(id) || !(n === 1 || (n === 2 && g.turn === id))) return false;
  g.said.add(id);
  if (g.exposed === id) g.exposed = null;
  note(g, 'tek', id);
  return true;
}
// sonraki oyuncu hamle yapana kadar unutan yakalanabilir
function catchOut(g, id) {
  const who = g.exposed;
  if (g.winner !== null || who === null || who === id || !g.hands.has(id)) return false;
  g.exposed = null;
  take(g, who, 2);
  note(g, 'catch', id, { victim: who });
  return true;
}
// süre dolunca ya da oyuncu yokken
function timeout(g) {
  const id = g.turn;
  if (g.drawn === null) draw(g, id);
  if (g.turn === id) pass(g, id);
}
// oyundan ayrılanın kartları destenin altına döner
function remove(g, id) {
  if (!g.hands.has(id)) return;
  if (g.turn === id) advance(g);
  g.deck.unshift(...g.hands.get(id));
  g.hands.delete(id);
  g.order.splice(g.order.indexOf(id), 1);
  g.said.delete(id);
  if (g.exposed === id) g.exposed = null;
  if (g.order.length === 1 && g.winner === null) { g.winner = g.order[0]; note(g, 'win', g.winner); }
}
module.exports = { COLORS, create, play, draw, pass, say, catchOut, timeout, remove, playable, top };
