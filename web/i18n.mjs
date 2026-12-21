// Every user-facing string lives here as [Turkish, English].
// Static HTML uses data-i18n / data-i18n-attr; script code calls t().
const D = {
  "mix.title": ["Ses ayarları", "Audio controls"],
  "mix.movie": ["Video sesi", "Video sound"],
  "mix.local": [
    "Bu ayarlar yalnızca senin duyduğun sesi değiştirir.",
    "Only you hear these changes.",
  ],
  "mix.provider": [
    "Filmin sesini açık olduğu sekmeden ayarla.",
    "Adjust the film’s sound in the tab where it plays.",
  ],
  "mix.empty": [
    "Video başlayınca veya biri odaya katılınca sesi buradan ayarlayabilirsin.",
    "When a video starts or someone joins, adjust the sound here.",
  ],
  "mix.device": [
    "Cihazının ses düğmelerini kullan.",
    "Use your device’s volume buttons.",
  ],
  "mix.mute": ["Videonun sesini kapat", "Mute video"],
  "mix.unmute": ["Videonun sesini aç", "Unmute video"],
  "file.toggle": ["Oynat / Duraklat", "Play / Pause"],
  "file.left": [
    "Dosyayı paylaşan kişi ayrıldı. Dosya artık oynatılamıyor.",
    "The person sharing the file left, so it can no longer play.",
  ],
  "layout.panel": ["Katılımcılar", "Participants"],
  "layout.hide": ["Kameraları gizle", "Hide cameras"],
  "layout.move": [
    "Sürükle veya başka bir köşeye taşı",
    "Drag or tap to change corners",
  ],
  "layout.size": ["Kamera boyutu", "Camera size"],
  "demo.list": ["Sıra", "Queue"],
  "demo.note": [
    "Demo · Mesajlarını yalnızca sen görürsün",
    "Demo · Only you can see your messages",
  ],
  "demo.queue": ["Sıradakiler", "Up next"],
  "demo.empty": ["Sıra boş", "Queue is empty"],
  "request.allow": ["İzin ver", "Allow"],
  "request.reject": ["Reddet", "Decline"],
  "request.wait": [
    "Ev sahibinin onayı bekleniyor",
    "Waiting for host approval",
  ],
  "request.no": ["İsteğin kabul edilmedi.", "Your request wasn’t accepted."],
  "request.busy": [
    "Şu an açılamadı. Yeniden isteyebilirsin.",
    "That couldn’t open right now. You can ask again.",
  ],
  "request.screen": [
    "{name} ekranını paylaşmak istiyor.",
    "{name} wants to share their screen.",
  ],
  "request.file": [
    "{name} bir video paylaşmak istiyor.",
    "{name} wants to share a video file.",
  ],
  "request.link": [
    "{name} yeni bir video açmak istiyor · {raw}",
    "{name} wants to switch videos · {raw}",
  ],
  "queue.full": ["Sıra dolu", "Queue is full"],
  "lang.switch": ["İngilizceye geç", "Switch to Turkish"],
  close: ["Kapat", "Close"],
  "theme.light": ["Açık temaya geç", "Switch to light theme"],
  "theme.dark": ["Koyu temaya geç", "Switch to dark theme"],

  "status.connecting": ["Bağlanıyor…", "Connecting…"],
  "status.invite": ["Arkadaşların bekleniyor", "Waiting for guests"],
  "status.host": ["Ev sahibi bekleniyor…", "Waiting for the host…"],
  "status.joining": ["Odaya katılıyor…", "Joining the room…"],
  "status.people": ["{n} kişi odada", "{n} people in the room"],
  "status.left": ["Ayrıldın", "You left"],
  "status.again": ["Yeniden bağlanıyor…", "Reconnecting…"],
  "toast.lost": [
    "Odayla bağlantı koptu. Yeniden bağlanıyor…",
    "Lost the connection to the room. Reconnecting…",
  ],
  "toast.full": [
    "Oda dolu. Yer açılırsa kendiliğinden katılacaksın.",
    "The room is full. You’ll join by yourself when a seat opens.",
  ],
  "status.full": ["Oda dolu", "The room is full"],
  "status.removed": [
    "Ev sahibi seni odadan çıkardı",
    "The host removed you from the room",
  ],
  "status.renew": ["Yeni oda için sayfayı yenile", "Reload to open a new room"],
  "status.failed": ["Bağlantı kurulamadı", "Couldn't connect"],
  "status.invalid": [
    "Davet bağlantısı hatalı. Yenisini iste.",
    "This invite link doesn’t work. Ask for a new one.",
  ],
  "mode.local": ["Özel oda", "Private room"],
  "mode.direct": ["Doğrudan bağlantı", "Direct connection"],

  "follow.set": ["Film sekmesi hazırla", "Set up film tab"],
  "follow.ready": ["✓ Film sekmesi hazır", "✓ Film tab ready"],
  "follow.tipOn": ["Kapatmak için tıkla", "Click to close it"],
  "follow.tipOff": [
    "Ev sahibinin seçtiği platform bu sekmede açılır.",
    "The service your host picks will open in this tab.",
  ],
  invite: ["Davet et", "Invite"],

  "guide.aria": ["Başlangıç rehberi", "Getting started guide"],
  "guide.prev": ["Önceki adım", "Previous step"],
  "guide.skip": ["Rehberi kapat", "Close the guide"],
  "guide.host": ["Ev sahibi", "Host"],
  "guide.guest": ["Davetli", "Guest"],
  "guide.permHelp": ["İzin yardımı", "Permission help"],
  "guide.close": ["Kapat", "Close"],
  "guide.skipStep": ["Atla", "Skip"],
  "guide.retry": ["Yeniden dene", "Try again"],
  "guide.granted": ["İzin verildi", "Permission granted"],
  "guide.grantedBody": [
    "Şimdi yeniden deneyebilirsin.",
    "You can try again now.",
  ],
  "guide.s1.host": ["Odan hazır", "Your room is ready"],
  "guide.s1.hostBody": [
    "Oda bağlantını en fazla dört arkadaşınla paylaş. Bu sekmeyi açık tut.",
    "Share the link with up to four friends. Keep this tab open.",
  ],
  "guide.s2": ["Konuşmak ister misin?", "Want to talk?"],
  "guide.s2Body": [
    "Mikrofonunu aç. Yankı olursa kulaklık tak.",
    "Turn on your mic. If you hear an echo, use headphones.",
  ],
  "guide.s2Cta": ["Mikrofonu aç", "Turn on mic"],
  "guide.s3": ["Kameranı ayarla", "Set up your camera"],
  "guide.s3Body": [
    "İstersen kameran kapalı da kalabilir.",
    "You can leave your camera off if you like.",
  ],
  "guide.s3Cta": ["Kamerayı aç", "Turn on camera"],
  "guide.s4.platform": ["Birlikte başlatın", "Start together"],
  "guide.s4.platformBody": [
    "Herkes aynı filmi açıp duraklatsın. Eklentin yoksa geri sayımı kullan.",
    "Everyone opens the same film and pauses it. No extension? Use the countdown.",
  ],
  "guide.s4.host": ["Ne izlemek istersin?", "What do you want to watch?"],
  "guide.s4.hostBody": [
    "Video bağlantısını yapıştır ya da bir platform seç. Ekranını paylaşmak için “Yayın aç”a dokun.",
    "Paste a video link or pick a service. To share your screen, choose Start streaming.",
  ],
  "guide.s4.guest": ["Odaya katıldın", "You’re in"],
  "guide.s4.guestBody": [
    "Bir video seçebilir ya da arkadaşının seçmesini bekleyebilirsin.",
    "Pick a video or wait for a friend to choose one.",
  ],
  "guide.gotIt": ["Anladım", "Got it"],

  "platform.small": ["AYRI SEKMEDE İZLE", "WATCH IN ANOTHER TAB"],
  "platform.about": [
    "Filmi kendi hesabınla ayrı bir sekmede aç. Kameranı ve mikrofonunu buradan yönetebilirsin.",
    "Open the film in another tab with your own account. Your camera and mic controls stay here.",
  ],
  "platform.open": ["Platformu aç ↗", "Open service ↗"],
  "platform.count": ["Geri sayımı başlat", "Start countdown"],
  "platform.go": ["Oynat!", "Play!"],
  "platform.setup": ["Tsuki Sync nasıl kurulur?", "How to set up Tsuki Sync"],
  "platform.other": ["Diğer platform", "Other service"],
  "platform.noAddon": [
    "Eklentin yoksa geri sayım bitince oynat.",
    "Without the extension, press play when the countdown ends.",
  ],
  "platform.you": ["Sekmen bağlı", "Your tab is connected"],
  "platform.youWait": ["Film sekmeni bağla", "Connect your film tab"],
  "platform.more": ["{n} kişi daha bağlı", "{n} more connected"],
  "platform.moreWait": [
    "Diğer izleyiciler bekleniyor",
    "Waiting for the others",
  ],
  "platform.players": ["{n} kişi bağlı", "{n} people connected"],
  "platform.blocked": [
    "Film sekmesinde oynat düğmesine bas.",
    "Press play in the film tab.",
  ],
  "platform.noTab": [
    "Tarayıcı yeni sekmeyi engelledi. Bu site için açılır pencerelere izin verip yeniden dene.",
    "Your browser blocked the new tab. Allow pop-ups for this site and try again.",
  ],
  "platform.noTab2": [
    "Film için “Platformu aç” düğmesine bas.",
    "Choose Open service to open the film.",
  ],
  "platform.tabTitle": ["Tsuki · Film sekmesi", "Tsuki · Film tab"],
  "platform.tabBody": [
    "Tsuki odasına dönebilirsin. Ev sahibi bir platform seçince burada açılacak.",
    "You can go back to Tsuki. The service your host picks will open here.",
  ],

  "welcome.a": ["Bu gece ne", "What shall we"],
  "welcome.b": ["izliyoruz?", "watch tonight?"],
  "film.choose": ["Film seç", "Choose a film"],
  "stream.stop": ["Yayını durdur", "Stop streaming"],
  unlock: ["İzlemeye başla", "Start watching"],
  "stream.obsWait": ["Yayın bekleniyor…", "Waiting for the stream…"],
  "stream.obs": ["Canlı yayın", "Live stream"],
  "stream.file": ["Video dosyası", "Video file"],
  "stream.ready": ["Yayın hazır", "Stream ready"],
  "stream.target": ["Seçilen", "Selected"],
  "stream.sound": ["Ses açık", "Sound on"],
  "stream.mute": ["Ses yok", "No sound"],

  "profile.edit": ["Profili düzenle", "Edit profile"],
  you: ["Sen", "You"],
  own: ["{name} · sen", "{name} · you"],
  waiting: ["Bekleniyor", "Waiting…"],
  "peer.name": ["Katılımcı", "Guest"],
  "peer.volume": ["Katılımcının sesi", "Participant volume"],
  "peer.volumeOf": ["Ses seviyesi · {name}", "Volume for {name}"],
  "peer.kick": ["Çıkar", "Remove"],
  "peer.kickAsk": [
    "{name} odadan çıkarılsın mı?",
    "Remove {name} from the room?",
  ],
  "peer.someone": ["Biri", "Someone"],
  "peer.left": ["{name} ayrıldı", "{name} left"],
  "peer.joined": ["{name} katıldı", "{name} joined"],

  "mic.on": ["Mikrofonu aç", "Turn on mic"],
  "mic.off": ["Mikrofonu kapat", "Turn off mic"],
  "cam.on": ["Kamerayı aç", "Turn on camera"],
  "cam.off": ["Kamerayı kapat", "Turn off camera"],
  float: [
    "Kameraları küçük pencerede göster",
    "Show cameras in a small window",
  ],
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
    "Önce birinin kamerasını açması gerekiyor.",
    "Someone needs to turn on a camera first.",
  ],
  "mic.fail": ["Mikrofon açılamadı.", "Couldn’t turn on the microphone."],
  "mic.lost": [
    "Mikrofonun bağlantısı kesildi. Seni duyamıyorlar.",
    "Your microphone disconnected. Others can’t hear you.",
  ],
  "cam.lost": ["Kameranın bağlantısı kesildi.", "Your camera disconnected."],
  "cam.fail": ["Kamera açılamadı.", "Couldn’t turn on the camera."],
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
    "Odaya dört arkadaşını davet edebilirsin. Ev sahibi sayfayı yenilerse yeni bağlantı gerekir.",
    "Invite up to four friends. If the host reloads the page, you’ll need a new link.",
  ],
  "help.avTitle": ["Mikrofon ve kamera", "Microphone and camera"],
  "help.av": [
    "Alttaki düğmelerle kameranı ve mikrofonunu açıp kapat. Yankı olursa kulaklık tak.",
    "Use the buttons below to control your mic and camera. If you hear an echo, try headphones.",
  ],
  "help.mix": [
    "Hoparlör simgesinden videoyu ve her kişiyi ayrı ayrı ayarla. Biri dosya veya ekran paylaşıyorsa sesi iki katına kadar açabilirsin. Bu ayarlar yalnızca sende geçerli.",
    "Open Audio controls to adjust the video and each person separately. When someone shares a file or screen, you can turn it up to twice as loud. Only you hear these changes.",
  ],
  "help.view": [
    "Kameraları da görmek için Tsuki’nin tam ekran düğmesine bas. Katılımcılar düğmesiyle kamera panelini açabilirsin.",
    "Use Tsuki’s full-screen button to keep cameras in view. Open Participants to bring up the camera panel.",
  ],
  "help.film": [
    "Herkes videoyu duraklatabilir, sarabilir ve sıraya yeni video ekleyebilir. Filmi değiştirmek için ev sahibinin onayı gerekir.",
    "Anyone can pause, seek or add to the queue. Guests need the host’s approval to replace the current film.",
  ],
  "help.castTitle": ["Yayın aç", "Start streaming"],
  "help.cast": [
    "Paylaşım penceresinde ses seçeneği çıkarsa aç. Yayında ses yoksa “Ses ekle”ye bas.",
    "If the sharing window has an audio option, turn it on. No sound? Choose Add audio.",
  ],
  "help.float": [
    "Tarayıcın destekliyorsa başka sekmelerde de kameraları küçük bir pencerede görebilirsin.",
    "If your browser supports it, keep cameras in view while you use other tabs.",
  ],
  "help.keysTitle": ["Klavye kısayolları", "Keyboard shortcuts"],
  "help.keys": [
    "Boşluk veya K oynatır ya da duraklatır. ←/→ ile 5, J/L ile 10 saniye sar. M video sesini, C altyazıyı, F tam ekranı açıp kapatır.",
    "Space or K to play or pause. Skip 5 seconds with ←/→ or 10 seconds with J/L. M toggles video sound, C subtitles and F full screen.",
  ],
  "help.restart": ["Rehberi yeniden göster", "Show the guide again"],
  "guide.tab": ["Film sekmesini hazırla", "Prepare the film tab"],
  "guide.tabBody": [
    "Film için ayrı bir sekme aç. Odayı burada açık tut.",
    "Open the film in another tab. Keep this room open.",
  ],
  "footer.off": ["Kamera ve mikrofon başta kapalı", "Camera and mic start off"],

  "toast.copied": ["Davet bağlantısı kopyalandı", "Invite link copied"],
  "toast.media": [
    "Sesli ve görüntülü görüşme başlatılamadı. Başka bir ağ dene.",
    "Couldn’t connect audio and video. Try another network.",
  ],
  "toast.mediaLost": [
    "Ses ve görüntü kesildi.",
    "Audio and video disconnected.",
  ],
  "toast.tap": ["Sesi açmak için ekrana dokun", "Tap the screen to hear sound"],
  "toast.build": [
    "Odada farklı Tsuki sürümleri açık. Sorun çıkarsa yeni bir oda açmak çözebilir.",
    "People here have different versions of Tsuki. If something goes wrong, a new room may fix it.",
  ],
  "toast.slow": [
    "Hâlâ bağlanmaya çalışıyoruz. Ev sahibinin odayı açık tuttuğundan emin ol.",
    "Still connecting. Check that the host has the room open.",
  ],
  "end.left": ["Odadan ayrıldın", "You left the room"],
  "end.new": ["Yeni oda aç", "Open a new room"],

  "cast.title": ["Yayın aç", "Start streaming"],
  "cast.quality": ["Görüntü kalitesi", "Video quality"],
  "cast.unsupported": [
    "Bu tarayıcı ekran paylaşımını desteklemiyor. Bilgisayarda dene.",
    "This browser can’t share your screen. Try a desktop browser.",
  ],
  "cast.cancelled": [
    "Paylaşımı iptal ettin. İstersen tekrar deneyebilirsin.",
    "Sharing canceled. You can try again.",
  ],
  "cast.cameraSource": ["Kamera veya OBS", "Camera or OBS"],
  "cast.codecFallback": [
    "Seçtiğin biçim kullanılamıyor. Otomatik seçim açık.",
    "That format is unavailable. Tsuki will choose one automatically.",
  ],
  "cast.sharp": ["1080p · En net görüntü", "1080p · Sharpest picture"],
  "cast.smooth": ["720p · Akıcı görüntü", "720p · Smooth motion"],
  "cast.voice": ["360p · Zayıf internet için", "360p · For slow internet"],
  "net.title": ["Bağlantı durumu", "Connection details"],
  "net.direct": ["Doğrudan", "Direct"],
  "net.relay": ["Sunucu üzerinden", "Via server"],
  "net.rtt": ["Gecikme {n} ms", "Delay {n} ms"],
  "net.tip": [
    "Ses gecikiyorsa kameranı kapat. Yayın açan kişi 360p’yi de deneyebilir. Gerçek gecikme biraz daha yüksek olabilir.",
    "If voices lag, turn off your camera. Whoever is streaming can also try 360p. The actual delay may be a little higher.",
  ],
  "cast.eco": ["720p · Daha az veri", "720p · Uses less data"],
  "cast.advanced": ["Gelişmiş görüntü ayarları", "Advanced video settings"],
  "cast.codec": ["Video biçimi", "Video format"],
  "cast.codecAuto": ["Otomatik (önerilen)", "Automatic (recommended)"],
  "cast.codecAV1": ["AV1", "AV1"],
  "cast.codecH264": ["H.264", "H.264"],
  "cast.add": ["Ses ekle", "Add audio"],
  "cast.inputs": ["Ses kaynaklarını göster", "Show audio sources"],
  "cast.monitor": [
    "En kolayı: yayını durdur, yeniden paylaşırken ses seçeneğini aç. O seçenek yoksa aşağıdan bilgisayar sesini veren bir kaynak seç. Bildirim sesleri de duyulabilir. Arkadaşların kendi sesini duyarsa kulaklık tak.",
    "Easiest fix: stop the stream and turn on audio when you share again. If there’s no such option, pick a source below that carries your computer’s sound. Notifications may be heard too. If friends hear themselves, use headphones.",
  ],
  "cast.script": [
    "dosyasını indirip terminalde bash game-audio.sh komutuyla çalıştır. Ses kaynaklarından Tsuki_Game_Audio’yu seç. Yayın boyunca terminali açık tut.",
    "works on Linux. Download it, run bash game-audio.sh in a terminal and select Tsuki_Game_Audio. Keep the terminal open while sharing.",
  ],
  "cast.sound": ["Yayın sesi", "Stream audio"],
  "cast.soundAuto": ["Ekran veya sekme sesi", "Screen or tab audio"],
  "cast.soundNone": ["Kapalı", "Off"],
  "cast.devices": [
    "Ses kaynaklarını ve kameraları göster",
    "Show audio sources and cameras",
  ],
  "cast.help": [
    "Paylaşım penceresinde ses seçeneği çıkarsa aç. Mikrofonun ayrı açılır.",
    "If the sharing window has an audio option, turn it on. Your mic is separate.",
  ],
  "cast.helpDevices": [
    "Bulunan cihazlar listelere eklendi.",
    "Your devices are now in the lists.",
  ],
  "cast.helpPerm": [
    "Cihaz bulunamadı. Tarayıcıda mikrofon ve kamera iznini açıp yeniden dene.",
    "No devices found. Allow microphone and camera access in your browser, then try again.",
  ],
  "cast.helpFail": [
    "Bu kaynak açılamadı. Başka bir kaynak seç veya tarayıcı izinlerini kontrol et.",
    "Couldn’t open that source. Try another one or check browser permissions.",
  ],
  "cast.noSound": [
    "Yayında ses yok. Eklemek için “Ses ekle”ye bas.",
    "The stream has no sound. Choose Add audio to fix it.",
  ],
  "cast.soundLost": [
    "Yayının sesi kesildi. “Ses ekle”ye basarak yeniden ekleyebilirsin.",
    "The stream lost its sound. Choose Add audio to bring it back.",
  ],
  "cast.strained": [
    "Bilgisayarın bu kalitede zorlanıyor. Yayını 720p ile yeniden açmayı dene.",
    "Your computer is struggling at this quality. Try sharing again at 720p.",
  ],
  "cast.drm": [
    "Netflix gibi platformlarda ekran siyah görünebilir. “Film seç”e bas; herkes filmi kendi sekmesinde açar.",
    "Netflix and similar services may show a black screen. Use Choose a film instead, so everyone opens it in their own tab.",
  ],
  "cast.display": [
    "Ekran, pencere veya sekme seç",
    "Choose a screen, window or tab",
  ],
  "cast.obsShare": ["Kamera görüntüsünü paylaş", "Share camera video"],
  "cast.obsTitle": ["OBS ile yayın", "Stream with OBS"],
  "cast.obs1": [
    "OBS’de Ayarlar → Yayın bölümünü aç. Servis olarak WHIP’i seç.",
    "In OBS, open Settings → Stream. Set Service to WHIP.",
  ],
  "cast.obs2": [
    "Aşağıdaki adresi Sunucu alanına yapıştır. Bearer Token boş kalsın.",
    "Paste the address below into Server. Leave Bearer Token blank.",
  ],
  "cast.obs3": [
    "Çıkış bölümünde ekran kartına uygun H.264 kodlayıcıyı seç. NVIDIA için NVENC, AMD için AMD, Intel için QSV. Hiçbiri yoksa x264.",
    "Under Output, pick the H.264 encoder for your graphics card: NVENC for NVIDIA, AMD for AMD, QSV or QuickSync for Intel. If you see none of these, use x264.",
  ],
  "cast.obs4": [
    "Yayını Başlat’a bas. Sonra aşağıdan yayını odada göster.",
    "Click Start Streaming, then show the stream in the room below.",
  ],
  "cast.obsAddress": ["OBS sunucu adresi", "OBS server address"],
  "cast.obsCopy": ["Adresi kopyala", "Copy address"],
  "cast.obsOpen": ["Yayını odada göster", "Show stream in room"],
  "cast.obsCopied": ["OBS adresi kopyalandı", "OBS address copied"],

  "setup.intro": [
    "Birlikte izlemek için herkes kendi Chrome tarayıcısına Tsuki Sync’i kursun.",
    "Each viewer needs to install Tsuki Sync in Chrome.",
  ],
  "setup.download": ["Eklentiyi indir", "Download the extension"],
  "setup.unzip": [
    "ve ZIP dosyasını bir klasöre çıkar.",
    "and unzip it into a folder.",
  ],
  "setup.s2a": ["Adres çubuğuna", "Type"],
  "setup.s2b": [
    "yaz. Geliştirici modunu aç. “Paketlenmemiş öğe yükle” düğmesiyle manifest.json dosyasının olduğu klasörü seç.",
    "in the address bar. Turn on Developer mode. Select Load unpacked and choose the folder containing manifest.json.",
  ],
  "setup.s3": [
    "Uzantılar menüsünden Tsuki Sync’i sabitle. Oda sekmesinde simgesine bas. ODA veya ROOM yazısını görmelisin.",
    "Pin Tsuki Sync in the Extensions menu. Click its icon in the room tab. Look for ROOM or ODA.",
  ],
  "setup.s4": [
    "Film sekmesinde videoyu oynatıp duraklat. Aynı simgeye bas. ▶ görünüyorsa bağlantı hazır.",
    "In the film tab, play the video and pause it. Click the same icon. A ▶ means you’re connected.",
  ],
  "setup.s5": [
    "Herkes bağlanınca bir kişinin oynatması yeter. Sayfayı yenilersen sekmeleri yeniden bağla.",
    "Once everyone is connected, one person presses play. If you reload, connect the tabs again.",
  ],
  "setup.help": [
    "Ünlem görürsen simgenin üzerine gel. Önce odayı, sonra filmi bağla. Olmazsa geri sayımı kullan.",
    "If you see !, hover over the icon for details. Connect the room first, then the film. If that doesn’t work, try the countdown.",
  ],

  "picker.title": ["Film seç", "Choose a film"],
  "picker.label": ["Video bağlantısını yapıştır", "Paste a video link"],
  "queue.add": ["Sıraya ekle", "Add to queue"],
  "queue.remove": ["Kaldır", "Remove"],
  "queue.only": [
    "Sıraya eklemek için odada açılabilen bir video bağlantısı gir.",
    "Paste a link to a video that plays in the room.",
  ],
  "picker.watch": ["Birlikte izle", "Watch together"],
  "picker.note": [
    "YouTube, Vimeo ve Twitch videolarını burada izleyebilirsin. Netflix için herkes kendi hesabıyla ayrı bir sekme açar.",
    "Watch YouTube, Vimeo and Twitch here. For Netflix, each person signs in to their own account in a separate tab.",
  ],
  "picker.any": ["Listede olmayan bir platform", "A service not listed here"],
  "picker.file": ["Cihazından video paylaş", "Share a video from your device"],
  "picker.fileNote": [
    "Film bitene kadar bu sekmeyi kapatma.",
    "Keep this tab open until the film ends.",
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
    "Bu bağlantı burada açılamıyor. YouTube, Vimeo veya Twitch bağlantısı dene.",
    "This link can’t play here. Try a YouTube, Vimeo or Twitch link.",
  ],
  "picker.badVimeo": ["Vimeo bağlantısını kontrol et", "Check the Vimeo link"],
  "picker.badTwitch": [
    "Twitch kanal veya video bağlantısı gir",
    "Enter a Twitch channel or video link",
  ],
  "embed.load": ["Oynatıcı yüklenemedi", "Couldn’t load the player"],

  "share.title": ["Davet bağlantısı", "Invite link"],
  "share.note": [
    "Bağlantıyı yalnızca davet edeceğin kişilerle paylaş. Bu sekmeyi açık tut.",
    "Only share this link with your guests. Keep this tab open.",
  ],
  "share.copy": ["Bağlantıyı kopyala", "Copy link"],

  "profile.title": ["Profilin", "Your profile"],
  "profile.note": [
    "Arkadaşların seni bu ad ve resimle görecek.",
    "This is how you’ll appear to others in the room.",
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
    "Yalnızca odadakiler mesajlarını görebilir. Tsuki sohbeti kaydetmez.",
    "Only people in this room can see your messages. Tsuki doesn’t save the chat.",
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
    "YouTube videoyu açamadı. Yeniden dene veya başka bir video seç.",
    "YouTube couldn’t play this video. Try again or pick another one.",
  ],
  "video.fail": [
    "Video açılamadı. Başka bir dosya veya bağlantı dene.",
    "Couldn’t open the video. Try another file or link.",
  ],
  "q.auto": ["otomatik", "auto"],
  "q.changed": [
    "Ev sahibinin görüntü kalitesi: {q}. Video takılırsa ⚙ menüsünden düşür.",
    "Host’s video quality: {q}. If the video stutters, lower it in ⚙.",
  ],
  "q.chose": [
    "Ev sahibinin görüntü kalitesi: {q}. Seninkini ⚙ menüsünden değiştirebilirsin.",
    "Host’s video quality: {q}. You can change yours in ⚙.",
  ],
  "video.loading": [
    "{name} için video yükleniyor…",
    "Waiting for {name}’s video to load…",
  ],

  "perm.device.mic": ["Mikrofon", "Microphone"],
  "perm.device.cam": ["Kamera", "Camera"],
  "perm.device.display": ["Ekran paylaşımı", "Screen sharing"],
  "perm.https": [
    "Odayı https:// ile başlayan bir bağlantıdan aç.",
    "Open the room with a link that starts with https://.",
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
  "perm.displayFail": [
    "Ekran paylaşımı başlatılamadı. Başka bir pencere veya ekran seçip yeniden dene.",
    "Couldn’t start screen sharing. Try a different window or screen.",
  ],
  "perm.display": [
    "Ekranı, pencereyi ya da sekmeyi seçip “Paylaş”a bas. Ses seçeneği yoksa ayrı bir ses kaynağı seç.",
    "Choose a screen, window or tab and press Share. If there’s no audio option, select a separate audio source.",
  ],
  "perm.kde": [
    " İkinci bir pencere açılırsa orada da paylaşımı onayla.",
    " If a second window opens, confirm sharing there too.",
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
    "Bu platforma Türkiye’den erişim sınırlı olabilir. Herkesin erişebildiğini kontrol et.",
    "Access from Türkiye may be limited. Check that everyone can open this service.",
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
