// Özel etiketler: yalnızca OWNER bot üzerinden verir
const fs = require('fs');
const FILE = `${process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname}/tags.json`;
const COLORS = { mavi: 'mavi', pembe: 'pembe', mor: 'mor', kirmizi: 'kirmizi', 'kırmızı': 'kirmizi' };
let tags = {};
try { tags = JSON.parse(fs.readFileSync(FILE)); }
catch (e) { if (e.code !== 'ENOENT') { console.error('tags.json okunamadı:', e.message); process.exit(1); } }
// önce geçici dosyaya yazılır: yarıda kesilirse eski liste bozulmaz
const save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(tags)); fs.renameSync(FILE + '.tmp', FILE); };
const warn = () => process.env.RAILWAY_ENVIRONMENT_NAME && !process.env.RAILWAY_VOLUME_MOUNT_PATH
  ? '\n⚠️ Volume bağlı değil: yeniden deploy edilince etiketler silinir.' : '';
const isOwner = id => (process.env.OWNER_ID || '').split(/[\s,;]+/).includes(String(id));   // birden fazla ID: 111,222
const tagOf = id => tags[id] || (isOwner(id) ? { t: 'KURUCU', c: 'mavi' } : null);
const HELP = 'Etiket ver: /tag ID renk İsim\nÖrnek: /tag 123456789 pembe VIP\nRenkler: mavi, pembe, mor, kırmızı\nSil: /tagsil ID\nListe: /taglar\nKişi kendi ID’sini bota /id yazarak öğrenir.';

// bir etiket komutuysa yanıt metnini, değilse null döner
function command(from, text) {
  const [cmd, id, color, ...name] = text.trim().split(/\s+/);
  if (!['/tag', '/tagsil', '/taglar'].includes(cmd)) return null;
  if (!isOwner(from)) return 'Bu komutu sadece bot sahibi kullanabilir.';
  if (cmd === '/taglar')
    return Object.entries(tags).map(([i, x]) => `${i}: [${x.t}] ${x.c}`).join('\n').slice(0, 4000) || 'Henüz etiket yok.';
  if (!/^\d{3,20}$/.test(id || '')) return HELP;
  if (cmd === '/tagsil') { delete tags[id]; save(); return `${id} etiketi silindi.`; }
  const c = COLORS[(color || '').toLocaleLowerCase('tr')], t = name.join(' ').replace(/[[\]]/g, '').slice(0, 16);
  if (!c || !t) return HELP;
  tags[id] = { t, c }; save();
  return `${id} artık [${t}] (${c}).` + warn();
}
module.exports = { tagOf, command, isOwner };
