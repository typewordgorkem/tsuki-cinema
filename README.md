# Tsuki 🌙

[Oda aç](https://typewordgorkem.github.io/tsuki-cinema/) · [Tarayıcı testleri](https://github.com/typewordgorkem/tsuki-cinema/actions)

Ev sahibi dahil beş kişilik film ve oyun odası. Görüntülü görüşme, eşzamanlı oynatma ve ekran yayını aynı sayfada çalışır.

## Doğrudan davet

1. **Oda aç** bağlantısına gir. **Davet et → Bağlantıyı kopyala** ile üretilen özel adresi paylaş. Ana sayfa adresi her açılışta yeni bir oda oluşturur.
2. Sekmeyi açık tut. Davetli, bağlantıyı güncel bir masaüstü tarayıcıda açar. Hesap ve eklenti gerekmez. Tarayıcı otomatik sesi engellerse sayfaya dokun.
   İlk girişte takma ad ve avatar seçilir. Profil bu tarayıcıda saklanır ve alttaki **Profil** düğmesiyle değiştirilir. Seçilen fotoğraf 96×96 JPEG olarak küçültülür ve yalnızca odadakilere gönderilir.
3. Kamera ve mikrofon ayrı ayrı açılır. Kapatmak cihazın ilgili medya izini durdurur. Kulaklık kullanılması önerilir.
   Netflix veya Apple TV gibi ayrı sekmede açılan bir platforma geçince kameralar ve mikrofon/kamera düğmeleri her zaman üstte duran küçük bir pencerede kalır. Chrome, Edge ve Helium bunu kamera ya da mikrofon açıkken sekme değişince kendiliğinden yapar; alttaki **Yüzen pencere** düğmesiyle elle de açılır. Firefox yalnızca düğmeyle açar, Safari tek bir kamerayı yüzdürür.
   Alt çubuktaki gülen yüz düğmesi tepki menüsünü açar. Gönderilen tepki, gönderenin adıyla birlikte herkesin ekranında yükselip kaybolur. Hareket azaltma ayarı açıksa tepki yerinde belirip söner.
   Konuşma balonu düğmesi sohbeti açar. Mesajlar yalnızca o an odada olanlara gider, sunucuda veya tarayıcıda saklanmaz. Sohbet kapalıyken gelen mesajlar sayaçla ve kısa bir bildirimle gösterilir.
4. **Film seç** ile gömülmesine izin verilen YouTube, Vimeo ya da Twitch (kanal veya video) bağlantısı ya da doğrudan HTTPS MP4, WebM veya M4V adresi gir. Her cihaz kendi oynatıcısını çalıştırır. Video bitince YouTube önerileri kapatılır; yerine **Baştan oynat** ve **Başka video seç** çıkar. Netflix, Prime Video, Disney+ gibi servisler gömülmeye izin vermez, onlar kendi sekmesinde açılır. Videoyu başlatan kişi **Altyazı ekle** ile SRT veya VTT dosyası ekleyebilir; altyazı herkeste aynı anda görünür. Klavye: boşluk veya K oynat/duraklat, ←/→ 5 sn, J/L 10 sn, M sessiz, F tam ekran. Herkes durdurup ileri sarabilir. Birinin videosu yüklenirken takılırsa herkes onu bekler, sonra birlikte devam edilir. Tsuki Sync kuruluysa ev sahibinin YouTube’da seçtiği kalite davetlilere de uygulanır. Bağlantısı yavaş olan davetli ⚙ menüsünden yalnızca kendisi için düşürebilir. Tarayıcıların oynatabildiği kodekler farklı olabilir.
5. Yerel dosya paylaşımında dosyayı seçen kişi oynatmayı yönetir. Bu seçenek video.captureStream destekleyen tarayıcılarda görünür. Netflix ve diğer korumalı servislerde aşağıdaki sekme modunu kullan.

## Sekme eşitleme

Katalogdaki 20 servis için bağlantı kısayolu bulunur. Adres kutusuna yapıştırılan dizi, film veya bölüm bağlantısı sorgu parametreleri temizlenerek herkese aynen açılır. Hesap, profil ve ödeme sayfaları paylaşılmaz; bunların yerine servisin ana sayfası açılır. Paramount+, Hulu ve Peacock Türkiye'den açılmadığı için seçildiklerinde uyarı gösterilir. Katalogda görünmek, ilgili servisin tüm oynatıcılarında komut eşitlemesinin doğrulandığı anlamına gelmez. Üyelik, bölge, reklamlar, dil ve içerik erişimi her izleyicinin hesabına bağlıdır.

1. Davetli **Film sekmesi hazırla** ile boş bir bekleme sekmesi açar ve odaya döner. Düğme **✓ Film sekmesi hazır** olur; tekrar basınca sekme kapanır. YouTube ve ekran yayını için gerekmez. Ev sahibi **Film seç** ile platform seçtiğinde herkes sağlayıcının kendi sitesini kullanır. Otomatik açılış engellenirse **Platformu aç** düğmesine bas.
2. Netflix için giriş sayfası veya adres kutusuna yapıştırılan başlık bağlantısı açılır. Herkes kendi hesabında aynı bölümü açıp duraklatır. Tanınmayan platformlar için **Diğer platformlar** seçilir ve izleyiciler siteyi kendisi açar.
3. Kurulumsuz kullanımda **Birlikte say** ortak geri sayımı başlatır. Herkes aynı anda oynatsın.
4. Otomatik komut eşitlemesi için her bilgisayarda [Tsuki Sync](https://typewordgorkem.github.io/tsuki-cinema/web/tsuki-sync.zip) arşivini çıkar. Chrome’da `chrome://extensions` → Geliştirici modu → Paketlenmemiş öğe yükle ile klasörü seç. Kaynaklar [extension](extension) dizinindedir.
5. Eklenti simgesine önce Tsuki odasında, sonra film sekmesinde bas. ODA ve ▶ rozetleri etkin sekmeleri gösterir. Tekrar basarak bağlantıyı kes. Tam sayfa geçişi sonrasında tekrar bağlamak gerekebilir.

Eklenti tarayıcının standart HTML video denetimlerini kullanır. Görüntüyü yakalamaz. DRM, hesap veya ödeme denetimlerini değiştirmez. Gölge DOM içindeki ve aynı sitenin çerçevesindeki oynatıcıları bulur. Netflix'te ileri sarma Netflix'in kendi oynatıcısı üzerinden yapılır. Twitch gibi canlı yayınlarda yalnızca oynat ve duraklat eşitlenir. Site oynatıcıyı başka bir alan adındaki çerçevede çalıştırıyorsa veya komutları reddediyorsa geri sayımı kullan.

Hesapsız denenebilen servislerde eşitleme gerçek sayfalarda denendi: YouTube, puhutv ve tabii'de oynatma, duraklatma, sarma ve yerel değişikliklerin bildirilmesi çalıştı. Twitch canlı yayınında oynat ve duraklat çalıştı. Vimeo otomatik tarayıcıya bot doğrulaması gösterdiği, Plex ve Crunchyroll oynatma için giriş istediği için denenemedi. Ücretli servisler hesap olmadan denenemedi. Otomatik testte iki ayrı Chromium profili, gölge DOM ve çerçeve içindeki örnek oynatıcı kullanılır.

## Oyun yayını

- **Yayın aç** menüsünde varsayılan 1080p60 hedefi için video bit hızı üst sınırı 16 Mbit/s olarak ayarlanır. 720p60 ve 720p30 yalnızca sen seçersen kullanılır. Ekran, pencere veya sekme seçeneklerini işletim sistemi ve tarayıcı sunar. Paylaşım ekranındaki ses seçeneğini de işaretle. Mikrofon için alt çubuktaki düğmeyi kullan.
- Yayın göstergesi göndericinin WebRTC ölçümünü gösterir. Kalite seçenekleri hedeftir. Kodlayıcı, ekran yenileme hızı, oyun yükü, alıcı ve ağ aktarım hızını etkiler. Donanım kodlaması garanti edilmez. Kamera isteği 480×360, 15 FPS düzeyindedir.
- Linux'ta Chrome tüm ekranın sesini yalnızca `--enable-features=PulseaudioLoopbackForScreenShare` ile başlatılınca verir (Arch'ta `~/.config/chrome-flags.conf` dosyasına eklenebilir). Sonra paylaşım penceresinde Tüm ekran → **Sistem sesini paylaş**'ı aç. Tek sekme paylaşımında ses bu ayar olmadan da gelir.
- Tarayıcı sistem sesini sunmuyorsa **Ses ve OBS kaynaklarını listele** ile alternatif giriş seç. Bu düğme cihaz adlarını almak için kamera ve mikrofon izinlerini ister ve geçici izleri hemen kapatır. Seçtiğin ses girişinin gerçekten oyun sesini taşıdığını kontrol et.
- **CachyOS / PipeWire** için proje kökünde `./scripts/game-audio.sh` çalıştır. Kaynakları yenile ve oyun sesi olarak Tsuki_Game_Audio seç. Terminalde Enter kaynağı kaldırır. İsteğe bağlı olarak `pactl list short sinks` ile bulduğun çıkış adını betiğe argüman verebilirsin. Bu çıkıştaki bildirimler ve görüşme dahil tüm sesler paylaşılır. Yankı olmaması için oyunu ve görüşmeyi ayrı çıkışlara yönlendir.
- **OBS** için OBS Studio'da sanal kamerayı başlat. Cihazları listele, OBS Virtual Camera seç ve görüntüyü paylaş. OBS sahnesinin sesi için ayrıca sanal ses girişi gerekir. macOS'ta sistemin ekran kaydı ve ses izinlerini kontrol et. Bu yol görüntüyü tarayıcıda yeniden sıkıştırır.
- **OBS ile ekran kartından yayın** yalnızca kendi sunucunda (MediaMTX ile, aşağıdaki Mac kurulumu) görünür. OBS görüntüyü NVENC gibi donanım kodlayıcıyla bir kez sıkıştırır ve WHIP ile sunucuya gönderir; izleyiciler WHEP ile aynı akışı yeniden kodlamadan alır. İşlemciye neredeyse yük binmez. OBS'te Ayarlar → Yayın: Hizmet **WHIP**, Sunucu yayın penceresindeki adres, Bearer Token boş; Çıkış → Video kodlayıcı **NVIDIA NVENC H.264**. Sonra **OBS yayınını odada aç** ve OBS'te Yayını Başlat. Adres bu tarayıcıya özeldir ve değişmez; OBS bir kez ayarlanır, misafirler adresi yayın başlayınca alır.
- **Yayını durdur** paylaşımı bitirir. Sekmeyi kapatmak veya kırmızı düğme görüşmeyi de bitirir.


**Kodek** seçimi otomatikte tarayıcı ekran kartıyla kodlayabildiği AV1, H.264 veya VP9'u kullanır; donanım yoksa tarayıcının varsayılanı kalır. AV1 aynı bit hızında daha net görüntü verir ama donanım kodlayıcı yoksa işlemciyi yorar. Seçilen kodek yalnızca izleyicinin tarayıcısı da destekliyorsa kullanılır, aksi halde varsayılana dönülür. Yayın çubuğu kullanılan kodeği gösterir.

Sağ üstteki ☀/☾ düğmesi açık ve koyu tema arasında geçiş yapar. Seçim tarayıcıda hatırlanır; ilk açılışta sistem teması kullanılır. Yanındaki TR/EN düğmesi arayüz dilini Türkçe ile İngilizce arasında değiştirir; ilk açılışta tarayıcı dili kullanılır.

## Kalabalık oda

Oda bir ev sahibi ve en fazla dört davetliden oluşur. Ev sahibi davetleri doğrular ve oda mesajlarını iletir. Görüntü ve ses her katılımcı arasında doğrudan akar. Ev sahibi ayrılırsa oda kapanır.

Katılımcı kutusunun üzerine gelince veya dokununca o kişinin ses seviyesi ayarlanır. Ekran yayınını izleyenler yayın sesini sağ üstteki sürgüyle ayarlar. Ev sahibi **Çıkar** ile bir katılımcıyı odadan çıkarır. Çıkarılan sekme tekrar bağlanmaz. Davet bağlantısı aynı kaldığı için sayfayı yenileyen kişi yeniden girebilir. Kalıcı olarak dışarıda tutmak için yeni oda aç.

Her izleyici için ayrı bir bağlantı kurulur. Yayın yapan kişi görüntüyü her izleyici için ayrı kodlar. 1080p60 yayında izleyici başına bit hızı paylaştırılır ve 6,4 Mbit/s altına düşmez. Dört izleyicili 1080p60 yayın için yaklaşık 26 Mbit/s yükleme hızı ve güçlü bir işlemci gerekir. Bağlantı yetmezse 720p60 seç.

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


### Mac'te kalıcı sunucu

[deploy/macos/install.sh](deploy/macos/install.sh) Docker Desktop kurulu bir Mac'te uygulamayı ve OBS yayınları için MediaMTX'i konteynerde, TURN aktarıcısını launchd ajanı olarak çalıştırır. Hepsi oturum açıldığında kendiliğinden başlar. Güncellemek için repoyu çekip betiği tekrar çalıştır.

```bash
PUBLIC_IP=<modemin genel IP'si> LAN_IP=<Mac'in ev ağı IP'si> deploy/macos/install.sh
```

Modemde iki ayar gerekir. HTTPS adresi için Mac'teki 8374 portunu bir alan adına yayınla; Keenetic'te bu KeenDNS web uygulaması yayınıdır. TURN için UDP ve TCP 3478 ile UDP 49160–49200 aralığını, OBS yayınları için UDP 8189'u Mac'e yönlendir. Aktarıcı yalnızca genel IP adreslerine aktarım yapar, ev ağına erişim vermez. Ortak anahtar `~/.config/tsuki/turn-secret` dosyasında durur.

## Bağlantı ve gizlilik

Davet anahtarı adresin # bölümündedir. Davet bağlantısına sahip ilk dört kişi odaya katılır. Beşinci davetli oda dolu uyarısı alır. Linki gizli tut. Oda sahibi sayfayı yenilerse yeni davet gerekir. Statik sürüm PeerJS Cloud kullanır. Her iki modda da WebRTC ağ geçişi için üçüncü taraf STUN/TURN altyapısı kullanılabilir. Doğrudan bağlantı karşı tarafa IP adresini gösterebilir. Kısıtlı ağlarda bağlantı başarısız olabilir. WebRTC medyası şifreli taşınır. Uygulama kayıt tutmaz. YouTube seçildiğinde YouTube oynatıcısı yüklenir.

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
node tests/group.cjs
node tests/pip.cjs  # Yüzen pencere
node tests/latency.cjs  # Yayın gecikmesini ölçer
MOVIE=/tmp/movie.webm node tests/sync.cjs  # Bağlantılı video eşitlemesini ölçer
node tests/youtube.cjs  # İnternet gerekir, CI'da çalışmaz
node tests/quality.cjs  # YouTube kalite eşitlemesi, internet gerekir
node tests/embeds.cjs  # Vimeo ve Twitch, internet ve Google Chrome gerekir
node tests/studio.cjs  # OBS aktarımı; sunucu MEDIA_URL ile, MediaMTX deploy/macos/mediamtx.yml ile çalışmalı
node tests/motion.cjs
HEIGHT=720 node tests/motion.cjs
```

Hareket testi sentetik bir görüntü kullanır. Oyun performansını ölçmek için gerçek yayındaki sayacı kontrol et. Dosya testi için GitHub Actions iş akışında üretilen WebM örneğine bak.

PeerJS 1.5.5 tarayıcı paketi ve lisansı vendor klasöründedir.

### İsteğe bağlı TURN aktarımı

Kısıtlı ağlarda kendi sunucunda coturn REST kimlik doğrulaması kullanabilirsin. Özel kurulumda önce ters vekilde kimlik doğrulama etkinleştir. Siteye erişebilen herkes geçici aktarım yetkisi alır. Sunucu ortamına TURN_URL (örneğin `turn:turn.example.com:3478`) ve coturn ile ortak TURN_SECRET değerini ver. Ortak anahtarı kaynak koduna ekleme. Sunucu altı saatlik kimlik bilgileri üretir. Sadece aktarıcı üzerinden bağlanmak için TURN_ONLY=1 kullanılabilir. Bu modda yayın trafiği kendi aktarıcının bant genişliğini tüketir. GitHub Pages sürümü bu ayarları okumaz.

Linux ve macOS için önerilen tarayıcı güncel Chrome. Safari, kamera veya mikrofon izni verilmeden yerel ağ adreslerini paylaşmaz. Aynı ağdaki iki cihaz Safari ile bağlanamazsa önce mikrofonu aç.
