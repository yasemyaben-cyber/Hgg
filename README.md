# Telegram oyun botu

1. Telegram'da @BotFather > /newbot ile bot oluştur, token'ı al.
2. Bu klasörü bir GitHub deposuna yükle (token'ı koda yazma).
3. Railway: New Project > Deploy from GitHub repo.
4. Servis > Variables: BOT_TOKEN = token
5. Servis > Settings > Networking > Generate Domain, sonra yeniden deploy et.
6. Botuna /start yaz.

Notlar
- Masalar bellekte tutulur: yeniden deploy edilince silinir. Tek kopya (replica) çalıştır.
- Piyon terfisi otomatik olarak vezire yapılır.
- Yeni oyun: chess-game.js ile aynı yapıda (seats, create, move, view) bir dosya ekle,
  server.js'deki `games` nesnesine yaz, arayüzde tahtasını çiz.
