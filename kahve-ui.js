const NAMES = { K: 'Papaz', Q: 'Kız', A: 'As', J: 'Joker' };
const MARK = { K: '♚', Q: '♛', A: '♠', J: '★' };
let chosen = [], lastSeq = null, seenReveal = null, audio;
addEventListener('pointerdown', () => {
  const A = window.AudioContext || window.webkitAudioContext;
  if (A) { audio ||= new A(); audio.resume(); }
}, true);
function beep(freq, delay = 0, len = .12) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.type = 'triangle'; o.frequency.value = freq;
  g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}
const make = (parent, cls, text) => {
  const d = document.createElement('div'); d.className = cls; if (text) d.textContent = text; parent.append(d); return d;
};
const card = (parent, c) => {
  const d = make(parent, 'kc' + (c ? ' f' + c : ' back'));
  if (c) { make(d, '', MARK[c]); make(d, '', NAMES[c]); }
  return d;
};

function drawKahve() {
  const seat = Math.max(state.players.findIndex(p => p.id === tg.initDataUnsafe.user.id), 0);
  const full = state.players.length === 4, mine = full && !state.over && state.turn === seat;
  document.body.classList.add('playing');
  $('lobby').hidden = true; document.querySelector('.hero').hidden = true; $('table').hidden = false;
  $('invite').hidden = full; $('bots').hidden = full; $('resign').hidden = true; $('rematch').hidden = !state.over;
  if (lastSeq !== state.seq) chosen = [];
  const news = lastSeq !== null && lastSeq !== state.seq;
  lastSeq = state.seq;
  const who = s => s === seat ? 'Sen' : state.players[s]?.name || 'Boş';

  const root = $('kahve'); root.replaceChildren();
  const bar = make(root, 'kbar');
  const btn = (parent, text, fn, on = true) => {
    const b = document.createElement('button'); b.textContent = text; b.disabled = !on; b.onclick = fn; parent.append(b); return b;
  };
  btn(bar, '☰', () => document.querySelector('#table .back').click());
  make(bar, 'kinfo', !full ? `Oyuncu bekleniyor (${state.players.length}/4)` : state.over ? `${who(state.result.winner)} kazandı!`
    : !state.alive[seat] ? 'Elendin, izliyorsun' : mine ? (state.mustCall ? 'Yalancı demek zorundasın' : 'Sıra sende') : `${who(state.turn)} düşünüyor…`);
  if (!full) { btn(bar, 'Davet', () => $('invite').click()); btn(bar, 'Bot ekle', () => $('bots').click()); }
  if (state.over) btn(bar, 'Yeni oyun', () => $('rematch').click());

  const scene = make(root, 'scene');
  make(scene, 'disc');
  const person = (s, pos) => {
    const p = make(scene, `guy ${pos}` + (s === state.turn && full && !state.over ? ' now' : '') + (state.alive[s] ? '' : ' out'));
    make(p, 'head', state.alive[s] ? ['🧔', '👨‍🦳', '👩', '🧑'][s] : '😵');
    make(p, 'kname', who(s));
    const cups = make(p, 'cups');
    for (let i = 0; i < 6; i++) make(cups, 'cup' + (i < state.cups[s] ? '' : ' drunk'));
    const hand = make(p, 'mini');
    if (s !== seat) for (let i = 0; i < state.counts[s]; i++) make(hand, 'mc');
  };
  person((seat + 1) % 4, 'r'); person((seat + 2) % 4, 't'); person((seat + 3) % 4, 'l'); person(seat, 'me');
  make(scene, 'claim', `Masada: ${NAMES[state.table]}`);
  if (state.last) {
    const pile = make(scene, 'pile');
    for (let i = 0; i < state.last.n; i++) {
      const c = card(pile); c.style.rotate = (i - 1) * 14 + 'deg';
      if (news) { c.animate([{ translate: '0 -120px', scale: 1.6, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 350, delay: i * 100, fill: 'backwards' }); beep(220, i * .1, .06); }
    }
    make(pile, 'said', `${who(state.last.seat)}: ${state.last.n} ${NAMES[state.table]}`);
  }

  const hand = make(root, 'myhand');
  state.hand.forEach((c, i) => {
    const d = card(hand, c);
    if (chosen.includes(i)) d.classList.add('up');
    d.onclick = () => {
      chosen = chosen.includes(i) ? chosen.filter(x => x !== i) : [...chosen, i].slice(-3);
      beep(600, 0, .05); drawKahve();
    };
  });
  const acts = make(root, 'kacts');
  btn(acts, `Kart at (${chosen.length})`, () => socket.emit('move', { play: chosen }), mine && !state.mustCall && chosen.length > 0);
  btn(acts, 'Yalancı!', () => socket.emit('move', { call: true }), mine && !!state.last).className = 'liar';

  const r = state.reveal;
  if (r && seenReveal !== null && r.id !== seenReveal) showReveal(r, who);
  seenReveal = r ? r.id : 0;

  if (state.over && !ended) {
    ended = true;
    endTimer = setTimeout(() => showEnd(state.result.winner === seat ? 'win' : 'lose'), 4600);
  } else if (!state.over && ended) { ended = false; closeEnd(); }
}

function showReveal(r, who) {
  document.querySelector('.reveal')?.remove();
  const box = make(document.body, 'reveal');
  make(box, 'big', `${who(r.caller)}: Yalancı!`);
  const row = make(box, 'row');
  r.cards.forEach((c, i) => card(row, c).animate(
    [{ transform: 'rotateY(180deg) scale(.6)' }, { transform: 'none' }], { duration: 600, delay: 400 + i * 200, fill: 'backwards' }));
  make(box, 'verdict', r.liar ? `Blöfmüş! ${who(r.accused)} içiyor` : `Doğruymuş! ${who(r.caller)} içiyor`);
  const cup = make(box, 'bigcup', '☕');
  cup.animate([{ transform: 'none' }, { transform: 'translateY(-30px) rotate(-70deg) scale(1.3)' }, { transform: 'none' }], { duration: 900, delay: 1500 });
  const end = make(box, 'verdict', r.out ? '🧂 TUZLU! Elendi' : 'Oh, tatlıymış');
  end.animate([{ opacity: 0, scale: 2 }, { opacity: 1, scale: 1 }], { duration: 350, delay: 2400, fill: 'backwards' });
  beep(520); beep(390, .15); beep(r.out ? 110 : 780, 2.4, .5);
  setTimeout(() => tg.HapticFeedback?.notificationOccurred(r.out ? 'error' : 'success'), 2400);
  box.onclick = () => box.remove();
  setTimeout(() => box.remove(), 4400);
}
