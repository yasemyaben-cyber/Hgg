// Çiz ve tahmin et (Gartic.io tarzı): socket.io /ciz alanı
const crypto = require('crypto');
// her satır ayrı bir kelime türü
const GROUPS = `elma armut muz çilek karpuz kedi köpek aslan fil zürafa balık kuş yılan tavşan kaplumbağa kelebek arı örümcek penguen timsah
ev okul hastane cami köprü kale çadır apartman masa sandalye yatak dolap ayna lamba saat telefon bilgisayar televizyon buzdolabı
araba otobüs tren uçak gemi bisiklet helikopter roket traktör güneş ay yıldız bulut yağmur kar şimşek gökkuşağı ağaç çiçek dağ deniz ada volkan
göz kulak burun el ayak diş saç kalp şemsiye gözlük şapka ayakkabı çanta anahtar kilit makas kalem kitap balon uçurtma top
gitar davul piyano keman pasta dondurma pizza hamburger simit çay kahve ekmek peynir yumurta doktor polis itfaiyeci aşçı korsan robot hayalet
ananas kivi şeftali kayısı kiraz vişne incir nar üzüm limon portakal mandalina greyfurt avokado hindistancevizi dut ayva domates salatalık patlıcan biber kabak havuç patates soğan sarımsak marul lahana ıspanak brokoli karnabahar mantar mısır bezelye fasulye turp pırasa maydanoz fındık fıstık ceviz badem kestane leblebi zeytin peynir yumurta ekmek simit poğaça börek baklava künefe lokum helva dondurma pasta kurabiye çikolata şeker lolipop sakız bal reçel tereyağı yoğurt ayran çay kahve süt limonata gazoz pizza hamburger sandviç tost döner kebap lahmacun pide köfte sosis sucuk makarna pilav çorba salata dolma sarma mantı gözleme menemen kumpir midye sushi krep waffle pankek patlamışmısır cips bisküvi
kaplan leopar çita ayı panda koala kanguru maymun goril gergedan suaygırı deve at eşek inek boğa koyun keçi kuzu domuz tilki kurt çakal geyik sincap fare köstebek kirpi yarasa rakun kunduz samur fok mors balina köpekbalığı yunus ahtapot denizanası denizyıldızı denizatı istakoz yengeç karides salyangoz sümüklüböcek solucan karınca uğurböceği çekirge sivrisinek karasinek tırtıl akrep kurbağa bukalemun kertenkele iguana dinozor ejderha kartal şahin baykuş papağan güvercin karga martı leylek flamingo pelikan devekuşu tavuskuşu horoz tavuk civciv ördek kaz hindi serçe ağaçkakan kuğu tekboynuz
masa sandalye koltuk kanepe yatak yastık yorgan battaniye dolap çekmece raf ayna halı perde lamba avize mum saat takvim çerçeve vazo saksı kapı pencere anahtar kilit zil merdiven asansör balkon baca şömine soba kalorifer klima vantilatör buzdolabı fırın ocak tencere tava çaydanlık cezve bardak fincan tabak kase çatal kaşık bıçak kepçe süzgeç rende tirbuşon tepsi sürahi termos biberon emzik çamaşırmakinesi bulaşıkmakinesi ütü süpürge paspas kova sünger sabun şampuan havlu tarak dişfırçası dişmacunu jilet küvet duş musluk tuvalet çöpkutusu
telefon bilgisayar tablet klavye kulaklık hoparlör mikrofon televizyon kumanda radyo kamera fotoğrafmakinesi yazıcı pil şarjaleti priz fiş ampul fener dürbün teleskop mikroskop büyüteç pusula termometre terazi hesapmakinesi robot drone uydu roket
kalem silgi defter kitap cetvel pergel makas yapıştırıcı zımba ataç raptiye kalemtıraş boya fırça palet tahta tebeşir sıra çanta beslenmeçantası harita küre diploma karne zarf pul mektup gazete dergi
şapka bere kasket kask gözlük gömlek tişört kazak hırka ceket mont palto yelek pantolon şort etek elbise gelinlik pijama çorap ayakkabı çizme terlik sandalet eldiven atkı kravat papyon kemer cüzdan yüzük kolye küpe bileklik taç maske önlük mayo şemsiye baston
araba otobüs kamyon kamyonet traktör motosiklet bisiklet kaykay paten scooter tren tramvay metro uçak helikopter balon paraşüt gemi yelkenli kayık denizaltı ambulans itfaiye taksi dolmuş vinç dozer kepçe tank kızak teleferik fayton direksiyon tekerlek benzinlik trafiklambası
ev apartman gökdelen villa çadır iglo kale saray kule cami kilise okul hastane eczane market fırın restoran kafe otel sinema tiyatro müze kütüphane stadyum havaalanı istasyon liman köprü tünel baraj fabrika çiftlik ahır kümes karakol postane banka lunapark hayvanatbahçesi akvaryum park havuz çeşme heykel piramit deniz göl nehir şelale dağ tepe yanardağ mağara orman çöl ada vaha uçurum vadi plaj buzdağı
güneş ay yıldız bulut yağmur kar dolu şimşek gökkuşağı rüzgar kasırga hortum sis deprem sel çığ gezegen dünya mars satürn kuyrukluyıldız ateş duman su buz toprak taş kaya kum ağaç çam palmiye kaktüs çiçek gül papatya lale ayçiçeği yaprak kök dal tohum çimen yonca
doktor hemşire öğretmen polis asker itfaiyeci aşçı garson berber kuaför terzi fırıncı kasap manav çiftçi balıkçı avcı pilot kaptan şoför postacı mühendis mimar ressam müzisyen şarkıcı dansçı oyuncu palyaço sihirbaz astronot dalgıç dağcı futbolcu hakem korsan kral kraliçe prens prenses şövalye ninja kovboy cadı büyücü hayalet vampir mumya zombi uzaylı denizkızı dev cüce melek kardanadam korkuluk
futbol basketbol voleybol tenis masatenisi golf boks güreş karate okçuluk yüzme kayak sörf koşu halter jimnastik binicilik bilardo bowling satranç tavla dart top kale raket file madalya kupa düdük
gitar keman piyano davul darbuka zurna kaval flüt saksafon trompet akordeon arp bağlama ud tef zil
kalp beyin göz kulak burun ağız dudak dil diş saç sakal bıyık kaş kirpik el parmak tırnak kol dirsek bacak diz ayak kemik iskelet kas
balta testere çekiç çivi vida tornavida pense matkap kürek kazma tırmık orak olta ağ ip zincir kanca mıknatıs huni yay ok kılıç kalkan hançer
hediye balon uçurtma salıncak kaydırak tahterevalli atlıkarınca dönmedolap oyuncakayı bebek yapboz zar iskambil topaç misket
uyumak koşmak yüzmek uçmak ağlamak gülmek dans şarkı alkış hapşırmak esnemek öpücük düğün doğumgünü piknik kamp
armut erik böğürtlen ahududu yabanmersini hurma pancar kereviz enginar bamya roka nane dereotu zencefil tarçın sumak tuz karabiber pulbiber zeytinyağı sirke ketçap mayonez hardal pekmez tahin kaymak sucukluyumurta mercimek nohut bulgur un maya hamur kek turta tiramisu sütlaç aşure revani tulumba lokma pamukşeker elmaşekeri
zebra bizon manda ren sırtlan porsuk gelincik lama şempanze orangutan lemur tembelhayvan karıncayiyen armadillo ornitorenk vatoz kılıçbalığı hamsi palamut levrek sazan kalamar mürekkepbalığı yusufçuk güve bit pire kene bıldırcın keklik kırlangıç bülbül kanarya muhabbetkuşu akbaba atmaca turna
merdane oklava havan mikser blender tostmakinesi kettle semaver damacana matara kavanoz şişe kutu koli sepet bavul valiz poşet fıçı varil leğen maşrapa mandal askı ütümasası dikişmakinesi iğne iplik yumak düğme fermuar yüksük kibrit çakmak meşale kandil gazlambası kumbara anahtarlık kartvizit bilet fatura bozukpara altın elmas inci hazine sandık
tulum yağmurluk bikini tayt kaban pelerin peçe fular tülbent fes sarık kavuk çarık takunya topuklu bağcık toka peruk ruj oje parfüm tarakçık
karavan jip limuzin formula buharlıgemi feribot süratteknesi kano sal hovercraft zeplin planör çekici betonmikseri çöpkamyonu golfarabası atarabası kağnı fayton bebekarabası tekerleklisandalye
rezidans kulübe gecekondu konak köşk otogar metroistasyonu iskele denizfeneri yeldeğirmeni rüzgargülü kuyu çit duvar kaldırım yayageçidi kavşak otoyol tabela bayrak direk bank çardak sera ambar depo garaj bodrum çatıkatı teras veranda mutfak banyo salon
kutupışığı yakamoz buzul göktaşı karadelik samanyolu dolunay hilal gündoğumu günbatımı çiğ sis kırağı fırtına dalga girdap bataklık kanyon yarımada körfez koy kıyı bozkır tarla bahçe bağ
berber madenci marangoz demirci kaynakçı boyacı tamirci elektrikçi tesisatçı kütüphaneci fotoğrafçı gazeteci spiker yargıç avukat dedektif hırsız bekçi cankurtaran antrenör veteriner eczacı dişçi bahçıvan çoban arıcı heykeltıraş cambaz jonglör mumyacı samuray viking gladyatör 
stetoskop şırınga yarabandı alçı koltukdeğneği ilaç hap maske aşı röntgen 
patenpisti kaykaypisti trambolin halat ringi kumsaati satrançtahtası joker domino okey tombala kukla kuklacı sirk konfeti maytap havaifişek yılbaşıağacı noelbaba kardanadam balkabağı
horlamak gıdıklamak fısıldamak bağırmak sarılmak tırmanmak kaymak zıplamak emeklemek yuvarlanmak sürünmek kazımak süpürmek ütülemek pişirmek dilimlemek sulamak boyamak dikmek örmek balıktutmak`.split('\n').map(l => l.split(/\s+/).filter(Boolean)).filter(g => g.length);
const WORDS = [...new Set(GROUPS.flat())];
const PICK = 15, DRAW = 80, SHOW = 5;
// sıfatlı kelimeler (örn. "uçan kedi"): toplam 4000'i geçer
const SIFATLI = `kırmızı mavi yeşil sarı mor turuncu pembe siyah beyaz kahverengi gri lacivert dev minik kırık uçan yanan donmuş gülen ağlayan uyuyan çizgili benekli şişman uzun yuvarlak kare eski kirli ıslak renkli parlak sihirli kızgın şaşkın korkmuş dans_eden koşan altın delik`.split(' ').flatMap(a => `kedi köpek aslan fil zürafa balık kuş yılan tavşan kaplumbağa kelebek penguen timsah ayı maymun inek at koyun fare kurbağa ahtapot köpekbalığı tavuk ördek baykuş dinozor ejderha elma armut muz karpuz çilek limon havuç domates pasta dondurma pizza ekmek yumurta masa sandalye koltuk yatak lamba saat kapı pencere anahtar bardak tabak kaşık telefon kitap kalem çanta şapka gözlük ayakkabı çorap şemsiye araba otobüs kamyon bisiklet uçak gemi balon roket ev kule çadır ağaç çiçek bulut yıldız güneş dağ robot bebek`.split(' ').map(n => a.replace('_', ' ') + ' ' + n));
// ortak karışık deste: bütün kelimeler bitmeden hiçbiri tekrar gelmez (tüm odalar, tüm oyunlar)
let deck = [], deck2 = [];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// sırayla farklı türlerden dağıtılır; bütün kelimeler bitmeden tekrar yok
let types = [];
function deal() {
  if (!deck.length) { const seen = new Set(); deck = GROUPS.map(g => shuffle(g.filter(w => !seen.has(w) && seen.add(w)))).filter(g => g.length); types = []; }
  if (!types.length) types = shuffle([...deck]);
  const g = types.pop(), w = g.pop();
  if (!g.length) deck.splice(deck.indexOf(g), 1);
  return w;
}
const dealPhrase = () => { if (!deck2.length) deck2 = shuffle([...SIFATLI]); return deck2.pop(); };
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
        word: !r.word ? '' : knows ? r.word : [...r.word].map((c, i) => c === ' ' ? '\u2003' : r.hints.has(i) ? c : '_').join(' '),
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
    let p;
    while (!(p = r.players.find(q => q.id === r.queue[0] && q.on))) {
      if (r.queue.length) { r.queue.shift(); continue; }
      r.round++; r.queue = online(r).map(q => q.id);
    }
    r.queue.shift();
    r.drawer = p.id; r.phase = 'pick'; r.turns++;
    r.choices = [];
    while (r.choices.length < 3) { const w = r.choices.length === 2 && crypto.randomInt(4) === 0 ? dealPhrase() : deal(); if (!r.choices.includes(w)) r.choices.push(w); }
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
      r.used.clear(); r.round = 1; r.turns = 0; r.queue = shuffle(r.players.map(p => p.id));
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
