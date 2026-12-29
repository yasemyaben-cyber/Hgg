const { randomInt } = require('crypto');
// Her oyuncu kendi yönünden sayar: 0..23 haneler (0..5 kendi evi), 24 = kırık.
// Aynı hane rakip için 23 - i'dir.
const start = () => { const a = Array(25).fill(0); a[23] = 2; a[12] = 5; a[7] = 3; a[5] = 5; return a; };

function target(p, s, from, d) {
  const me = p[s];
  if (!me[from] || (me[24] && from !== 24)) return null;
  const to = from - d;
  if (to >= 0) return p[1 - s][23 - to] < 2 ? to : null;
  if (me.slice(6).some(n => n)) return null;                     // hepsi evde değil
  if (to < -1 && me.slice(from + 1, 6).some(n => n)) return null; // daha geride pul var
  return -1;
}
function apply(p, s, from, to) {
  const n = [p[0].slice(), p[1].slice()];
  n[s][from]--;
  let hit = false;
  if (to >= 0) {
    n[s][to]++;
    if (n[1 - s][23 - to] === 1) { n[1 - s][23 - to] = 0; n[1 - s][24]++; hit = true; }
  }
  return { p: n, hit };
}
const without = (dice, d) => { const r = dice.slice(); r.splice(r.indexOf(d), 1); return r; };
function options(p, s, dice) {
  const out = [];
  for (const d of new Set(dice))
    for (let from = 0; from < 25; from++) {
      const to = target(p, s, from, d);
      if (to !== null) out.push([from, to, d]);
    }
  return out;
}
function depth(p, s, dice) {
  let best = 0;
  for (const [f, t, d] of options(p, s, dice)) {
    best = Math.max(best, 1 + depth(apply(p, s, f, t).p, s, without(dice, d)));
    if (best === dice.length) break;
  }
  return best;
}
// Kural: mümkün olan en çok zar oynanmalı; yalnız biri oynanıyorsa büyük olan
function legal(g) {
  const all = options(g.p, g.turn, g.left);
  const max = depth(g.p, g.turn, g.left);
  let ok = all.filter(([f, t, d]) => 1 + depth(apply(g.p, g.turn, f, t).p, g.turn, without(g.left, d)) === max);
  if (max === 1 && ok.some(m => m[2] === Math.max(...g.left))) ok = ok.filter(m => m[2] === Math.max(...g.left));
  return ok;
}
const off = a => 15 - a.reduce((x, y) => x + y, 0);
const winner = g => off(g.p[0]) === 15 ? 0 : off(g.p[1]) === 15 ? 1 : null;
const pass = g => { g.turn = 1 - g.turn; g.dice = []; g.left = []; };

module.exports = {
  seats: 2,
  create: () => ({ p: [start(), start()], turn: randomInt(2), dice: [], left: [], ply: 0, rolls: 0, last: null }),
  move(g, seat, m) {
    if (seat !== g.turn || winner(g) !== null || !m) return false;
    if (m.roll) {
      if (g.dice.length) return false;
      const a = randomInt(1, 7), b = randomInt(1, 7);
      g.dice = [a, b]; g.left = a === b ? [a, a, a, a] : [a, b]; g.rolls++;
      return true;
    }
    if (!g.dice.length) return false;
    if (m.pass) { if (legal(g).length) return false; pass(g); return true; }
    const found = legal(g).find(([f, , d]) => f === m.from && d === m.die);
    if (!found) return false;
    const [from, to, d] = found;
    const next = apply(g.p, seat, from, to);
    g.p = next.p; g.left = without(g.left, d); g.ply++;
    g.last = { seat, from, to, hit: next.hit };
    if (!g.left.length && winner(g) === null) pass(g);
    return true;
  },
  view(g, resigned) {
    const w = resigned !== undefined ? 1 - resigned : winner(g);
    return {
      p: g.p, turn: g.turn, dice: g.dice, left: g.left, ply: g.ply, rolls: g.rolls, last: g.last,
      moves: w === null && g.dice.length ? legal(g) : [],
      over: w !== null, result: w === null ? null : { winner: w }
    };
  }
};
