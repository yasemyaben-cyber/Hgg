const NAMES = { K: 'Papaz', Q: 'Kız', A: 'As', J: 'Joker' };
const MARK = { K: '♚', Q: '♛', A: '♠', J: '★' };
let feed = [], chosen = [], lastRound = null, lastSeq = null, seenReveal = null, audio, introDue = true;
// [ad, ten, saç, gömlek, başlık, bıyık, gözlük]
const CAST = [
  ['Kasketli Rıza', '#e8b58a', '#555', '#2e6b8a', 'kasket', 1, 0], ['Fesli Hamdi', '#d99d73', '#222', '#6b2e2e', 'fes', 1, 0],
  ['Gözlüklü Nermin', '#f1c7a3', '#6b3f22', '#7b3fa0', 'uzun', 0, 1], ['Kızıl Defne', '#f4cfae', '#c0501f', '#1f7a5c', 'uzun', 0, 0],
  ['Kel Şükrü', '#c98e66', '#888', '#b8860b', '', 1, 1], ['Delikanlı Efe', '#e0a97e', '#1b1b1b', '#333f66', 'sac', 0, 0]
];
function portrait(i) {
  const [, skin, hair, shirt, hat, mustache, glasses] = CAST[i];
  const top = { kasket: '<path d="M22 32q28-30 56 0l12 4H22z" fill="#4a4a52"/>', fes: '<path d="M32 30l5-24h26l5 24z" fill="#b3202a"/><path d="M50 6q18 2 18 20" stroke="#111" stroke-width="3" fill="none"/>',
    uzun: `<path d="M18 82Q10 10 50 12t32 70l-12-4V40Q48 40 34 28l-4 50z" fill="${hair}"/>`, sac: `<path d="M24 40Q22 8 56 14q24 4 20 28-10-16-52-2z" fill="${hair}"/>` }[hat] || '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 100q4-30 40-30t40 30z" fill="${shirt}"/><ellipse cx="50" cy="46" rx="26" ry="30" fill="${skin}"/>
    <circle cx="40" cy="43" r="3.5" fill="#222"/><circle cx="60" cy="43" r="3.5" fill="#222"/><path d="M34 35h12M54 35h12" stroke="${hair}" stroke-width="3"/>
    <path d="M50 46l-3 11h6" fill="none" stroke="#0005" stroke-width="2"/><path d="M41 66q9 6 18 0" fill="none" stroke="#7a2e22" stroke-width="3"/>
    ${mustache ? `<path d="M50 60q-10-4-19 6 10 3 19-2 9 5 19 2-9-10-19-6z" fill="${hair}"/>` : ''}
    ${glasses ? '<g fill="none" stroke="#222" stroke-width="2.5"><circle cx="40" cy="43" r="8"/><circle cx="60" cy="43" r="8"/><path d="M48 43h4"/></g>' : ''}${top}</svg>`;
}
const SEATS = ['#ffd36b', '#4de1ff', '#ff7ab8', '#7dff8a'];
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

// kartlar oynayanın koltuğundan ortaya uçar, büyük yazı kayarak geçer
function throwCards(scene, k, places, count, text) {
  const from = scene.querySelector('.guy.' + places[k])?.getBoundingClientRect();
  scene.querySelectorAll('.pile .kc').forEach((c, i) => {
    if (!from) return;
    const to = c.getBoundingClientRect();
    c.animate([{ translate: `${from.x + from.width / 2 - to.x - to.width / 2}px ${from.y - to.y}px`, scale: .4, transform: 'rotate(-540deg)' },
      { translate: '0 0', scale: 1, transform: 'none' }], { duration: 600, delay: i * 180, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    beep(180, i * .18 + .55, .07);
  });
  document.querySelector('.shout')?.remove();
  const b = make(document.body, 'shout', text);
  b.animate([{ translate: '-150% 0' }, { translate: '-50% 0', offset: .15 }, { translate: '-50% 0', offset: .85 }, { translate: '80% 0', opacity: 0 }], 2100)
    .onfinish = () => b.remove();
  tg.HapticFeedback?.impactOccurred('medium');
}
function burst(parent, icons, count) {
  for (let i = 0; i < count; i++) {
    const p = make(parent, 'spark', icons[i % icons.length]);
    const a = Math.random() * 6.28, d = 90 + Math.random() * 180;
    p.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(${a * 120}deg) scale(1.4)`, opacity: 0 }],
      { duration: 900 + Math.random() * 500, easing: 'ease-out', fill: 'both' }).onfinish = () => p.remove();
  }
}
// Yalancı!, kartlar açılır, kaybeden kahvesini içer
function showReveal(r, who) {
  document.querySelector('.reveal')?.remove();
  document.querySelector('.shout')?.remove();
  const box = make(document.body, 'reveal');
  const later = (ms, fn) => setTimeout(() => box.isConnected && fn(), ms);
  const stamp = make(box, 'stamp', 'YALANCI!');
  stamp.animate([{ scale: 5, opacity: 0, rotate: '20deg' }, { scale: 1, opacity: 1, rotate: '-8deg' }], { duration: 350, easing: 'ease-in' });
  make(box, '', `${who(r.caller)}, ${who(r.accused)} için bağırdı`);
  const row = make(box, 'row');
  r.cards.forEach((c, i) => {
    const el = card(row, c);
    el.classList.add(c === r.table || c === 'J' ? 'true' : 'lie');
    el.animate([{ transform: 'rotateY(180deg) translateY(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 700 + i * 350, fill: 'backwards' });
    beep(500 + i * 80, .7 + i * .35);
  });
  const text = make(box, 'verdict', '');
  const stage = make(box, 'stage');
  const face = make(stage, 'drinker');
  face.innerHTML = portrait(state.players[r.loser].char);
  const cup = make(stage, 'bigcup', '☕');
  for (let i = 0; i < 3; i++) make(cup, 'steam').style.animationDelay = i * .4 + 's';
  later(1900, () => {
    text.textContent = r.liar ? `Blöfmüş! ${who(r.accused)} kahveyi içiyor` : `Doğruymuş! ${who(r.caller)} kahveyi içiyor`;
    cup.animate([{ transform: 'none' }, { transform: 'translate(-70px,-6px) rotate(-55deg)', offset: .35 },
      { transform: 'translate(-70px,-14px) rotate(-85deg)', offset: .75 }, { transform: 'none' }], 1800);
    [0, .35, .7].forEach(t => beep(140, .5 + t, .15));   // yudum sesleri
  });
  later(3900, () => {
    const end = make(box, 'result' + (r.out ? ' bad' : ''), r.out ? 'TUZLU KAHVE! ELENDİ' : 'Oh, bu tatlıymış');
    end.animate([{ scale: 3, opacity: 0 }, { scale: 1, opacity: 1 }], 350);
    burst(stage, r.out ? ['🧂', '💥', '💦'] : ['✨', '☕', '💛'], r.out ? 36 : 18);
    if (r.out) {
      box.classList.add('salted');
      face.animate([0, -14, 14, -10, 10, -6, 6, 0].map(x => ({ translate: `${x}px 0`, filter: x ? 'hue-rotate(70deg) saturate(2)' : 'grayscale(.8)' })), { duration: 900, fill: 'forwards' });
      box.animate([0, -10, 9, -7, 5, 0].map(x => ({ translate: `${x}px ${-x}px` })), 450);
      beep(110, 0, .7); beep(82, .2, .9);
    } else { beep(660); beep(880, .12); beep(1100, .24, .3); }
    tg.HapticFeedback?.notificationOccurred(r.out ? 'error' : 'success');
  });
  later(5900, () => box.remove());
}

// oyun başında oyuncular tek tek gelir, sonra elin kartı açılır
function announce(players, table, cast) {
  document.querySelector('.intro')?.remove();
  const box = make(document.body, 'intro');
  let wait = 0;
  if (cast) {
    const row = make(box, 'cast');
    players.forEach((p, i) => {
      const d = make(row, 'who2'); d.innerHTML = portrait(p.char); d.style.color = SEATS[i];
      make(d, '', p.name); make(d, '', CAST[p.char][0]);
      d.animate([{ translate: '0 80px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 400, delay: i * 500, fill: 'backwards' });
      beep(330 + i * 110, i * .5);
    });
    wait = players.length * 500 + 300;
  }
  const title = make(box, 'big', 'Bu elin kartı'), c = card(box, table), name = make(box, 'big', NAMES[table] + '!');
  for (const el of [title, c, name]) el.animate([{ transform: 'rotateY(180deg) scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 700, delay: wait, fill: 'backwards' });
  beep(660, wait / 1000, .3); beep(990, wait / 1000 + .2, .4);
  setTimeout(() => box.remove(), wait + 1900);
}

// oyun sonu puan tablosu: "1. Ali", "2. Veli" ... (kazanan 1.)
function showScore(order, names, seat) {
  document.querySelector('#end .score')?.remove();
  if (!order) return;
  const ol = document.createElement('ol');
  ol.className = 'score';
  ol.style.cssText = 'list-style:none;margin:14px 0 0;padding:0;text-align:left;font-weight:800';
  order.forEach((s, i) => {
    const li = document.createElement('li');
    li.textContent = `${i + 1}. ${s === seat ? 'Sen' : names[s]}`;
    li.style.cssText = 'padding:8px 14px;margin:6px 0;border-radius:12px;background:#0006' + (s === seat ? ';outline:2px solid #ffd36b' : '');
    ol.append(li);
  });
  $('endWhy').after(ol);
}

function drawKahve() {
  const me = tg.initDataUnsafe.user.id;
  const n = state.players.length, seat = Math.max(state.players.findIndex(p => p.id === me), 0);
  const waiting = state.waiting, mine = !waiting && !state.over && state.turn === seat;
  document.body.classList.add('playing');
  $('lobby').hidden = $('rooms').hidden = true; document.querySelector('.hero').hidden = true; $('table').hidden = false;
  $('invite').hidden = $('bots').hidden = $('resign').hidden = $('rematch').hidden = true;
  const who = s => s === seat ? 'Sen' : state.players[s].name;

  const root = $('kahve'); root.replaceChildren();
  const btn = (parent, text, fn, on = true) => {
    const b = document.createElement('button'); b.textContent = text; b.disabled = !on; b.onclick = fn; parent.append(b); return b;
  };
  const bar = make(root, 'kbar');
  btn(bar, '☰', () => document.querySelector('#table .btn.back').click());
  const info = make(bar, 'kinfo', waiting ? `Oda bekliyor: ${n}/4 (en az 3)` : '');
  if (state.over) btn(bar, 'Yeni oyun', () => $('rematch').click());

  const scene = make(root, 'scene');
  make(scene, 'disc');
  const places = waiting || n === 4 ? ['me', 'r', 't', 'l'] : ['me', 'r', 'l'];
  places.forEach((pos, k) => {
    const s = waiting ? (seat + k) % 4 : (seat + k) % n, p = state.players[s];
    const el = make(scene, `guy ${pos}` + (mine || (!waiting && !state.over && s === state.turn) ? (s === state.turn ? ' now' : '') : ''));
    if (!p) { make(el, 'head empty', '+'); make(el, 'kname', 'Boş koltuk'); return; }
    el.style.setProperty('--c', SEATS[s]);
    make(el, 'head').innerHTML = portrait(p.char);
    make(el, 'kname', s === seat ? `SEN (${p.name})` : p.name);
    make(el, 'role', CAST[p.char][0]);
    if (waiting) return;
    if (!state.alive[s]) { el.classList.add('out'); make(el, 'role', 'Elendi'); return; }
    make(el, 'role', `${state.counts[s]} kart, ${state.cups[s]} fincan`);
    const cups = make(el, 'cups');
    for (let i = 0; i < 3; i++) make(cups, 'cup' + (i < state.cups[s] ? '' : ' drunk'));
    if (state.last?.seat === s) make(el, 'bubble', `${state.last.n} tane ${NAMES[state.table]}!`);
  });

  if (waiting) {
    make(scene, 'claim', 'Oyuncular bekleniyor');
    const acts = make(root, 'kacts'), isHost = state.host === me;
    btn(acts, 'Davet et', () => $('invite').click());
    if (isHost) {
      btn(acts, 'Bot ekle', () => $('bots').click(), n < 4);
      btn(acts, 'Oyunu başlat', () => socket.emit('start'), n >= 3).className = 'go';
    } else make(acts, 'role', 'Kurucunun başlatması bekleniyor');
    introDue = true; lastSeq = seenReveal = null;
    return;
  }

  info.textContent = state.over ? `${who(state.result.winner)} kazandı!` : !state.alive[seat] ? 'Elendin, izliyorsun'
    : mine ? (state.mustCall ? 'Yalancı demek zorundasın' : 'SIRA SENDE') : `Sıra: ${who(state.turn)}`;
  make(scene, 'claim', `Masada: ${NAMES[state.table]}`);
  if (lastSeq !== state.seq) chosen = [];
  if (introDue) feed = [];
  const news = lastSeq !== null && lastSeq !== state.seq;
  lastSeq = state.seq;
  let played = null;
  if (news && state.last && state.reveal?.id === (seenReveal ?? undefined)) {
    played = `${who(state.last.seat)} ${state.last.n} kart oynadı: ${state.last.n} tane ${NAMES[state.table]}`;
    feed = [played, ...feed].slice(0, 2);
  }
  const log = make(root, 'feed');
  for (const t of feed) make(log, '', t);
  root.insertBefore(log, scene);
  if (state.last) {
    const pile = make(scene, 'pile');
    for (let i = 0; i < state.last.n; i++) {
      const c = card(pile); c.style.rotate = (i - 1) * 14 + 'deg';
      if (news) { c.animate([{ translate: '0 -90px', scale: 1.6, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 350, delay: i * 120, fill: 'backwards' }); beep(220, i * .12, .06); }
    }
  }
  const hand = make(root, 'myhand');
  state.hand.forEach((c, i) => {
    const d = card(hand, c);
    if (chosen.includes(i)) d.classList.add('up');
    d.onclick = () => { chosen = chosen.includes(i) ? chosen.filter(x => x !== i) : [...chosen, i].slice(-3); beep(600, 0, .05); drawKahve(); };
  });
  const acts = make(root, 'kacts');
  btn(acts, `Kart at (${chosen.length})`, () => socket.emit('move', { play: chosen }), mine && !state.mustCall && chosen.length > 0).className = 'go';
  btn(acts, 'Yalancı!', () => socket.emit('move', { call: true }), mine && !!state.last).className = 'liar';

  if (played) throwCards(scene, places.indexOf(places[(state.last.seat - seat + n) % n]), places, state.last.n, played);
  const r = state.reveal;
  if (introDue) { introDue = false; if (!r && !state.over) announce(state.players, state.table, true); }
  else if (r && r.id !== seenReveal) {
    showReveal(r, who);
    // yeni masa kartı yalnızca yeni el dağıtılınca gösterilir
    if (!state.over && state.round !== lastRound) { const t = state.table; setTimeout(() => state?.type === 'kahve' && announce(state.players, t, false), 6200); }
  }
  seenReveal = r ? r.id : null;
  lastRound = state.round;

  if (state.over && !ended) {
    ended = true;
    const kind = state.result.winner === seat ? 'win' : 'lose', order = state.result.order, names = state.players.map(p => p.name);
    endTimer = setTimeout(() => { showEnd(kind); showScore(order, names, seat); }, 6200);
  } else if (!state.over && ended) { ended = false; introDue = false; closeEnd(); announce(state.players, state.table, true); }
}
