// Every user-facing string lives here as [Turkish, English].
// Static HTML uses data-i18n / data-i18n-attr; script code calls t().
const D = {
  "file.toggle": ["Oynat / Duraklat", "Play / Pause"],
  "file.left": [
    "Dosyayı paylaşan kişi ayrıldı. Dosyayı yeniden seç.",
    "The person sharing the file left. Choose the file again.",
  ],
  "layout.panel": ["Katılımcı paneli", "Participants"],
  "layout.hide": ["Kameraları gizle", "Hide cameras"],
  "layout.move": ["Sürükle veya köşe değiştir", "Drag or switch corners"],
  "layout.size": ["Kamera boyutu", "Camera size"],
  "demo.list": ["Sıra", "Queue"],
  "demo.note": [
    "Örnek oda · Mesajlar yalnızca burada görünür",
    "Preview room · Messages stay on this device",
  ],
  "demo.queue": ["Sıradakiler", "Up next"],
  "demo.empty": ["Sıra boş", "Queue is empty"],
  "request.allow": ["İzin ver", "Allow"],
  "request.reject": ["Reddet", "Decline"],
  "request.wait": [
    "Ev sahibinin onayı bekleniyor",
    "Waiting for host approval",
  ],
  "request.no": [
    "İstek kapandı. İçerik değişmedi.",
    "Request closed. Nothing changed.",
  ],
  "request.screen": [
    "{name} ekranını paylaşmak istiyor.",
    "{name} wants to share their screen.",
  ],
  "request.file": [
    "{name} bir dosya oynatmak istiyor.",
    "{name} wants to play a file.",
  ],
  "request.link": [
    "{name} yeni bir video açmak istiyor · {raw}",
    "{name} wants to switch videos · {raw}",
  ],
  "queue.full": ["Sıra dolu", "Queue is full"],
  "lang.switch": ["Dili İngilizceye çevir", "Switch to Turkish"],
  close: ["Kapat", "Close"],
  "theme.light": ["Açık temaya geç", "Switch to light theme"],
  "theme.dark": ["Koyu temaya geç", "Switch to dark theme"],

  "status.connecting": ["Bağlanıyor…", "Connecting…"],
  "status.invite": ["Davetli bekleniyor", "Waiting for guests"],
  "status.host": ["Ev sahibi bekleniyor…", "Waiting for the host…"],
  "status.joining": ["Odaya katılıyor…", "Joining the room…"],
  "status.people": ["{n} kişi odada", "{n} people in the room"],
  "status.left": ["Ayrıldın", "You left"],
  "status.full": ["Oda dolu", "The room is full"],
  "status.removed": [
    "Ev sahibi seni odadan çıkardı",
    "The host removed you from the room",
  ],
  "status.renew": ["Yeni oda için sayfayı yenile", "Reload to open a new room"],
  "status.failed": ["Bağlantı kurulamadı", "Couldn't connect"],
  "status.invalid": ["Geçersiz bağlantı", "Invalid link"],
  "mode.local": ["Kendi sunucun", "Your own server"],
  "mode.direct": ["Doğrudan bağlantı", "Direct connection"],

  "follow.set": ["Film sekmesi hazırla", "Prepare film tab"],
  "follow.ready": ["✓ Film sekmesi hazır", "✓ Film tab ready"],
  "follow.tipOn": ["Kapatmak için tıkla", "Click to close it"],
  "follow.tipOff": [
    "Ev sahibi Netflix gibi bir platform seçince film bu sekmede kendiliğinden açılır",
    "When the host picks a service like Netflix, the film opens in this tab by itself",
  ],
  invite: ["Davet et", "Invite"],

  "guide.aria": ["Başlangıç rehberi", "Getting started guide"],
  "guide.prev": ["Önceki adım", "Previous step"],
  "guide.skip": ["Rehberi kapat", "Close the guide"],
  "guide.host": ["Ev sahibi", "Host"],
  "guide.guest": ["Davetli", "Guest"],
  "guide.permHelp": ["İzin yardımı", "Permission help"],
  "guide.next": ["Devam", "Continue"],
  "guide.close": ["Kapat", "Close"],
  "guide.finish": ["Bitir", "Finish"],
  "guide.skipStep": ["Atla", "Skip"],
  "guide.check": ["İzni kontrol et", "Check the permission"],
  "guide.retry": ["Yeniden dene", "Try again"],
  "guide.granted": ["İzin verildi", "Permission granted"],
  "guide.grantedBody": [
    "Şimdi yeniden deneyebilirsin.",
    "You can try again now.",
  ],
  "guide.s1.host": ["Odan hazır", "Your room is ready"],
  "guide.s1.hostBody": [
    "Özel bağlantıyı kopyala, en fazla dört kişiye gönder ve bu sekmeyi açık tut.",
    "Copy the private link, send it to up to four people and keep this tab open.",
  ],
  "guide.s2": ["Sesini paylaş", "Share your voice"],
  "guide.s2Body": [
    "İstersen mikrofonunu aç. Kulaklık yankıyı önler.",
    "Turn on your mic if you want to talk. Headphones prevent echo.",
  ],
  "guide.s2Cta": ["Mikrofonu aç", "Turn on mic"],
  "guide.s3": ["Kameranı ayarla", "Set up your camera"],
  "guide.s3Body": [
    "Kameranı açabilir veya bu adımı atlayabilirsin.",
    "Turn on your camera or skip this step.",
  ],
  "guide.s3Cta": ["Kamerayı aç", "Turn on camera"],
  "guide.s4.platform": ["Aynı bölümü aç", "Open the same episode"],
  "guide.s4.platformBody": [
    "Aynı bölümü açıp duraklatın. Tsuki Sync kullanmıyorsanız geri sayımla başlayın.",
    "Pause on the same episode. Use the countdown if you don’t have Tsuki Sync.",
  ],
  "guide.s4.host": ["Ne izlemek istersin?", "What do you want to watch?"],
  "guide.s4.hostBody": [
    "Film seç’ten bir servis seç ya da video adresini yapıştır. Oyun için Yayın aç’ı kullan.",
    "Choose a service under Choose a film, or paste a video link. For a game, use Start streaming.",
  ],
  "guide.s4.guest": ["Filmi bekle", "Wait for the film"],
  "guide.s4.guestBody": [
    "Ev sahibi bir film seçince burada başlar; senin bir şey yapman gerekmez.",
    "It starts here when the host picks a film; there's nothing you need to do.",
  ],
  "guide.gotIt": ["Anladım", "Got it"],

  "platform.small": ["SEKME EŞİTLEME", "TAB SYNC"],
  "platform.about": [
    "Herkes aynı bölümü kendi hesabıyla açsın. Film bu sayfada oynatılmaz; kamera ve mikrofon burada çalışmaya devam eder.",
    "Everyone opens the same episode with their own account. The film doesn't play on this page; camera and mic stay on here.",
  ],
  "platform.open": ["Platformu aç ↗", "Open platform ↗"],
  "platform.count": ["Birlikte say", "Count down together"],
  "platform.go": ["Oynat!", "Play!"],
  "platform.setup": ["Otomatik eşitleme kurulumu ↗", "Set up automatic sync ↗"],
  "platform.other": ["Diğer platform", "Other service"],
  "platform.noAddon": [
    "Eklenti olmadan izlemek için geri sayımı başlat.",
    "To watch without the extension, start the countdown.",
  ],
  "platform.you": ["Sekmen bağlı", "Your tab is connected"],
  "platform.youWait": ["Sekmen bekleniyor", "Waiting for your tab"],
  "platform.more": ["{n} izleyici daha bağlı", "{n} more connected"],
  "platform.moreWait": [
    "Diğer izleyiciler bekleniyor",
    "Waiting for the others",
  ],
  "platform.players": ["{n} oynatıcı bağlı", "{n} players connected"],
  "platform.blocked": [
    "Oynatmayı film sekmesinden başlat.",
    "Start playback from the film tab.",
  ],
  "platform.noTab": [
    "Sekme açılamadı. Platformu aç düğmesine bas.",
    "Couldn't open a tab. Press Open platform.",
  ],
  "platform.noTab2": [
    "Film sekmesini açmak için Platformu aç düğmesine bas.",
    "Press Open platform to open the film tab.",
  ],
  "platform.tabTitle": ["Tsuki · Film sekmesi", "Tsuki · Film tab"],
  "platform.tabBody": [
    "Film sekmesi hazır. Tsuki odasına dön. Ev sahibi platform seçince bu sekmede açılacak.",
    "The film tab is ready. Go back to the Tsuki room. It will open here once the host picks a service.",
  ],

  "welcome.a": ["Bu gece ne", "What shall we"],
  "welcome.b": ["izliyoruz?", "watch tonight?"],
  "film.choose": ["Film seç", "Choose a film"],
  "stream.stop": ["Yayını durdur", "Stop streaming"],
  "stream.volume": ["Yayın sesi", "Stream volume"],
  unlock: ["İzlemeye başla", "Start watching"],
  "stream.obsWait": ["OBS yayını bekleniyor…", "Waiting for the OBS stream…"],
  "stream.obs": ["OBS yayını", "OBS stream"],
  "stream.file": ["Dosya paylaşımı", "File sharing"],
  "stream.ready": ["Yayın hazır", "Stream ready"],
  "stream.target": ["Hedef", "Target"],
  "stream.sound": ["Ses açık", "Sound on"],
  "stream.mute": ["Ses yok", "No sound"],

  "profile.edit": ["Profili düzenle", "Edit profile"],
  you: ["Sen", "You"],
  own: ["{name} · sen", "{name} · you"],
  waiting: ["Bekleniyor", "Waiting…"],
  "peer.name": ["Katılımcı", "Guest"],
  "peer.volume": ["Katılımcı ses seviyesi", "Guest volume"],
  "peer.volumeOf": ["{name} ses seviyesi", "{name} volume"],
  "peer.kick": ["Çıkar", "Remove"],
  "peer.kickAsk": [
    "{name} odadan çıkarılsın mı?",
    "Remove {name} from the room?",
  ],
  "peer.someone": ["Biri", "Someone"],
  "peer.left": ["{name} ayrıldı", "{name} left"],
  "peer.joined": ["{name} katıldı", "{name} joined"],

  "mic.on": ["Mikrofonu aç", "Turn on microphone"],
  "mic.off": ["Mikrofonu kapat", "Turn off microphone"],
  "cam.on": ["Kamerayı aç", "Turn on camera"],
  "cam.off": ["Kamerayı kapat", "Turn off camera"],
  float: ["Yüzen pencere", "Floating window"],
  "yt.ended": ["Video bitti", "The video has ended"],
  "subs.toggle": ["Altyazıyı göster veya gizle", "Show or hide subtitles"],
  "subs.earlier": [
    "Altyazıyı 0,5 sn erken göster",
    "Show subtitles 0.5 s earlier",
  ],
  "subs.later": ["Altyazıyı 0,5 sn geç göster", "Show subtitles 0.5 s later"],
  "subs.add": ["Altyazı ekle", "Add subtitles"],
  "subs.added": ["Altyazı herkese eklendi", "Subtitles added for everyone"],
  "subs.bad": [
    "Altyazı okunamadı. 600 KB'tan küçük bir SRT veya VTT dosyası seç.",
    "Couldn’t read the subtitles. Choose an SRT or VTT file under 600 KB.",
  ],
  "yt.again": ["Baştan oynat", "Play again"],
  "yt.next": ["Başka video seç", "Choose another video"],
  "float.none": [
    "Yüzen pencere için önce bir kamera açılmalı",
    "Turn on a camera first to float it",
  ],
  "mic.fail": [
    "Mikrofon açılamadı. Tarayıcı izinlerini kontrol et.",
    "Couldn't turn on the microphone. Check your browser permissions.",
  ],
  "cam.fail": [
    "Kamera açılamadı. Tarayıcı izinlerini kontrol et.",
    "Couldn't turn on the camera. Check your browser permissions.",
  ],
  react: ["Tepki gönder", "Send a reaction"],
  "react.label": ["Tepki {e}", "Reaction {e}"],
  chat: ["Sohbet", "Chat"],
  exit: ["Odadan ayrıl", "Leave the room"],
  "cast.open": ["Yayın aç", "Start streaming"],
  wide: ["Tam ekran", "Fullscreen"],
  profileBtn: ["Profil", "Profile"],
  helpGuide: ["Yardım", "Help"],
  info: ["Yardım", "Help"],
  "help.title": ["Tsuki nasıl kullanılır?", "How Tsuki works"],
  "help.invite": [
    "Özel bağlantıyı en fazla dört kişiye gönder. Bu sekmeyi açık tut; yenilersen yeni davet gerekir.",
    "Send the private link to up to four people. Keep this tab open; after a reload you need a new invite.",
  ],
  "help.avTitle": ["Mikrofon ve kamera", "Microphone and camera"],
  "help.av": [
    "Alttaki düğmelerle aç ve kapat. Tarayıcı izni bir kez sorar. Kulaklık yankıyı önler.",
    "Turn them on and off with the buttons below. The browser asks for permission once. Headphones prevent echo.",
  ],
  "help.film": [
    "Video bağlantısını yapıştır. Sonraki video için Film seç → Sıraya ekle’yi kullan. Netflix gibi servislerde herkes kendi sekmesini Tsuki Sync ile bağlayabilir.",
    "Paste a video link. For the next video, use Choose a film → Add to queue. For services like Netflix, each viewer can link their own tab with Tsuki Sync.",
  ],
  "help.castTitle": ["Yayın aç", "Start streaming"],
  "help.cast": [
    "Paylaşım penceresinde varsa ses seçeneğini aç. Ses gelmezse yayın çubuğundan Ses ekle’yi seç.",
    "Enable audio in the share dialog when available. If the stream is silent, choose Add audio on the stream bar.",
  ],
  "help.float": [
    "Başka sekmeye geçince kameralar ve mikrofon düğmesi küçük, hep üstte duran bir pencerede kalır.",
    "When you switch to another tab, the cameras and the mic button stay in a small window on top.",
  ],
  "help.keysTitle": ["Klavye", "Keyboard"],
  "help.keys": [
    "Boşluk veya K oynat/duraklat · ←/→ 5 sn · J/L 10 sn · M sessiz · C altyazı · F tam ekran",
    "Space or K play/pause · ←/→ 5 s · J/L 10 s · M mute · C subtitles · F full screen",
  ],
  "help.restart": ["Rehberi yeniden göster", "Show the guide again"],
  "guide.tab": ["Film sekmesini hazırla", "Prepare the film tab"],
  "guide.tabBody": [
    "Ev sahibi bir platform seçti. Boş bir sekme hazırla; film orada kendiliğinden açılır. Sonra buraya dön.",
    "The host picked a service. Prepare a blank tab and the film opens there by itself. Then come back here.",
  ],
  "footer.off": ["Kamera ve mikrofon başta kapalı", "Camera and mic start off"],

  "toast.copied": ["Davet bağlantısı kopyalandı", "Invite link copied"],
  "toast.media": [
    "Medya bağlantısı kurulamadı. Başka bir ağ dene.",
    "Couldn't set up the media connection. Try another network.",
  ],
  "toast.mediaLost": ["Medya bağlantısı koptu", "The media connection dropped"],
  "toast.tap": ["Sesi açmak için ekrana dokun", "Tap the screen to hear sound"],
  "toast.build": [
    "Odadakiler farklı bir sürüm kullanıyor. Sorun çıkarsa herkes sayfayı yenilesin.",
    "People in the room are on a different version. If something breaks, everyone should reload.",
  ],
  "toast.slow": [
    "Bağlantı gecikirse iki tarafta da mikrofon iznini kontrol et.",
    "If connecting takes long, check the microphone permission on both sides.",
  ],
  "end.left": ["Odadan ayrıldın", "You left the room"],
  "end.new": ["Yeni oda aç", "Open a new room"],

  "cast.title": ["Yayın aç", "Start streaming"],
  "cast.quality": ["Görüntü kalitesi", "Video quality"],
  "cast.voice": [
    "360p · 15 FPS · Ses öncelikli",
    "360p · 15 FPS · Voice first",
  ],
  "net.title": ["Bağlantı durumu", "Connection details"],
  "net.direct": ["Doğrudan", "Direct"],
  "net.relay": ["Aktarıcı", "Relay"],
  "net.rtt": ["Medya gidiş dönüşü {n} ms", "Media round trip {n} ms"],
  "net.chat": ["Mesaj gidiş dönüşü {n} ms", "Message round trip {n} ms"],
  "net.audio": ["Ses tamponu {n} ms", "Audio buffer {n} ms"],
  "net.tip": [
    "Ses gecikiyorsa yayını 360p ile yeniden başlatmayı veya kamerayı kapatmayı dene. Bu değerler toplam ses gecikmesini göstermez.",
    "If voices lag, try restarting the stream at 360p or turning off the camera. These figures do not measure total voice delay.",
  ],
  "cast.eco": ["720p · 30 FPS · Hafif", "720p · 30 FPS · Light"],
  "cast.codec": ["Kodek", "Codec"],
  "cast.codecAuto": [
    "Otomatik · varsa donanım kodlayıcı",
    "Automatic · hardware encoder if available",
  ],
  "cast.codecAV1": [
    "AV1 · en net görüntü, işlemciyi en çok yorar",
    "AV1 · sharpest picture, heaviest on the CPU",
  ],
  "cast.codecH264": ["H.264 · en hafif", "H.264 · lightest"],
  "cast.add": ["Ses ekle", "Add audio"],
  "cast.inputs": ["Ses girişlerini listele", "List audio inputs"],
  "cast.monitor": [
    "Ekran sesi için bir sanal ses girişi seç. Bu çıkıştaki her ses yayına gider. Yankıyı önlemek için görüşmeyi başka bir çıkışa yönlendir.",
    "Choose a loopback input for screen audio. Everything on that output will be shared. Route the call to another output to prevent echo.",
  ],
  "cast.script": [
    "dosyasını indirip terminalde bash game-audio.sh komutuyla çalıştır. Girişleri listele ve Tsuki_Game_Audio seç. Yayın boyunca terminali açık tut.",
    "works with PipeWire-Pulse or PulseAudio. Download it, run bash game-audio.sh, list inputs and choose Tsuki_Game_Audio. Keep the terminal open while sharing.",
  ],
  "cast.sound": ["Oyun sesi", "Game sound"],
  "cast.soundAuto": ["Ekran veya sekme sesi", "Screen or tab audio"],
  "cast.soundNone": ["Kapalı", "Off"],
  "cast.devices": [
    "Ses ve OBS kaynaklarını listele",
    "List audio and OBS sources",
  ],
  "cast.help": [
    "Sistem sesini de paylaşmak için paylaşım penceresinde ses seçeneğini işaretle. Mikrofonu alt çubuktan ayrıca açabilirsin. Yankı olmaması için mümkünse yalnızca oyun sesini paylaş.",
    "To share system sound, tick the audio option in the share window. You can turn on your mic separately from the bottom bar. To avoid echo, share only the game sound if you can.",
  ],
  "cast.helpDevices": [
    "OBS için sanal kamerayı, oyun sesi için de varsa sanal ses girişini seç. Mikrofonu iki kez ekleme.",
    "For OBS, pick the virtual camera and, for game sound, the virtual audio input if you have one. Don't add your mic twice.",
  ],
  "cast.helpPerm": [
    "Cihaz izinlerini kontrol et.",
    "Check your device permissions.",
  ],
  "cast.helpFail": [
    "Kaynak açılamadı. Seçimi veya tarayıcı izinlerini kontrol et.",
    "Couldn't open the source. Check your choice or browser permissions.",
  ],
  "cast.noSound": [
    "Tarayıcı ses göndermedi. Yayın çubuğundan Ses ekle’yi seçebilirsin.",
    "The browser supplied no audio. Choose Add audio on the stream bar.",
  ],
  "cast.drm": [
    "Netflix gibi korumalı videolar ekran paylaşımında siyah görünebilir. Onlar için Film seç → sekme eşitlemeyi kullan.",
    "Protected video such as Netflix can show up black when shared. For those, use Choose a film → tab sync.",
  ],
  "cast.display": ["Ekran veya pencere seç", "Pick a screen or window"],
  "cast.obsShare": ["OBS görüntüsünü paylaş", "Share the OBS picture"],
  "cast.obsTitle": [
    "OBS ile ekran kartından yayın",
    "Stream from the graphics card with OBS",
  ],
  "cast.obsHow": [
    "Görüntüyü ekran kartının kodlayıcısı sıkıştırır; işlemci ve oyun neredeyse hiç etkilenmez. OBS’te Ayarlar → Yayın bölümünde Hizmet olarak WHIP’i seç, Sunucu alanına aşağıdaki adresi yapıştır, Bearer Token’ı boş bırak. Çıkış → Video kodlayıcı olarak NVIDIA NVENC H.264’ü seç. Sonra OBS’te Yayını Başlat’a bas.",
    "The graphics card’s encoder compresses the picture, so the CPU and the game are barely affected. In OBS, open Settings → Stream, set Service to WHIP, paste the address below as Server and leave Bearer Token empty. Under Output, set Video Encoder to NVIDIA NVENC H.264. Then press Start Streaming in OBS.",
  ],
  "cast.obsAddress": ["OBS sunucu adresi", "OBS server address"],
  "cast.obsCopy": ["Adresi kopyala", "Copy address"],
  "cast.obsOpen": ["OBS yayınını odada aç", "Show the OBS stream in the room"],
  "cast.obsCopied": ["OBS adresi kopyalandı", "OBS address copied"],

  "setup.intro": [
    "Herkes güncel Chrome kullansın. Eklenti yalnızca bağladığın iki sekmenin oynatma komutlarını eşitler.",
    "Everyone should use an up-to-date Chrome. The extension only syncs playback commands between the two tabs you connect.",
  ],
  "setup.download": ["Eklentiyi indir", "Download the extension"],
  "setup.unzip": [
    "ve ZIP dosyasını klasöre çıkar.",
    "and unzip it into a folder.",
  ],
  "setup.s2a": ["Adres çubuğuna", "Type"],
  "setup.s2b": [
    "yaz. Geliştirici modunu aç, Paketlenmemiş öğe yükle’ye bas ve manifest.json’un bulunduğu klasörü seç.",
    "in the address bar. Turn on Developer mode, click Load unpacked and pick the folder that contains manifest.json.",
  ],
  "setup.s3": [
    "Yapboz simgesinden Tsuki Sync’i sabitle. Oda sekmesindeyken simgeye bas; üzerinde ODA yazmalı.",
    "Pin Tsuki Sync from the puzzle icon. While on the room tab, click its icon; it should show ROOM.",
  ],
  "setup.s4": [
    "Herkes platform sekmesinde aynı bölümü açıp duraklatsın ve o sekmede de eklenti simgesine bassın. ▶ işareti bağlandığını gösterir.",
    "Everyone opens the same episode in the platform tab, pauses it and clicks the extension icon there too. A ▶ means it’s connected.",
  ],
  "setup.s5": [
    "Oynatıcılar bağlanınca biriniz oynatmayı başlatsın. Sayfayı yenilersen sekmeyi yeniden bağla.",
    "Once the players are connected, one of you starts playback. If you reload a page, connect that tab again.",
  ],
  "setup.help": [
    "Simgede ünlem (!) görürsen önce oda sekmesini bağla, sonra film sekmesini yeniden bağlamayı dene. Eşitleme yine olmuyorsa herkes eklentiyi sekmelerden ayırıp Birlikte say’ı kullansın.",
    "If the icon shows an exclamation mark (!), connect the room tab first, then try the film tab again. If it still won’t sync, everyone should disconnect the extension and use Count down together.",
  ],

  "picker.title": ["Film seç", "Choose a film"],
  "picker.label": [
    "YouTube, Netflix, platform ya da video bağlantısı",
    "YouTube, Netflix, other service or video link",
  ],
  "queue.add": ["Sıraya ekle", "Add to queue"],
  "queue.remove": ["Kaldır", "Remove"],
  "queue.only": [
    "Sıraya yalnızca odada oynatılabilen video bağlantıları eklenebilir.",
    "Only links that play inside the room can be queued.",
  ],
  "picker.watch": ["Birlikte izle", "Watch together"],
  "picker.note": [
    "YouTube, Vimeo ve Twitch burada oynar. Netflix gibi servisler gömülmeye izin vermediği için kendi sekmesinde açılır; herkes kendi hesabıyla girer.",
    "YouTube, Vimeo and Twitch play here. Services like Netflix don’t allow embedding, so they open in their own tab and everyone signs in with their own account.",
  ],
  "picker.any": [
    "Diğer platformlar · Sekme eşitleme",
    "Other services · Tab sync",
  ],
  "picker.file": ["Cihazdaki videoyu paylaş", "Share a video from your device"],
  "picker.fileNote": [
    "Video doğrudan diğer izleyicilere aktarılır, sunucuya yüklenmez.",
    "The video goes straight to the other viewers and is never uploaded to a server.",
  ],
  "picker.hostOnly": [
    "Platformu ev sahibi seçer.",
    "Only the host picks the service.",
  ],
  "picker.badUrl": [
    "Adres https:// ile başlamalı",
    "The address must start with https://",
  ],
  "picker.badYoutube": [
    "YouTube bağlantısını kontrol et",
    "Check the YouTube link",
  ],
  "picker.badVideo": [
    "YouTube, Vimeo, Twitch veya doğrudan MP4/WebM bağlantısı gir",
    "Enter a YouTube, Vimeo or Twitch link, or a direct MP4/WebM link",
  ],
  "picker.badVimeo": ["Vimeo bağlantısını kontrol et", "Check the Vimeo link"],
  "picker.badTwitch": [
    "Twitch kanal veya video bağlantısı gir",
    "Enter a Twitch channel or video link",
  ],
  "embed.load": ["Oynatıcı yüklenemedi", "Couldn’t load the player"],

  "share.title": ["Davet bağlantısı", "Invite link"],
  "share.note": [
    "Bu sekmeyi açık tut. Bağlantıyı yalnızca birlikte izleyeceğin kişilerle paylaş.",
    "Keep this tab open. Share the link only with people you want to watch with.",
  ],
  "share.copy": ["Bağlantıyı kopyala", "Copy link"],

  "profile.title": ["Profilin", "Your profile"],
  "profile.note": [
    "Odadaki herkes takma adını ve avatarını görür.",
    "Everyone in the room sees your nickname and avatar.",
  ],
  "profile.nick": ["Takma ad", "Nickname"],
  "profile.nickHint": ["Adın", "Your name"],
  "profile.avatar": ["Avatar", "Avatar"],
  "profile.photo": ["Fotoğraf seç", "Choose a photo"],
  "profile.enter": ["Odaya gir", "Join the room"],
  "profile.save": ["Kaydet", "Save"],
  "profile.photoFail": ["Fotoğraf açılamadı", "Couldn't open the photo"],

  "chat.title": ["Sohbet", "Chat"],
  "chat.close": ["Sohbeti kapat", "Close chat"],
  "chat.empty": [
    "Mesajlar yalnızca odadakilere gider ve kaydedilmez.",
    "Messages go only to people in the room and are not saved.",
  ],
  "chat.hint": ["Mesaj yaz", "Type a message"],
  "chat.message": ["Mesaj", "Message"],
  "chat.send": ["Gönder", "Send"],
  reactions: ["Tepkiler", "Reactions"],

  "yt.blocked": [
    "Bu video başka sitelerde oynatılamıyor",
    "This video can’t be played on other sites",
  ],
  "yt.missing": ["Video bulunamadı veya gizli", "Video not found or private"],
  "yt.link": ["YouTube bağlantısını kontrol et", "Check the YouTube link"],
  "yt.stopped": [
    "YouTube oynatıcısı hata verdi. Sayfayı yenileyip tekrar dene",
    "The YouTube player hit an error. Reload the page and try again",
  ],
  "yt.load": ["YouTube yüklenemedi", "Couldn’t load YouTube"],
  "video.fail": [
    "Video açılamadı. Biçimi ve adresi kontrol et.",
    "Couldn’t open the video. Check the format and the address.",
  ],
  "q.auto": ["otomatik", "auto"],
  "q.changed": [
    "Ev sahibi kaliteyi {q} yaptı. İnternetin yavaşsa ⚙ menüsünden kendin için düşürebilirsin.",
    "The host set the quality to {q}. If your connection is slow, you can lower it for yourself in the ⚙ menu.",
  ],
  "q.chose": [
    "Ev sahibi kaliteyi {q} seçti. ⚙ menüsünden sen de değiştirebilirsin.",
    "The host chose {q} quality. You can change it for yourself in the ⚙ menu.",
  ],
  "video.loading": [
    "{name} için video yükleniyor, bekleniyor…",
    "Waiting for {name}’s video to load…",
  ],

  "perm.device.mic": ["Mikrofon", "Microphone"],
  "perm.device.cam": ["Kamera", "Camera"],
  "perm.device.display": ["Ekran paylaşımı", "Screen sharing"],
  "perm.https": [
    "Bu özellik için oda HTTPS ile açılmalı. Yerelde denemek için localhost kullan.",
    "This feature needs the room to be opened over HTTPS. To test locally, use localhost.",
  ],
  "perm.missing": [
    "{device} bulunamadı. Cihazı bağlayıp tekrar dene.",
    "{device} not found. Connect the device and try again.",
  ],
  "perm.busy": [
    "{device} başka bir uygulamada açık olabilir. O uygulamayı kapatıp tekrar dene.",
    "{device} may be in use by another app. Close that app and try again.",
  ],
  "perm.mac": [
    " Mac’te Sistem Ayarları → Gizlilik ve Güvenlik → {where} bölümünden tarayıcıya izin ver.",
    " On a Mac, allow the browser under System Settings → Privacy & Security → {where}.",
  ],
  "perm.macScreen": [
    "Ekran ve Sistem Sesi Kaydı",
    "Screen & System Audio Recording",
  ],
  "perm.display": [
    "Ekran veya pencere seç düğmesine yeniden bas. Açılan pencerede oyunu seçip Paylaş’a bas. Ses seçeneği yoksa oyun sesi için ayrı bir giriş seç.",
    "Press Pick a screen or window again. In the window that opens, choose the game and press Share. If there’s no audio option, pick a separate input for the game sound.",
  ],
  "perm.kde": [
    " KDE’de ikinci seçim penceresinde de ekranı onayla.",
    " On KDE, also confirm the screen in the second picker window.",
  ],
  "perm.ios": [
    "Safari’de sayfa menüsünü aç → Web Sitesi Ayarları → {device} → İzin Ver. Sonra yeniden dene.",
    "In Safari, open the page menu → Website Settings → {device} → Allow. Then try again.",
  ],
  "perm.firefox": [
    "Adres çubuğunun solundaki izin simgesine tıkla ve {device} engelini × ile kaldır. Sonra yeniden dene ve İzin ver’i seç.",
    "Click the permission icon left of the address bar and remove the blocked {device} with ×. Then try again and choose Allow.",
  ],
  "perm.safari": [
    "Safari → Ayarlar → Web Siteleri → {device} bölümünde bu siteyi bulup İzin Ver’i seç.",
    "In Safari → Settings → Websites → {device}, find this site and choose Allow.",
  ],
  "perm.chrome": [
    "Adres çubuğunun solundaki simgeye tıkla → Site ayarları → {device} → İzin ver. Sonra yeniden dene.",
    "Click the icon left of the address bar → Site settings → {device} → Allow. Then try again.",
  ],

  "region.note": [
    "Bu servis Türkiye’de sunulmuyor; herkesin erişimi olmalı.",
    "This service isn’t available in Türkiye. Everyone needs access.",
  ],
  "region.hulu": [
    "Hulu adresi Disney+ sayfasına yönleniyor. ",
    "The Hulu address redirects to Disney+. ",
  ],
};
const store = (() => {
  try {
    return globalThis.localStorage;
  } catch {}
})();
const saved = store?.getItem("tsuki-lang");
export let lang =
  saved === "tr" || saved === "en"
    ? saved
    : globalThis.navigator?.language?.toLowerCase().startsWith("tr")
      ? "tr"
      : "en";
export const t = (key, vars) =>
  (D[key]?.[lang === "tr" ? 0 : 1] ?? key).replace(
    /\{(\w+)\}/g,
    (_, k) => vars?.[k] ?? "",
  );
const listeners = [];
export const onLang = (fn) => listeners.push(fn);
// Keeps a button's icon while replacing its words.
function put(el, text) {
  const icon = el.querySelector(":scope > svg");
  if (!icon) return void (el.textContent = text);
  for (const n of [...el.childNodes]) if (n !== icon) n.remove();
  el.append(text);
}
// Points an element at a new key so later switches keep it in step.
export function label(el, key) {
  el.dataset.i18n = key;
  put(el, t(key));
}
export function apply(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]"))
    put(el, t(el.dataset.i18n));
  for (const el of root.querySelectorAll("[data-i18n-attr]"))
    for (const pair of el.dataset.i18nAttr.split(";")) {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr.trim(), t(key.trim()));
    }
}
// Chrome around the page that depends on the language or the theme.
function chrome() {
  const doc = globalThis.document;
  if (!doc) return;
  doc.documentElement.lang = lang;
  const theme = doc.getElementById("theme");
  if (theme) {
    const text = t(
      doc.documentElement.classList.contains("light")
        ? "theme.dark"
        : "theme.light",
    );
    theme.setAttribute("aria-label", text);
    theme.title = text;
  }
  const button = doc.getElementById("lang");
  if (button) {
    button.textContent = lang === "tr" ? "EN" : "TR";
    button.setAttribute("aria-label", t("lang.switch"));
    button.title = t("lang.switch");
  }
}
function refresh() {
  if (!globalThis.document) return;
  apply();
  chrome();
  for (const fn of listeners) fn();
}
export function setLang(next) {
  lang = next;
  try {
    store?.setItem("tsuki-lang", next);
  } catch {}
  refresh();
}
if (globalThis.document) {
  refresh();
  addEventListener("tsuki-theme", chrome);
  document
    .getElementById("lang")
    ?.addEventListener("click", () => setLang(lang === "tr" ? "en" : "tr"));
}
