const { randomInt } = require('crypto');
// taş: {id, c:0..3, n:1..13, f:sahte okey}
const isWild = (g, t) => !t.f && t.c === g.okey.c && t.n === g.okey.n;
const face = (g, t) => t.f ? g.okey : t;

// Geçerli per ise {v: puan, tiles: sıralı}, değilse null
function meld(g, tiles) {
  const L = tiles.length, wild = tiles.filter(t => isWild(g, t)), nat = tiles.filter(t => !isWild(g, t));
  if (L < 3 || !nat.length) return null;
  const f = nat.map(t => face(g, t)), nums = new Set(f.map(x => x.n)), cols = new Set(f.map(x => x.c));
  if (L <= 4 && nums.size === 1 && cols.size === f.length) return { v: f[0].n * L, tiles };
  if (cols.size !== 1 || nums.size !== f.length || L > 13) return null;
  for (let s = 14 - L; s >= 1; s--) {
    if (!f.every(x => x.n >= s && x.n < s + L)) continue;
    const w = wild.slice();
    return { v: (2 * s + L - 1) * L / 2,
      tiles: Array.from({ length: L }, (_, i) => nat.find(t => face(g, t).n === s + i) || w.pop()) };
  }
  return null;
}
const isPair = (g, a, b) => isWild(g, a) || isWild(g, b) || (face(g, a).c === face(g, b).c && face(g, a).n === face(g, b).n);

// Eldeki en iyi seri dizilimi
function best(g, hand, byCount) {
  const temps = [];
  for (let c = 0; c < 4; c++) for (let len = 3; len <= 5; len++) for (let s = 1; s + len <= 14; s++)
    temps.push(Array.from({ length: len }, (_, i) => [c, s + i]));
  for (let n = 1; n <= 13; n++) for (const cs of [[0,1,2],[0,1,3],[0,2,3],[1,2,3],[0,1,2,3]]) temps.push(cs.map(c => [c, n]));
  const memo = new Map(), all = (1 << hand.length) - 1;
  function go(mask) {
    if (memo.has(mask)) return memo.get(mask);
    let res = { s: 0, groups: [] };
    const i = hand.findIndex((t, k) => mask & (1 << k) && !isWild(g, t));
    if (i >= 0) {
      res = go(mask & ~(1 << i));
      const a = face(g, hand[i]);
      for (const tp of temps) {
        if (!tp.some(([c, n]) => c === a.c && n === a.n)) continue;
        let m = mask & ~(1 << i); const use = [hand[i]]; let ok = true;
        for (const [c, n] of tp) {
          if (c === a.c && n === a.n) continue;
          let k = hand.findIndex((t, x) => m & (1 << x) && !isWild(g, t) && face(g, t).c === c && face(g, t).n === n);
          if (k < 0) k = hand.findIndex((t, x) => m & (1 << x) && isWild(g, t));
          if (k < 0) { ok = false; break; }
          m &= ~(1 << k); use.push(hand[k]);
        }
        const made = ok && meld(g, use);
        if (!made) continue;
        const rest = go(m), s = rest.s + (byCount ? use.length * 1000 + made.v : made.v * 100 + use.length);
        if (s > res.s) res = { s, groups: [made.tiles, ...rest.groups] };
      }
    }
    memo.set(mask, res);
    return res;
  }
  const groups = go(all).groups;
  return { groups, value: groups.reduce((n, x) => n + meld(g, x).v, 0) };
}
function pairs(g, hand) {
  const out = [], rest = hand.filter(t => !isWild(g, t)), wild = hand.filter(t => isWild(g, t));
  while (rest.length) {
    const a = rest.shift(), i = rest.findIndex(b => isPair(g, a, b));
    if (i >= 0) out.push([a, rest.splice(i, 1)[0]]);
    else if (wild.length) out.push([a, wild.pop()]);
  }
  return out;
}

function create() {
  const deck = [];
  for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) deck.push({ id: deck.length, c, n });
  deck.push({ id: 104, f: true }, { id: 105, f: true });
  for (let i = deck.length - 1; i > 0; i--) { const j = randomInt(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const show = deck.splice(deck.findIndex(t => !t.f), 1)[0];
  const turn = randomInt(4);
  const hands = [0, 1, 2, 3].map(s => deck.splice(0, s === turn ? 22 : 21));
  return { show, okey: { c: show.c, n: show.n % 13 + 1 }, pile: deck, hands, turn, drawn: true, took: null,
    opened: [null, null, null, null], discards: [[], [], [], []], melds: [], result: null, note: '' };
}
function finish(g, winner) {
  g.result = { winner, scores: g.hands.map((h, s) => s === winner ? -101
    : !g.opened[s] ? 202 : h.reduce((a, t) => a + (isWild(g, t) ? 101 : face(g, t).n), 0)) };
}
function move(g, seat, m) {
  if (g.result || seat !== g.turn || !m) return false;
  const hand = g.hands[seat], left = g.discards[(seat + 3) % 4];
  const pick = id => hand.find(t => t.id === id);
  const drop = ts => { g.hands[seat] = g.hands[seat].filter(t => !ts.includes(t)); };
  g.note = '';
  if (m.draw) {
    if (g.drawn) return false;
    if (m.draw === 'left') { if (!left.length) return false; const t = left.pop(); hand.push(t); g.took = t.id; }
    else hand.push(g.pile.pop());
    return (g.drawn = true);
  }
  if (!g.drawn) return false;
  if (m.undo) {
    const t = pick(g.took);
    if (!t) return false;
    drop([t]); left.push(t); g.took = null; g.drawn = false;
    return true;
  }
  if (m.open) {
    if (!Array.isArray(m.open) || !m.open.length || !m.open.every(Array.isArray)) return false;
    const ids = m.open.flat();
    if (new Set(ids).size !== ids.length || ids.length >= hand.length || !ids.every(pick)) return false;
    const groups = m.open.map(x => x.map(pick)), type = m.pairs ? 'cift' : 'seri';
    if (g.opened[seat] && g.opened[seat] !== type) { g.note = 'Açtığın türden per indirebilirsin.'; return false; }
    const made = groups.map(x => m.pairs ? (x.length === 2 && isPair(g, ...x) ? { v: 0, tiles: x } : null) : meld(g, x));
    if (made.some(x => !x)) { g.note = 'Geçersiz per var.'; return false; }
    const total = made.reduce((a, x) => a + x.v, 0);
    if (!g.opened[seat] && (m.pairs ? made.length < 5 : total < 101)) {
      g.note = m.pairs ? `En az 5 çift gerekli (${made.length}).` : `En az 101 gerekli (${total}).`; return false;
    }
    g.opened[seat] = type;
    for (const x of made) g.melds.push({ pair: !!m.pairs, tiles: x.tiles });
    drop(groups.flat());
    return true;
  }
  if (m.add) {
    const t = pick(m.add.tile), target = g.melds[m.add.meld];
    if (!g.opened[seat] || !t || !target || target.pair || hand.length < 2) return false;
    const made = meld(g, [...target.tiles, t]);
    if (!made) { g.note = 'Bu taş oraya işlenmiyor.'; return false; }
    target.tiles = made.tiles; drop([t]);
    return true;
  }
  const t = pick(m.discard);
  if (!t) return false;
  if (pick(g.took)) { g.note = 'Yandan aldığın taşı kullanmalı ya da geri bırakmalısın.'; return false; }
  drop([t]); g.discards[seat].push(t); g.took = null;
  if (!g.hands[seat].length) finish(g, seat);
  else if (!g.pile.length) finish(g, null);
  else { g.turn = (seat + 1) % 4; g.drawn = false; }
  return true;
}
function botPlay(g) {
  const s = g.turn;
  if (!g.drawn) return move(g, s, { draw: 'pile' });
  const lay = (groups, isPairs) => {
    const list = groups.slice();
    while (list.length && list.flat().length >= g.hands[s].length) list.pop();
    return list.length && move(g, s, { open: list.map(x => x.map(t => t.id)), pairs: isPairs });
  };
  if (g.opened[s] !== 'cift') {
    const b = best(g, g.hands[s], !!g.opened[s]);
    if (g.opened[s] || b.value >= 101) lay(b.groups, false);
  }
  if (g.opened[s] === 'cift' || (!g.opened[s] && pairs(g, g.hands[s]).length >= 5)) lay(pairs(g, g.hands[s]), true);
  if (g.opened[s])
    for (const t of g.hands[s].slice())
      g.melds.some((_, i) => move(g, s, { add: { tile: t.id, meld: i } }));
  // en az işe yarayan taşı at
  const worth = t => isWild(g, t) ? 99 : g.hands[s].filter(o => o !== t).reduce((n, o) => {
    const a = face(g, t), b = face(g, o);
    return n + (a.n === b.n ? 2 : a.c === b.c && Math.abs(a.n - b.n) <= 2 ? 2 : 0);
  }, 0);
  const out = g.hands[s].slice().sort((a, b) => worth(a) - worth(b))[0];
  return move(g, s, { discard: out.id });
}

module.exports = {
  seats: 4, create, move, botPlay,
  view(g, resigned, seat = -1) {
    const hand = g.hands[seat] || [];
    return {
      turn: g.turn, drawn: g.drawn, show: g.show, okey: g.okey, pile: g.pile.length, hand,
      counts: g.hands.map(h => h.length), opened: g.opened, melds: g.melds, note: g.note,
      top: g.discards.map(d => d[d.length - 1] || null), took: g.turn === seat ? g.took : null,
      hint: hand.length ? best(g, hand).groups.map(x => x.map(t => t.id)) : [],
      hintPairs: pairs(g, hand).map(x => x.map(t => t.id)),
      over: !!g.result, result: g.result
    };
  }
};
