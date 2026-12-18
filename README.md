# Tsuki Cinema 🌙

[Oda aç](https://typewordgorkem.github.io/tsuki-cinema/) · [Tarayıcı testleri](https://github.com/typewordgorkem/tsuki-cinema/actions)

İki kişilik film ve oyun odası. Görüntülü görüşme, eşzamanlı oynatma ve tek izleyiciye ekran yayını aynı sayfada çalışır.

## Doğrudan davet

1. **Oda aç** bağlantısına gir. **Davet et → Bağlantıyı kopyala** ile üretilen özel adresi paylaş. Ana sayfa adresi her açılışta yeni bir oda oluşturur.
2. Sekmeyi açık tut. Davetli, bağlantıyı güncel bir masaüstü tarayıcıda açar. Hesap ve eklenti gerekmez. Tarayıcı otomatik sesi engellerse sayfaya dokun.
3. Kamera ve mikrofon ayrı ayrı açılır. Kapatmak cihazın ilgili medya izini durdurur. Kulaklık kullanılması önerilir.
4. **Film seç** ile gömülmesine izin verilen YouTube videosu veya doğrudan HTTPS MP4, WebM ya da M4V adresi gir. İki cihaz kendi oynatıcısını çalıştırır. İki kişi de durdurup ileri sarabilir. Tarayıcıların oynatabildiği kodekler farklı olabilir.
5. Yerel dosya paylaşımında dosyayı seçen kişi oynatmayı yönetir. Bu seçenek video.captureStream destekleyen tarayıcılarda görünür. Netflix ve diğer DRM korumalı hizmetler için oynatıcı entegrasyonu yoktur.

## Oyun yayını

- **Yayın aç** menüsünde varsayılan 1080p60 hedefi için video bit hızı üst sınırı 16 Mbit/s olarak ayarlanır. 720p60 ve 720p30 yalnızca sen seçersen kullanılır. Ekran, pencere veya sekme seçeneklerini işletim sistemi ve tarayıcı sunar. Paylaşım ekranındaki ses seçeneğini de işaretle. Mikrofon için alt çubuktaki düğmeyi kullan.
- Yayın göstergesi göndericinin WebRTC ölçümünü gösterir. Kalite seçenekleri hedeftir. Kodlayıcı, ekran yenileme hızı, oyun yükü, alıcı ve ağ aktarım hızını etkiler. Donanım kodlaması garanti edilmez. Kamera isteği 480×360, 15 FPS düzeyindedir.
- Tarayıcı sistem sesini sunmuyorsa **Ses ve OBS kaynaklarını listele** ile alternatif giriş seç. Bu düğme cihaz adlarını almak için kamera ve mikrofon izinlerini ister ve geçici izleri hemen kapatır. Seçtiğin ses girişinin gerçekten oyun sesini taşıdığını kontrol et.
- **CachyOS / PipeWire** için proje kökünde `./scripts/game-audio.sh` çalıştır. Kaynakları yenile ve oyun sesi olarak Tsuki_Game_Audio seç. Terminalde Enter kaynağı kaldırır. İsteğe bağlı olarak `pactl list short sinks` ile bulduğun çıkış adını betiğe argüman verebilirsin. Bu çıkıştaki bildirimler ve görüşme dahil tüm sesler paylaşılır. Yankı olmaması için oyunu ve görüşmeyi ayrı çıkışlara yönlendir.
- **OBS** için OBS Studio'da sanal kamerayı başlat. Cihazları listele, OBS Virtual Camera seç ve görüntüyü paylaş. OBS sahnesinin sesi için ayrıca sanal ses girişi gerekir. macOS'ta sistemin ekran kaydı ve ses izinlerini kontrol et. OBS girişi tarayıcı üzerinden çalışır. RTMP veya WHIP sunucusu kurulmaz.
- **Yayını durdur** paylaşımı bitirir. Sekmeyi kapatmak veya kırmızı düğme görüşmeyi de bitirir.

## Kendi sunucunda

Node.js 24 ile `npm ci --omit=dev && npm start` çalıştır veya Docker kullan.

```sh
docker build -t tsuki-cinema .
docker run --rm -p 127.0.0.1:8374:8374 tsuki-cinema
```

Yerel test için http://127.0.0.1:8374/ adresini aç. İnternetten kullanım için alan adını sunucuna yönlendir. HTTPS ve WebSocket destekleyen bir ters vekille siteyi alan adının kökünden yayınla. Örnek Caddy yapılandırması aşağıda.

```caddy
cinema.example.com {
    reverse_proxy 127.0.0.1:8374
}
```

Bu modda arayüz ve /signal bağlantı servisi aynı sunucuda çalışır. Daveti kendi alan adından oluştur. Sunucuyu özel tutmak için ters vekilde erişimi sınırlandır. Dışarıya açılan kurulumda herkes yeni oda oluşturabilir.

## Bağlantı ve gizlilik

Davet anahtarı adresin # bölümündedir. Davet bağlantısına sahip ilk kişi ikinci koltuğa yerleşir. Linki gizli tut. Oda sahibi sayfayı yenilerse yeni davet gerekir. Statik sürüm PeerJS Cloud kullanır. Her iki modda da WebRTC ağ geçişi için üçüncü taraf STUN/TURN altyapısı kullanılabilir. Doğrudan bağlantı karşı tarafa IP adresini gösterebilir. Kısıtlı ağlarda bağlantı başarısız olabilir. WebRTC medyası şifreli taşınır. Uygulama kayıt tutmaz. YouTube seçildiğinde YouTube oynatıcısı yüklenir.

## Test

```sh
npm ci
npx playwright install chromium webkit
npm test
npm start
# İkinci terminal
npm run test:rtc
node tests/ui.cjs
WEBKIT=1 node tests/ui.cjs
node tests/cast.cjs
node tests/motion.cjs
HEIGHT=720 node tests/motion.cjs
```

Hareket testi sentetik bir görüntü kullanır. Oyun performansını ölçmek için gerçek yayındaki sayacı kontrol et. Dosya testi için GitHub Actions iş akışında üretilen WebM örneğine bak.

PeerJS 1.5.5 tarayıcı paketi ve lisansı vendor klasöründedir.

### İsteğe bağlı TURN aktarımı

Kısıtlı ağlarda kendi sunucunda coturn REST kimlik doğrulaması kullanabilirsin. Özel kurulumda önce ters vekilde kimlik doğrulama etkinleştir. Siteye erişebilen herkes geçici aktarım yetkisi alır. Sunucu ortamına TURN_URL (örneğin `turn:turn.example.com:3478`) ve coturn ile ortak TURN_SECRET değerini ver. Ortak anahtarı kaynak koduna ekleme. Sunucu altı saatlik kimlik bilgileri üretir. Sadece aktarıcı üzerinden bağlanmak için TURN_ONLY=1 kullanılabilir. Bu modda yayın trafiği kendi aktarıcının bant genişliğini tüketir. GitHub Pages sürümü bu ayarları okumaz.

Linux ve macOS için önerilen tarayıcı güncel Chrome. WebKit otomasyonunda macOS üzerinde doğrudan yerel bağlantı zaman aşımına uğrayabiliyor. Safari kullanıyorsan önce kısa bir görüşme ile dene.
