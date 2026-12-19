const $ = (id) => document.getElementById(id);
export function permission(name, err) {
  const device = { mic: "Mikrofon", cam: "Kamera", display: "Ekran paylaşımı" }[
    name
  ];
  if (!window.isSecureContext)
    return "Bu özellik için oda HTTPS üzerinden açılmalı. Yerel test için localhost kullan.";
  if (err?.name === "NotFoundError")
    return device + " bulunamadı. Aygıtı bağla ve tekrar dene.";
  if (err?.name === "NotReadableError")
    return (
      device +
      " meşgul olabilir. Aygıtı kullanan diğer uygulamayı kapatıp tekrar dene."
    );
  const ua = navigator.userAgent;
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|CriOS/.test(ua);
  const mac = /Macintosh/.test(ua);
  const system = mac
    ? " Mac’te Sistem Ayarları → Gizlilik ve Güvenlik → " +
      (name === "display" ? "Ekran ve Sistem Sesi Kaydı" : device) +
      " bölümünden tarayıcıya izin ver."
    : "";
  if (name === "display")
    return (
      "Ekran veya pencere seç düğmesine tekrar bas. Açılan seçicide oyunu seç ve Paylaş’a bas. Ses seçeneği yoksa oyun sesi girişini ayrıca seç." +
      system +
      (/Linux/.test(ua)
        ? " KDE’de ekranı ikinci seçim penceresinde de onayla."
        : "")
    );
  if (/iPhone|iPad/.test(ua))
    return (
      "Safari’de sayfa menüsünü aç → Web Sitesi Ayarları → " +
      device +
      " → İzin Ver. Ardından yeniden dene."
    );
  if (/Firefox/.test(ua))
    return (
      "Adres çubuğunun solundaki izin simgesini aç. " +
      device +
      " engelini × ile kaldır. Yeniden dene ve İzin ver’i seç." +
      system
    );
  if (safari)
    return (
      "Safari → Ayarlar → Web Siteleri → " +
      device +
      " bölümünde bu siteyi bulup İzin Ver’i seç." +
      system
    );
  return (
    "Adresin solundaki site ayarları simgesine tıkla → Site ayarları → " +
    device +
    " → İzin ver. Sekmeye dön ve yeniden dene." +
    system
  );
}
export function guide(host) {
  let step = 0,
    hidden = false,
    focus,
    issue,
    platform = false;
  const panel = $("guide");
  const role = host ? "Ev sahibi" : "Davetli";
  const steps = () => [
    host
      ? [
          "Odan hazır",
          "Özel bağlantıyı kopyala ve en fazla dört kişiye gönder. Bu sekmeyi açık tut.",
          "Davet et",
          "invite",
        ]
      : [
          "Odaya hoş geldin",
          "Ev sahibi Netflix gibi bir platform seçerse film, şimdi hazırlayacağın boş sekmede kendiliğinden açılır. Sekme açılınca buraya dön. YouTube ve ekran yayını için gerekmez.",
          "Film sekmesi hazırla",
          "follow",
        ],
    [
      "Sesini paylaş",
      "Mikrofon düğmesine bas. Tarayıcı sorunca bu site için İzin ver’i seç. Kulaklık yankıyı azaltır.",
      "Mikrofonu aç",
      "mic",
    ],
    [
      "Kameranı ayarla",
      "Kamera düğmesine basıp İzin ver’i seç. Kendi görüntün aynalı görünür. Ses ve kamera isteğe bağlıdır.",
      "Kamerayı aç",
      "cam",
    ],
    platform
      ? [
          "Aynı bölümü açın",
          "Herkes platformda kendi hesabıyla oturum açsın. Aynı bölümü başa alıp duraklatın. Eklenti yoksa birlikte sayın.",
          "Birlikte say",
          "count",
        ]
      : host
        ? [
            "Ne izlemek istersin?",
            "Film seç ile servis seç veya video adresini yapıştır. Oyun için Yayın aç düğmesini kullan.",
            "Film seç",
            "choose",
          ]
        : [
            "Film seçimini bekle",
            "Ev sahibi seçtiğinde platform kartı burada görünecek. Takip kapalıysa Platformu aç bağlantısına bas.",
            "Anladım",
            null,
          ],
  ];
  function render() {
    focus?.classList.remove("guided");
    panel.hidden = hidden && !issue;
    if (panel.hidden) return;
    const [title, body, cta, id] = issue || steps()[step];
    $("progress").textContent =
      role + " · " + (issue ? "İzin yardımı" : step + 1 + "/4");
    $("instruction").textContent = title;
    $("explain").textContent = body;
    focus = id ? $(id) : null;
    focus?.classList.add("guided");
    const active = focus?.getAttribute("aria-pressed") === "true";
    $("guideAction").textContent = active ? "Devam" : cta;
    $("guideAction").onclick = () => {
      if (!id || active) {
        advance();
        return;
      }
      if (issue) issue = null;
      focus.click();
      if (id === "count" || id === "choose") {
        hidden = true;
        render();
      }
    };
    $("forward").textContent = issue ? "Kapat" : step === 3 ? "Bitir" : "Atla";
    $("back").hidden = !!issue || !step;
  }
  function advance() {
    if (issue) {
      issue = null;
      render();
      return;
    }
    if (step < 3) step++;
    else hidden = true;
    render();
  }
  $("back").onclick = () => {
    step = Math.max(0, step - 1);
    render();
  };
  $("forward").onclick = advance;
  $("skip").onclick = () => {
    issue = null;
    hidden = true;
    render();
  };
  $("helpGuide").onclick = () => {
    hidden = false;
    step = 0;
    issue = null;
    render();
    panel.scrollIntoView({ block: "nearest" });
  };
  function done(id) {
    if (issue?.[3] === id) issue = null;
    if (steps()[step][3] === id) advance();
    else render();
  }
  $("copy").addEventListener("click", () => done("invite"));
  $("follow").addEventListener("click", () =>
    queueMicrotask(() => {
      if ($("follow").getAttribute("aria-pressed") === "true") done("follow");
    }),
  );
  const observer = new MutationObserver(() => {
    platform = !$("platformPanel").hidden;
    if (platform) {
      step = 3;
      render();
    } else if (step === 3) render();
  });
  observer.observe($("platformPanel"), {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  function blocked(id, error) {
    issue = ["İzni kontrol et", permission(id, error), "Yeniden dene", id];
    render();
    panel.scrollIntoView({ block: "nearest" });
    const name = id === "mic" ? "microphone" : "camera";
    navigator.permissions
      ?.query({ name })
      .then((s) => {
        s.onchange = () => {
          if (s.state === "granted" && issue?.[3] === id) {
            issue = [
              "İzin verildi",
              "Cihazı başlatmak için yeniden dene.",
              "Yeniden dene",
              id,
            ];
            render();
          }
        };
      })
      .catch(() => {});
  }
  render();
  return { done, blocked };
}
