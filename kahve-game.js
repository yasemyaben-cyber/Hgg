const { randomInt } = require('crypto');
// kartlar: K Papaz, Q Kız, A As, J Joker
function deal(g, starter) {
  const deck = [...'KKKKKKQQQQQQAAAAAAJJ'];
  for (let i = deck.length - 1; i > 0; i--) { const j = randomInt(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  g.hands = g.alive.map(a => a ? deck.splice(0, 5) : []);
  g.table = 'KQA'[randomInt(3)]; g.turn = starter; g.last = null; g.round = (g.round || 0) + 1;
}
const after = (g, s, ok) => g.alive.map((_, k) => (s + k + 1) % g.alive.length).filter(x => x !== s).find(x => g.alive[x] && ok(x));
const winner = g => g.alive.filter(Boolean).length === 1 ? g.alive.indexOf(true) : null;
const mustCall = g => g.last && (!g.hands[g.turn].length || !after(g, g.turn, x => g.hands[x].length));

function move(g, seat, m) {
  if (seat !== g.turn || winner(g) !== null || !m) return false;
  if (m.call) {
    if (!g.last) return false;
    const liar = g.last.cards.some(c => c !== g.table && c !== 'J');
    const loser = liar ? g.last.seat : seat;
    const out = randomInt(g.cups[loser]) === 0;   // kalan fincanların biri tuzlu
    // yalancıysa attığı kartlar eline geri döner
    if (liar) g.hands[loser].push(...g.last.cards);
    if (out) { g.alive[loser] = false; g.outOrder.push(loser); } else g.cups[loser]--;
    g.reveal = { id: ++g.seq, caller: seat, accused: g.last.seat, cards: g.last.cards, table: g.table, liar, loser, out };
    // el ve masa kartı korunur; yalnızca oynayacak kart kalmayınca yeniden dağıtılır
    if (out) g.hands[loser] = [];
    // sıra her zaman yalan tartışmasının diğer tarafına geçer (içen değil): çağıran ile son oynayan
    const other = loser === seat ? g.last.seat : seat;
    g.last = null; g.turn = other;
    if (g.alive.filter((a, i) => a && g.hands[i].length).length < 2)
      deal(g, other);
    else if (!g.hands[other].length) g.turn = after(g, other, x => g.hands[x].length);
    return true;
  }
  const pick = m.play;
  if (mustCall(g) || !Array.isArray(pick) || pick.length < 1 || pick.length > 3 || new Set(pick).size !== pick.length
      || !pick.every(i => Number.isInteger(i) && i >= 0 && i < g.hands[seat].length)) return false;
  const cards = pick.map(i => g.hands[seat][i]);
  g.hands[seat] = g.hands[seat].filter((_, i) => !pick.includes(i));
  g.last = { seat, cards }; g.seq++;
  g.turn = after(g, seat, x => g.hands[x].length) ?? after(g, seat, () => true);
  return true;
}
function botPlay(g) {
  const s = g.turn, hand = g.hands[s];
  const good = hand.map((c, i) => i).filter(i => hand[i] === g.table || hand[i] === 'J');
  if (g.last && (mustCall(g) || g.last.cards.length + good.length > 8 || randomInt(100) < 5 + 7 * g.last.cards.length))
    return move(g, s, { call: true });
  const honest = good.length && randomInt(100) < 75;
  return move(g, s, { play: honest ? good.slice(0, 1 + randomInt(2)) : [randomInt(hand.length)] });
}

module.exports = {
  seats: 4, move, botPlay,
  create(n = 4) {
    const g = { alive: Array(n).fill(true), cups: Array(n).fill(3), seq: 0, reveal: null, outOrder: [] };
    deal(g, randomInt(n));
    return g;
  },
  view(g, resigned, seat = -1) {
    const w = winner(g);
    return {
      table: g.table, round: g.round, turn: g.turn, hand: g.hands[seat] || [], counts: g.hands.map(h => h.length),
      cups: g.cups, alive: g.alive, seq: g.seq, reveal: g.reveal, mustCall: !!mustCall(g),
      last: g.last && { seat: g.last.seat, n: g.last.cards.length },
      // puan tablosu: en son kalan 1., elenme sırasının tersi devamı
      over: w !== null, result: w === null ? null : { winner: w, order: [w, ...g.outOrder.slice().reverse()] }
    };
  }
};
