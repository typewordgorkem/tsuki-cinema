// Every user-facing string lives here as [Turkish, English].
// Static HTML uses data-i18n / data-i18n-attr; script code calls t().
const D = {
  "mix.title": ["Ses ayarları", "Sound settings"],
  "mix.movie": ["Video sesi", "Video sound"],
  "mix.local": [
    "Bu ayarlar yalnızca senin duyduğun sesi değiştirir.",
    "Only you hear these changes.",
  ],
  "mix.duck": [
    "Biri konuşurken videonun sesini kıs",
    "Lower the video while someone talks",
  ],
  "mix.ring": ["Mesaj gelince ses çal", "Play a sound for new messages"],
  "chat.new": ["Yeni mesaj ↓", "New message ↓"],
  "mix.provider": [
    "Videonun sesini açık olduğu sekmeden ayarla.",
    "Adjust the video’s sound in the tab where it plays.",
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
  "file.seek": ["Filmde konum", "Position in the film"],
  "file.deaf": [
    "Bu dosyanın sesi tarayıcıda çalmıyor (AC3 veya DTS olabilir). AAC, MP3 veya Opus sesli bir dosya dene.",
    "The browser can’t play this file’s sound (maybe AC3 or DTS). Try a file with AAC, MP3 or Opus sound.",
  ],
  "file.left": [
    "Dosyayı paylaşan kişi ayrıldı. Dosya artık oynatılamıyor.",
    "The person sharing the file left, so it can no longer play.",
  ],
  "draw.open": ["Çiz ve not yaz", "Draw and write notes"],
  "draw.title": ["Çizimler ve notlar", "Drawings and notes"],
  "draw.pen": ["Kalem", "Pen"],
  "draw.text": ["Yazı", "Text"],
  "draw.color": ["Renk {n}", "Color {n}"],
  "draw.undo": ["Son çizimimi geri al", "Undo my last mark"],
  "draw.mine": ["Benimkileri sil", "Clear mine"],
  "draw.all": ["Hepsini sil", "Clear all"],
  "draw.share": ["Herkes görsün", "Everyone sees it"],
  "draw.close": ["Çizimi bitir", "Finish drawing"],
  "draw.hide": ["Çizimleri gizle", "Hide drawings"],
  "draw.write": ["Notunu yaz, Enter’a bas", "Type a note, press Enter"],
  "draw.full": [
    "Çizim alanı doldu. Bazılarını sil.",
    "The board is full. Clear some marks.",
  ],
  "draw.started": [
    "{name} çiziyor. Gizlemek istersen “Daha fazla” menüsünü aç.",
    "{name} is drawing. You can hide it under More.",
  ],
  "look.title": ["Kamera efekti", "Camera effect"],
  "look.none": ["Efekt yok", "No effect"],
  "look.blur": ["Arka planı bulanıklaştır", "Blur the background"],
  "look.warm": ["Sıcak", "Warm"],
  "look.cool": ["Soğuk", "Cool"],
  "look.vivid": ["Canlı", "Vivid"],
  "look.mono": ["Siyah beyaz", "Black and white"],
  "look.slow": [
    "Bilgisayarın efekte yetişemedi, efekt kapatıldı.",
    "Your computer couldn’t keep up, so the effect is off.",
  ],
  "look.slow.blur": [
    "Bilgisayarın bulanıklaştırmaya yetişemedi. Odan görünmesin diye kamera kapandı.",
    "Your computer couldn’t keep up with the blur. The camera is off so your room stays hidden.",
  ],
  "look.failed": ["Efekt açılamadı.", "The effect couldn’t start."],
  "look.failed.blur": [
    "Bulanıklaştırma açılamadı. Odan görünmesin diye kamera kapandı.",
    "The blur couldn’t start. The camera is off so your room stays hidden.",
  ],
  "view.title": ["Kameralar", "Cameras"],
  "view.over": ["Video üstünde", "Over the video"],
  "view.below": ["Videonun altında", "Below the video"],
  "view.top": ["Üstte sıralı", "Row on top"],
  "view.side": ["Yanda", "Beside it"],
  "view.grid": ["Izgara", "Grid"],
  "view.hidden": ["Gizli", "Hidden"],
  "view.pop": [
    "Videoyu küçük pencerede göster",
    "Show the video in a small window",
  ],
  "view.drag": ["Sürükle", "Drag to move"],
  "view.back": ["Videoyu büyüt", "Make the video big again"],
  "layout.hide": ["Kameraları gizle", "Hide cameras"],
  "layout.show": ["Kameraları göster", "Show cameras"],
  "layout.smaller": ["Kameraları küçült", "Smaller cameras"],
  "layout.bigger": ["Kameraları büyüt", "Bigger cameras"],
  "layout.self": ["Kendi görüntümü gizle", "Hide my own picture"],
  "layout.move": [
    "Sürükle. Köşeye yaklaşınca yapışır",
    "Drag. Near a corner it snaps in place",
  ],
  "layout.size": ["Kamera boyutu", "Camera size"],
  "request.allow": ["İzin ver", "Allow"],
  "request.late": [
    "Yeterince yanıt gelmedi. Yeniden isteyebilirsin.",
    "Not enough people answered. You can ask again.",
  ],
  "queue.twice": [
    "Bu video zaten sırada",
    "This video is already in the queue",
  ],
  "request.reject": ["Reddet", "Decline"],
  "request.wait": [
    "Ev sahibinin onayı bekleniyor",
    "Waiting for host approval",
  ],
  "request.dead": [
    "Bağlantı yok. Oda geri gelince yeniden dene.",
    "You’re offline. Try again once the room is back.",
  ],
  "request.no": ["İsteğin kabul edilmedi.", "Your request wasn’t accepted."],
  "request.busy": [
    "Bu arada başka bir video açıldı. Yeniden isteyebilirsin.",
    "Something else was put on meanwhile. You can ask again.",
  ],
  "request.asked": [
    "Önce açık olan istek yanıtlanmalı. Sonra yeniden dene.",
    "Another request is still open. Try again once it’s answered.",
  ],
  "video.goOn": ["Beklemeden devam et", "Go on without waiting"],
  "video.slow": [
    "Videon yükleniyor. Diğerleri seni bekliyor…",
    "Your video is loading. The others are waiting for you…",
  ],
  "video.waited": [
    "{name} hâlâ yüklüyor. Film devam ediyor.",
    "{name} is still loading. The film goes on.",
  ],
  "did.open": [
    "{name} yeni bir video açtı. Hazır olunca oynatın.",
    "{name} put on a new video. Press play when you’re ready.",
  ],
  "did.queued": [
    "{name} sıraya bir video ekledi",
    "{name} added a video to the queue",
  ],
  "did.stopped": ["{name} videoyu kapattı", "{name} closed the video"],
  "did.paused": ["{name} duraklattı", "{name} paused"],
  "vote.kept": [
    "Oylama bitti, video değişmiyor.",
    "The vote is over. The video stays.",
  ],
  "did.now": [
    "{name} sıradaki videoyu başlattı",
    "{name} started the next video",
  ],
  "did.held": ["{name} geri sayımı durdurdu", "{name} stopped the countdown"],
  "did.again": [
    "{name} videoyu baştan başlattı",
    "{name} started the video over",
  ],
  "did.back": [
    "Kaldığınız filme dönüldü. Hazır olunca oynatın.",
    "Back to your film. Press play when you’re ready.",
  ],
  "request.screen": [
    "{name} ekranını paylaşmak istiyor.",
    "{name} wants to share their screen.",
  ],
  "queue.full": ["Sıra dolu", "Queue is full"],
  "lang.switch": ["İngilizceye geç", "Switch to Turkish"],
  close: ["Kapat", "Close"],
  "theme.light": ["Açık temaya geç", "Switch to light theme"],
  "theme.dark": ["Koyu temaya geç", "Switch to dark theme"],

  "status.connecting": ["Bağlanıyor…", "Connecting…"],
  "status.invite": ["Arkadaşların bekleniyor", "Waiting for your friends"],
  "status.host": ["Ev sahibi bekleniyor…", "Waiting for the host…"],
  "status.joining": ["Odaya katılıyorsun…", "Joining the room…"],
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
  "status.renewed": [
    "Ev sahibi oda bağlantısını değiştirdi. Yenisini iste.",
    "The host changed the room’s link. Ask for the new one.",
  ],
  "status.moved": [
    "Bu oda başka bir sekmede açıldı",
    "This room was opened in another tab",
  ],
  hear: ["Sesi açmak için tıkla veya dokun", "Click or tap to hear sound"],
  "status.removed": [
    "Ev sahibi seni odadan çıkardı",
    "The host removed you from the room",
  ],
  "status.closed": ["Ev sahibi odayı kapattı", "The host closed the room"],
  "exit.host": [
    "Ayrılırsan oda herkes için kapanır.",
    "If you leave, the room closes for everyone.",
  ],
  "chat.offline": [
    "Mesaj gönderilmedi. Şu an bağlı kimse yok.",
    "Message not sent. Nobody is connected right now.",
  ],
  "chat.lost": [
    "{name} bağlantısını kaybetti. Son mesajların ona ulaşmamış olabilir.",
    "{name} lost the connection and may have missed your last messages.",
  ],
  "chat.unread": ["Okunmamış mesaj: {n}", "Unread messages: {n}"],
  "peer.muted": ["Mikrofonu kapalı", "Muted"],
  "queue.play": ["Şimdi oynat", "Play now"],
  "status.renew": [
    "Odan hâlâ başka bir yerde açık. Yeniden deneniyor…",
    "Your room is still open elsewhere. Trying again…",
  ],
  "status.failed": ["Bağlantı kurulamadı", "Couldn't connect"],
  "status.invalid": [
    "Davet bağlantısı hatalı. Yenisini iste.",
    "This invite link doesn’t work. Ask for a new one.",
  ],
  "mode.local": ["Özel oda", "Private room"],
  "mode.direct": ["Doğrudan bağlantı", "Direct connection"],

  invite: ["Davet et", "Invite"],

  "guide.host": ["Ev sahibi", "Host"],
  "guide.guest": ["Davetli", "Guest"],
  "guide.permHelp": ["İzin yardımı", "Permission help"],
  "guide.retry": ["Yeniden dene", "Try again"],
  "guide.granted": ["İzin verildi", "Permission granted"],
  "guide.grantedBody": [
    "Şimdi yeniden deneyebilirsin.",
    "You can try again now.",
  ],

  "platform.small": ["AYRI SEKMEDE İZLE", "WATCH IN ANOTHER TAB"],
  "platform.open": ["Platformu aç ↗", "Open service ↗"],
  sec: ["{n} sn", "{n} s"],
  "file.back": ["−10 sn", "−10 s"],
  "file.ahead": ["+10 sn", "+10 s"],
  turn: [
    "Daha büyük görmek için telefonu yan çevir.",
    "Turn your phone sideways for a bigger picture.",
  ],
  "platform.count": ["Geri sayımı başlat", "Start countdown"],
  "platform.go": ["Oynat!", "Play!"],
  "platform.setup": [
    "Otomatik oynatma için eklentiyi kur (isteğe bağlı)",
    "Set up automatic play and pause (optional)",
  ],
  "platform.other": ["Diğer platform", "Other service"],
  "platform.noAddon": [
    "Eklentiyi kurarsanız film herkeste aynı anda oynar ve durur.",
    "With the extension, the film plays and pauses for everyone at once.",
  ],
  "platform.you": ["Sekmen bağlı", "Your tab is connected"],
  "platform.youWait": ["Film sekmeni bağla", "Connect your film tab"],
  "platform.more": ["{n} kişi daha bağlı", "{n} more connected"],
  "platform.moreWait": [
    "Diğer izleyiciler bekleniyor",
    "Waiting for the others",
  ],
  "platform.players": ["{n} kişi bağlı", "{n} people connected"],
  "platform.lost": [
    "Film sekmenin bağlantısı koptu. O sekmede eklenti simgesine yeniden bas.",
    "Your film tab got disconnected. Click the extension’s icon there again.",
  ],
  "platform.lostOther": [
    "{name} film sekmesinin bağlantısını kaybetti",
    "{name}’s film tab got disconnected",
  ],
  "platform.blocked": [
    "Film sekmesinde oynat düğmesine bas.",
    "Press play in the film tab.",
  ],

  "welcome.a": ["Bu gece ne", "What shall we"],
  "welcome.b": ["izliyoruz?", "watch tonight?"],
  "film.choose": ["Film seç", "Choose a film"],
  "stream.stop": ["Paylaşımı durdur", "Stop sharing"],
  unlock: ["İzlemeye başla", "Start watching"],
  "stream.obsWait": ["Yayın bekleniyor…", "Waiting for the stream…"],
  "stream.obs": ["Canlı yayın", "Live stream"],
  "stream.guest": ["Bir arkadaşın paylaşıyor", "A friend is sharing"],
  "stream.file": ["Video dosyası", "Video file"],
  "stream.ready": ["Yayın hazır", "Stream ready"],
  "stream.target": ["Seçilen", "Selected"],
  "stream.sound": ["Ses açık", "Sound on"],
  "stream.mute": ["Ses yok", "No sound"],

  "profile.edit": ["Profili düzenle", "Edit profile"],
  you: ["Sen", "You"],
  own: ["{name} · sen", "{name} · you"],
  waiting: ["Bekleniyor", "Waiting…"],
  "peer.name": ["Davetli", "Guest"],
  "peer.volume": ["Arkadaşının sesi", "Friend’s volume"],
  "peer.volumeOf": ["Ses seviyesi · {name}", "Volume for {name}"],
  "peer.kick": ["Çıkar", "Remove"],
  "peer.kickAsk": [
    "{name} odadan çıkarılsın mı? Bağlantı değişmezse geri gelebilir.",
    "Remove {name} from the room? They can come back unless you change the link.",
  ],
  "peer.someone": ["Biri", "Someone"],
  "peer.left": ["{name} ayrıldı", "{name} left"],
  "peer.lost": [
    "{name} bağlantısını kaybetti. Geri gelmesi bekleniyor.",
    "{name} lost the connection and may be back soon.",
  ],
  "peer.joined": ["{name} katıldı", "{name} joined"],

  "mic.on": ["Mikrofonu aç", "Turn on mic"],
  "mic.off": ["Mikrofonu kapat", "Turn off mic"],
  "cam.on": ["Kamerayı aç", "Turn on camera"],
  "cam.off": ["Kamerayı kapat", "Turn off camera"],
  float: [
    "Kameraları ayrı pencerede göster",
    "Show cameras in a separate window",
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
  "mic.swapped": [
    "Mikrofonun bağlantısı kesildi. {name} ile devam ediyorsun.",
    "Your microphone disconnected. You’re now on {name}.",
  ],
  "cam.lost": ["Kameranın bağlantısı kesildi.", "Your camera disconnected."],
  "cam.fail": ["Kamera açılamadı.", "Couldn’t turn on the camera."],
  react: ["Tepki gönder", "Send a reaction"],
  "react.label": ["Tepki {e}", "Reaction {e}"],
  chat: ["Sohbet", "Chat"],
  exit: ["Odadan ayrıl", "Leave the room"],
  "cast.open": ["Ekran paylaş", "Share screen"],
  wide: ["Tam ekran", "Full screen"],
  helpGuide: ["Yardım", "Help"],
  info: ["Yardım", "Help"],
  "help.title": ["Tsuki nasıl kullanılır?", "How Tsuki works"],
  "help.invite": [
    "Odayı açan kişi “Davet et” ile dört arkadaşını çağırabilir. Bağlantı değişmez: oda sahibi Tsuki’yi yeniden açınca aynı bağlantıyla girersiniz.",
    "The host can invite up to four friends with Invite. The link never changes: once the host opens Tsuki again, the same link brings you back.",
  ],
  "help.avTitle": ["Mikrofon ve kamera", "Microphone and camera"],
  "help.av": [
    "Alttaki düğmelerle mikrofonunu ve kameranı aç veya kapat. Yankı olursa kulaklık tak.",
    "Use the buttons below to turn your mic and camera on or off. If you hear an echo, try headphones.",
  ],
  "help.mix": [
    "“Ses” düğmesinden videoyu ve her kişiyi ayrı ayrı ayarla. Biri konuşurken video kendiliğinden kısılır, bunu oradan kapatabilirsin. Biri dosya veya ekran paylaşıyorsa sesi iki katına kadar açabilirsin. Bu ayarlar yalnızca sende geçerli.",
    "Open Sound to adjust the video and each person separately. The video gets quieter while someone talks, and you can turn that off there. When someone shares a file or screen, you can turn it up to twice as loud. Only you hear these changes.",
  ],
  "help.view": [
    "Kameraların yerini ve boyutunu “Daha fazla” menüsünden seç. Oradan videonun üstüne çizim yapıp not da yazabilirsin. “Tam ekran”da kameralar ve sohbet de görünür, “Küçült” ile çıkarsın.",
    "Choose where the cameras are and how big under More. You can also draw and write notes on the video there. Full screen keeps the cameras and the chat. Leave it with Shrink.",
  ],
  "help.film": [
    "“Film seç”e bas ve videonun bağlantısını yapıştır. Herkes videoyu duraklatabilir, sarabilir ve sıraya video ekleyip oy verebilir. Oynatma hızı “Daha fazla” menüsünde ve herkes için değişir. Bir davetli filmi değiştirmek isterse odadakiler oylar, yarısından fazlası evet derse açılır.",
    "Press Choose a film and paste the video’s link. Anyone can pause, seek, add to the queue and vote on it. Playback speed is under More and changes for everyone. When a guest wants to replace the current film, the room votes and more than half must say yes.",
  ],
  "help.castTitle": ["Ekran paylaş", "Share screen"],
  "help.cast": [
    "Paylaşım penceresinde ses seçeneği çıkarsa aç. Yayında ses yoksa “Ses ekle”ye bas.",
    "If the sharing window has an audio option, turn it on. No sound? Choose Add audio.",
  ],
  "help.float": [
    "“Daha fazla” menüsünden açılır. Başka sekmedeyken de kameraları görürsün.",
    "Open it from More to keep seeing cameras while you use other tabs.",
  ],
  "help.keysTitle": ["Klavye kısayolları", "Keyboard shortcuts"],
  "help.keys": [
    "Boşluk veya K: oynat ya da duraklat. ←/→: 5 saniye, J/L: 10 saniye sar. M: video sesi. C: altyazı. T: sohbet. F: tam ekran. 1-8: tepki.",
    "Space or K: play or pause. ←/→: skip 5 seconds, J/L: skip 10 seconds. M: video sound. C: subtitles. T: chat. F: full screen. 1-8: react.",
  ],

  "toast.copied": ["Davet bağlantısı kopyalandı", "Invite link copied"],
  "toast.media": [
    "Sesli ve görüntülü görüşme başlatılamadı. Başka bir ağ dene.",
    "Couldn’t connect audio and video. Try another network.",
  ],
  "toast.mediaLost": [
    "Ses ve görüntü kesildi.",
    "Audio and video disconnected.",
  ],
  "toast.build": [
    "Odada eski ve yeni Tsuki karışık. Herkes sayfayı yenilesin.",
    "The room mixes old and new versions of Tsuki. Ask everyone to reload.",
  ],
  "toast.slow": [
    "Hâlâ bağlanmaya çalışıyoruz. Ev sahibinin odası kapalı veya bağlantı eski olabilir.",
    "Still connecting. The host’s room may be closed, or the link may be old.",
  ],
  "end.left": ["Odadan ayrıldın", "You left the room"],
  "end.new": ["Kendi odanı aç", "Open your own room"],
  "end.again": ["Odanı yeniden aç", "Open your room again"],
  "end.rejoin": ["Odaya yeniden katıl", "Join the room again"],
  "gear.title": [
    "Mikrofon ve kamerayı seç, dene",
    "Choose and test mic and camera",
  ],
  "gear.live": [
    "Şu an açıksın: burada yaptığın değişiklik odaya hemen yansır.",
    "You’re on right now: what you change here reaches the room at once.",
  ],
  "gear.note": [
    "Konuşunca çubuk oynamalı. Bu denemeyi odadakiler görmez ve duymaz.",
    "The bar should move when you talk. The room can’t see or hear this test.",
  ],
  "gear.fallback": [
    "Seçtiğin cihaz açılamadı. {name} kullanılıyor.",
    "The device you picked didn’t open. Using {name}.",
  ],
  "gear.level": ["Mikrofon seviyesi", "Microphone level"],
  "gear.try": [
    "Mikrofon ve kamerayı seç, dene",
    "Choose and test mic and camera",
  ],

  "cast.title": ["Ekranını paylaş", "Share your screen"],
  "cast.quality": ["Görüntü kalitesi", "Video quality"],
  "cast.unsupported": [
    "Bu tarayıcı ekran paylaşımını desteklemiyor. Bilgisayarda dene.",
    "This browser can’t share your screen. Try a desktop browser.",
  ],
  "cast.ended": [
    "Ekran paylaşımın sona erdi. Arkadaşların artık ekranını görmüyor.",
    "Your screen share ended. Your friends no longer see your screen.",
  ],
  "did.screen": ["{name} ekranını paylaşıyor", "{name} is sharing a screen"],
  "cast.cancelled": [
    "Paylaşımı iptal ettin. İstersen tekrar deneyebilirsin.",
    "Sharing canceled. You can try again.",
  ],
  "cast.cameraSource": ["Kamera veya OBS", "Camera or OBS"],
  "cast.cameraSound": [
    "Kameranın sesi yoktur. Ses de gitsin istersen önce “Paylaşım sesi”nden bir kaynak seç.",
    "A camera has no sound. To send some, first pick a source under “Shared sound”.",
  ],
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
  "cast.advanced": ["Kalite ve ses ayarları", "Quality and sound settings"],
  "cast.codec": ["Video biçimi", "Video format"],
  "cast.codecAuto": ["Otomatik (önerilen)", "Automatic (recommended)"],
  "cast.codecAV1": ["AV1", "AV1"],
  "cast.codecH264": ["H.264", "H.264"],
  "cast.add": ["Ses ekle", "Add audio"],
  "cast.inputs": ["Ses kaynaklarını göster", "Show audio sources"],
  "cast.monitor": [
    "En kolayı: paylaşımı durdur, yeniden paylaşırken ses seçeneğini aç. O seçenek yoksa aşağıdan bilgisayar sesini veren bir kaynak seç. Bildirim sesleri de duyulabilir. Arkadaşların kendi sesini duyarsa kulaklık tak.",
    "Easiest fix: stop sharing, then share again with audio turned on. If there’s no such option, pick a source below that carries your computer’s sound. Notifications may be heard too. If friends hear themselves, use headphones.",
  ],
  "cast.script": [
    "dosyası Linux’ta işe yarar. İndir, terminalde bash game-audio.sh komutuyla çalıştır ve ses kaynaklarından Tsuki_Game_Audio’yu seç. PipeWire’da tüm ekranı paylaşınca kendiliğinden eklenir. Paylaşım boyunca terminali açık tut.",
    "works on Linux. Download it, run bash game-audio.sh in a terminal and select Tsuki_Game_Audio. With PipeWire, sharing a whole screen adds it by itself. Keep the terminal open while sharing.",
  ],
  "cast.sound": ["Paylaşım sesi", "Shared sound"],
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
    "Paylaşımda ses yok. Eklemek için “Ses ekle”ye bas.",
    "There is no sound in your share. Choose Add audio to fix it.",
  ],
  "cast.echoes": [
    "Bu tarayıcı arkadaşlarının sesini sistem sesinden ayıramıyor. Yankı olmasın diye ses kapatıldı. Sekme paylaş, tarayıcını ve sistemini güncelle veya “Ses ekle”ye bas.",
    "This browser can’t keep your friends’ voices out of the system sound, so the sound was left out to avoid an echo. Share a tab, update your browser and system, or choose Add audio.",
  ],
  "cast.soundLost": [
    "Paylaşımın sesi kesildi. “Ses ekle” ile yeniden ekleyebilirsin.",
    "Your share lost its sound. Choose Add audio to bring it back.",
  ],
  "cast.strained": [
    "Bilgisayarın bu kalitede zorlanıyor. Yayını 720p ile yeniden açmayı dene.",
    "Your computer is struggling at this quality. Try sharing again at 720p.",
  ],
  "cast.drm": [
    "Netflix gibi platformlarda ekran siyah görünebilir. Bunun yerine oda sahibi “Film seç”ten platformu açsın; herkes kendi sekmesinde izler.",
    "Netflix and similar services may show a black screen. Ask the host to pick the service under Choose a film, so everyone watches in their own tab.",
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
    "Geri sayım çoğu zaman yeterli. Oynatma kendiliğinden eşitlensin istersen herkes bilgisayarında Chrome veya Edge’e bu eklentiyi kursun. Telefonlarda çalışmaz.",
    "The countdown is usually enough. To keep playback in sync automatically, everyone installs this extension in Chrome or Edge on a computer. It doesn’t work on phones.",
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
  "queue.added": ["Sırada", "In the queue"],
  "queue.title": ["Sıradakiler", "Up next"],
  "search.label": [
    "YouTube’da ara veya video bağlantısı yapıştır",
    "Search YouTube or paste a video link",
  ],
  "search.go": ["Ara veya izle", "Search or watch"],
  "search.title": ["YouTube sonuçları", "YouTube results"],
  "search.wait": ["Aranıyor…", "Searching…"],
  "search.none": ["Sonuç bulunamadı.", "No results."],
  "search.full": [
    "Bugünkü arama hakkı doldu. Video bağlantısını yapıştırabilirsin.",
    "Today’s searches are used up. You can still paste a video link.",
  ],
  "search.failed": [
    "Arama yapılamadı. Tekrar dene veya video bağlantısını yapıştır.",
    "Search didn’t work. Try again or paste a video link.",
  ],
  home: ["Ana ekrana dön", "Back to the home screen"],
  "home.close": [
    "Açık olan film veya paylaşım herkes için kapansın mı?",
    "Close what’s playing for everyone and go to the home screen?",
  ],
  "home.closeYes": ["Kapat ve dön", "Close and go back"],
  "home.leave": [
    "Bu odadan ayrılıp ana ekrana dönmek istiyor musun?",
    "Leave this room and go to your home screen?",
  ],
  "home.leaveYes": ["Odadan ayrıl", "Leave the room"],
  "queue.remove": ["Kaldır", "Remove"],
  "queue.by": ["{name} ekledi", "Added by {name}"],
  "queue.vote": ["Bunu izlemek istiyorum", "I want to watch this"],
  "queue.votes": ["Oy ver · {n} oy", "Vote · {n} so far"],
  "queue.up": ["Yukarı taşı", "Move up"],
  "queue.down": ["Aşağı taşı", "Move down"],
  "next.in": ["Sıradaki video {n} sn sonra", "Next video in {n} s"],
  "next.vote": [
    "Oyunu ver. Kazanan {n} sn sonra başlar",
    "Vote now. The winner starts in {n} s",
  ],
  "next.title": ["Sıradaki video için oy ver", "Vote for the next video"],
  "next.suggest": ["Oylamaya ekle", "Add to the vote"],
  "next.wait": ["Geri sayımı durdur", "Stop countdown"],
  speed: ["Oynatma hızı", "Playback speed"],
  "speed.changed": [
    "{name} oynatma hızını {rate}× yaptı",
    "{name} set the speed to {rate}×",
  ],
  "queue.only": [
    "Sıraya eklemek için odada açılabilen bir video bağlantısı gir.",
    "Paste a link to a video that plays in the room.",
  ],
  "picker.watch": ["Birlikte izle", "Watch together"],
  "picker.note": [
    "YouTube, Vimeo, Twitch ve doğrudan video dosyası (.mp4, .webm) bağlantıları burada açılır.",
    "YouTube, Vimeo, Twitch and direct video file (.mp4, .webm) links play right here.",
  ],
  "picker.any": ["Başka bir site", "Another site"],
  "picker.file": ["Cihazından video aç", "Open a video from your device"],
  "picker.fileNote": [
    "Film bitene kadar bu sekmeyi kapatma.",
    "Keep this tab open until the film ends.",
  ],
  "picker.hostOnly": [
    "Platformu ev sahibi seçer.",
    "Only the host picks the service.",
  ],
  "picker.trying": ["Bağlantı deneniyor…", "Trying the link…"],
  "picker.badUrl": [
    "Bu bir bağlantı değil. Videoyu tarayıcıda aç, adresini kopyalayıp buraya yapıştır.",
    "This isn’t a link. Open the video in your browser, copy its address and paste it here.",
  ],
  "picker.playlist": [
    "Oynatma listeleri açılmıyor. Listeden tek bir videonun bağlantısını yapıştır.",
    "Playlists don’t open here. Paste the link of one video from it.",
  ],
  "picker.badYoutube": [
    "YouTube bağlantısını kontrol et",
    "Check the YouTube link",
  ],
  "picker.badVideo": [
    "Bu bağlantı burada açılamıyor. YouTube, Vimeo, Twitch ya da .mp4 veya .webm ile biten bir bağlantı dene. Olmazsa ekranını paylaş.",
    "This link can’t play here. Try YouTube, Vimeo, Twitch or a link ending in .mp4 or .webm. Or share your screen.",
  ],
  "picker.badVimeo": ["Vimeo bağlantısını kontrol et", "Check the Vimeo link"],
  "picker.twitchClip": [
    "Twitch klipleri burada açılmıyor. Yayının veya videonun bağlantısını dene.",
    "Twitch clips don’t play here. Try the link of the stream or video.",
  ],
  "picker.badTwitch": [
    "Twitch kanal veya video bağlantısı gir",
    "Enter a Twitch channel or video link",
  ],
  "embed.load": ["Oynatıcı yüklenemedi", "Couldn’t load the player"],

  "lock.title": ["Oda şifresi", "Room password"],
  "lock.hint": ["Yeni şifre", "New password"],
  "lock.set": ["Şifre koy", "Set password"],
  "lock.change": ["Değiştir", "Change"],
  "lock.off": ["Şifreyi kaldır", "Remove password"],
  "lock.none": [
    "Şifre yok. Bağlantıyı bilen herkes girebilir.",
    "No password. Anyone with the link can come in.",
  ],
  "lock.on": [
    "Şifre açık. Yeni gelenler şifreyi girmeli. Odadakiler kalır.",
    "Password on. Newcomers must enter it. People already here stay.",
  ],
  "lock.asked": ["Bu odanın şifresi var", "This room has a password"],
  "lock.note": [
    "Şifreyi seni davet eden kişiye sor.",
    "Ask the person who invited you for it.",
  ],
  "lock.wrong": ["Şifre yanlış. Tekrar dene.", "Wrong password. Try again."],
  "lock.wait": [
    "Çok fazla yanlış deneme oldu. Bir dakika sonra tekrar dene.",
    "Too many wrong tries. Try again in a minute.",
  ],
  "lock.enter": ["Odaya gir", "Enter the room"],
  "status.locked": ["Oda şifresi bekleniyor", "Waiting for the password"],
  "vote.yes": ["Evet", "Yes"],
  "vote.no": ["Hayır", "No"],
  "vote.link": [
    "{name} bunu açmak istiyor: {raw}",
    "{name} wants to play: {raw}",
  ],
  "vote.file": [
    "{name} cihazından bir video açmak istiyor",
    "{name} wants to play a video from their device",
  ],
  "vote.own": [
    "Önerin oylanıyor: {raw}",
    "The room is voting on your link: {raw}",
  ],
  "vote.ownFile": ["Videon oylanıyor", "The room is voting on your video"],
  "vote.tally": [
    "Evet {yes} · Hayır {no} · {need} evet gerekiyor",
    "Yes {yes} · No {no} · {need} yes needed",
  ],
  "cmd.unknown": [
    "“!{name}” diye bir komut yok. Liste için !yardım yaz.",
    "There is no “!{name}” command. Type !help for the list.",
  ],
  "cmd.host": [
    "Bu komutu yalnızca ev sahibi kullanabilir.",
    "Only the host can use this command.",
  ],
  "cmd.kickHow": ["!çıkar <ad>", "!kick <name>"],
  "cmd.usage": ["Şöyle yaz: {how}", "Type it like this: {how}"],
  "cmd.youtube": [
    "Bu bir YouTube bağlantısı değil.",
    "This isn’t a YouTube link.",
  ],
  "cmd.opening": ["Video açılıyor", "Opening the video"],
  "cmd.asked": ["Video oylamaya sunuldu", "The room is voting on the video"],
  "cmd.queued": ["Sıraya eklendi", "Added to the queue"],
  "cmd.empty": ["Sırada video yok", "The queue is empty"],
  "cmd.skipped": ["Sıradaki video açılıyor", "Opening the next video"],
  "cmd.stopped": ["Video kapatıldı", "The video is closed"],
  "cmd.nobody": ["Odada bu adda biri yok", "Nobody here has that name"],
  "cmd.kick": ["Onay bekleniyor", "Waiting for your confirmation"],
  "cmd.help": [
    "!oynat <bağlantı>: video aç · !sıra <bağlantı>: sıraya ekle · !temizle: sohbeti temizle",
    "!play <link>: open a video · !queue <link>: add to the queue · !clear: clear your chat",
  ],
  "cmd.helpHost": [
    "!geç: sıradaki video · !kapat: videoyu kapat · !çıkar <ad>: odadan çıkar",
    "!skip: next video · !stop: close the video · !kick <name>: remove from the room",
  ],
  "share.title": ["Davet bağlantısı", "Invite link"],
  "share.note": [
    "Odanın bağlantısı hep aynı kalır. Yalnızca davet edeceğin kişilerle paylaş. Odaya girebilmeleri için bu sekme açık olmalı.",
    "Your room always keeps this link. Only share it with your guests. They can come in while this tab is open.",
  ],
  "share.temporary": [
    "Odan başka bir sekmede açık. Bu geçici bir oda, bağlantısı yalnızca bu sekme açıkken çalışır.",
    "Your room is open in another tab. This is a temporary room and its link works only while this tab is open.",
  ],
  "share.send": ["Uygulama seçip gönder", "Send with an app"],
  "share.text": [
    "Tsuki’de birlikte izleyelim",
    "Let’s watch together on Tsuki",
  ],
  "share.renew": ["Bağlantıyı değiştir", "Change the link"],
  "share.renewAsk": [
    "Eski bağlantı artık çalışmaz ve odadakilerin bağlantısı kesilir. Değiştirilsin mi?",
    "The old link stops working and everyone here is disconnected. Change it?",
  ],
  "share.renewLock": [
    "Oda şifresi de silinir. Yeni odada yeniden koyabilirsin.",
    "The room password goes too. You can set one again in the new room.",
  ],
  "share.renewYes": ["Değiştir", "Change"],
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

  "chat.open": ["Sohbeti aç", "Open chat"],
  "emoji.title": ["Emoji ve emote", "Emoji and emotes"],
  "emoji.name": ["Emote adı", "Emote name"],
  "emoji.sure": ["Sil?", "Delete?"],
  "emoji.add": ["Resimden emote ekle", "Add emote from a picture"],
  "emoji.drop": ["{name} emote’unu sil", "Remove {name}"],
  "emoji.badName": [
    "Ad için en az 2 harf, rakam veya _ kullan.",
    "Use at least 2 letters, digits or _ for the name.",
  ],
  "emoji.taken": [
    "Bu ad bir emojiye ait. Başka bir ad seç.",
    "An emoji already has this name. Choose another.",
  ],
  "emoji.badFile": [
    "Bu resim açılamadı. Başka bir resim dene.",
    "This picture can’t be used. Try another one.",
  ],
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
  "embed.stopped": [
    "Oynatıcı videoyu açamadı. Yeniden dene veya başka bir video seç.",
    "The player couldn’t play this video. Try again or pick another one.",
  ],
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
    "{name} videoyu yüklüyor, bekleniyor…",
    "Waiting for {name}’s video to load…",
  ],

  "perm.device.mic": ["Mikrofon", "Microphone"],
  "perm.device.cam": ["Kamera", "Camera"],
  "perm.device.both": ["Mikrofon ve kamera", "Microphone and camera"],
  "perm.device.display": ["Ekran paylaşımı", "Screen sharing"],
  "perm.https": [
    "Odayı https:// ile başlayan bir bağlantıdan aç.",
    "Open the room with a link that starts with https://.",
  ],
  "perm.missing": [
    "{device} bulunamadı. Cihazı bağlayıp tekrar dene.",
    "{device} not found. Connect the device and try again.",
  ],
  "perm.dismissed": [
    "İzin penceresi kapandı. Yeniden dene ve “İzin ver”i seç.",
    "The permission question was closed. Try again and choose Allow.",
  ],
  "perm.again": [
    "{device} başlatılamadı. Yeniden dene.",
    "{device} didn’t start. Try again.",
  ],
  "perm.iosApp": [
    "iPhone’da Ayarlar → Uygulamalar → tarayıcın bölümünü aç ve {device} iznini ver. Sonra yeniden dene.",
    "In the iPhone’s Settings → Apps, open your browser and allow {device}. Then try again.",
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

  "cap.mic": ["Mikrofon", "Mic"],
  "cap.cam": ["Kamera", "Camera"],
  "cap.react": ["Tepki", "React"],
  "cap.mix": ["Ses", "Sound"],
  "cap.exit": ["Ayrıl", "Leave"],
  "cap.more": ["Daha fazla", "More"],
  "cap.wideExit": ["Küçült", "Shrink"],
  "wide.exit": ["Tam ekrandan çık", "Exit full screen"],
  "file.play": ["Oynat", "Play"],
  "file.pause": ["Duraklat", "Pause"],
  "welcome.invite": ["Arkadaşını davet et", "Invite friends"],
  "lead.invite": [
    "Önce davet bağlantısını gönder. Arkadaşların gelince filmi birlikte seçersiniz.",
    "Send the invite link first. Once your friends are here, pick a film together.",
  ],
  "lead.pick": [
    "YouTube bağlantısı yapıştır. Bilgisayarda kendi videonu da açabilirsin.",
    "Paste a YouTube link. On a computer you can also open your own video.",
  ],
  "lead.back": [
    "Bağlantı koptu. Yeniden bağlanılıyor, film kaldığı yerden geri gelecek.",
    "The connection dropped. Reconnecting, and your film will come back.",
  ],
  "lead.wait": [
    "Ev sahibi odadaysa birazdan bağlanacaksın.",
    "If the host is in the room, you’ll be connected shortly.",
  ],
  "join.mic.off": ["Mikrofon kapalı", "Mic off"],
  "join.mic.on": ["Mikrofon açık", "Mic on"],
  "join.cam.off": ["Kamera kapalı", "Camera off"],
  "join.cam.on": ["Kamera açık", "Camera on"],
  "toast.back": [
    "Mikrofonun ve kameran yeniden açıldı.",
    "Your mic and camera are back on.",
  ],
  "toast.back.mic": ["Mikrofonun yeniden açıldı.", "Your mic is back on."],
  "toast.back.cam": ["Kameran yeniden açıldı.", "Your camera is back on."],
  "chat.reloaded": [
    "Sayfa yenilendiği için önceki mesajlar silindi.",
    "Earlier messages were cleared when the page reloaded.",
  ],
  "peer.keep": ["Vazgeç", "Cancel"],
  "picker.services": [
    "Netflix, Disney+ ve diğerleri",
    "Netflix, Disney+ and others",
  ],
  "picker.servicesNote": [
    "Herkes filmi kendi hesabıyla ayrı sekmede açar, birlikte başlatırsınız.",
    "Everyone opens the film in their own account and tab. You start it together.",
  ],
  "picker.hostPicks": [
    "Netflix gibi platformları ev sahibi seçer.",
    "The host picks services like Netflix.",
  ],
  "platform.s1": [
    "Platformu aç, filmi bul ve duraklat.",
    "Open the service, find the film and pause it.",
  ],
  "platform.s2": [
    "Herkes hazır olunca buraya dönüp geri sayımı başlat.",
    "When everyone is ready, come back and start the countdown.",
  ],
  "platform.s3": [
    "Sayım bitince filmi oynat.",
    "Press play when the countdown ends.",
  ],
  "region.note": [
    "Bu platform Türkiye’de ve bazı ülkelerde açılmayabilir. Herkesin erişebildiğini kontrol et.",
    "This service may not open in some countries, including Türkiye. Check that everyone can open it.",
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
  for (const button of doc.querySelectorAll(".lang")) {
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
  for (const button of document.querySelectorAll(".lang"))
    button.onclick = () => setLang(lang === "tr" ? "en" : "tr");
}
