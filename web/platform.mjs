export { platform } from "./catalog.mjs";
const $ = (id) => document.getElementById(id);
export function platformControls(send, host, toast) {
  let key,
    countdown,
    linked = false;
  const paired = new Set();
  let followWindow = null;
  function follow() {
    const open = followWindow && !followWindow.closed;
    if (open) {
      followWindow = null;
    } else {
      followWindow = window.open("about:blank", "_blank");
      if (!followWindow) {
        toast("Sekme açılamadı. Platformu aç düğmesini kullan.");
        return;
      }
      followWindow.opener = null;
      const doc = followWindow.document;
      doc.title = "Tsuki · Film sekmesi";
      doc.body.style.cssText =
        "background:#12121e;color:#ffd0bf;font:18px system-ui;padding:10vw";
      doc.body.textContent =
        "Film sekmesi hazır. Tsuki odasına dön. Ev sahibi platform seçince bu sekmede açılacak.";
      if (key && !$("serviceLink").hidden)
        followWindow.location.replace($("serviceLink").href);
    }
    $("follow").textContent = followWindow ? "Takibi kapat" : "Otomatik takip";
    $("follow").setAttribute("aria-pressed", String(!!followWindow));
  }
  $("follow").onclick = follow;
  $("howSync").onclick = () => $("setup").showModal();
  function label() {
    $("syncStatus").textContent =
      (linked ? "Sen bağlandın" : "Senin sekmen bekleniyor") +
      " · " +
      (paired.size
        ? paired.size + " izleyici daha bağlandı"
        : "Diğer izleyiciler bekleniyor");
    $("pair").textContent = linked
      ? paired.size
        ? paired.size + 1 + " oynatıcı bağlı"
        : "Sen bağlandın · Diğer izleyiciler bekleniyor"
      : "Eklentisiz izlemek için geri sayımı başlat.";
  }
  function count() {
    clearInterval(countdown);
    let n = 3;
    $("count").textContent = String(n);
    countdown = setInterval(() => {
      $("count").textContent =
        --n > 0 ? String(n) : n === 0 ? "Başlat!" : "Birlikte say";
      if (n < 0) clearInterval(countdown);
    }, 1000);
  }
  function valid(m) {
    return (
      typeof m?.playing === "boolean" &&
      Number.isFinite(m.time) &&
      m.time >= 0 &&
      m.time < 604800
    );
  }
  $("count").onclick = () => {
    if (key) {
      count();
      send({ count: key });
    }
  };
  window.addEventListener("message", (e) => {
    const m = e.data;
    if (
      !key ||
      e.source !== window ||
      e.origin !== location.origin ||
      m?.channel !== "tsuki-from-tab"
    )
      return;
    if (m.blocked) {
      toast("Oynatmayı film sekmesinden başlat.");
      return;
    }
    if (typeof m.attached === "boolean") {
      linked = m.attached;
      send({ paired: key, active: linked });
      label();
    }
    if (linked && valid(m) && (!m.pulse || host))
      send({ external: key, playing: m.playing, time: m.time });
  });
  return {
    show(item) {
      key = item.key;
      $("platformPanel").hidden = false;
      $("serviceName").textContent = item.label;
      $("serviceNote").textContent = item.note || "";
      $("serviceNote").hidden = !item.note;
      $("serviceLink").hidden = !item.raw;
      $("serviceLink").href = item.raw || "#";
      if (item.raw && !host && followWindow) {
        try {
          if (followWindow.closed) throw Error();
          followWindow.location.replace(item.raw);
        } catch {
          followWindow = null;
          $("follow").textContent = "Otomatik takip";
          $("follow").setAttribute("aria-pressed", "false");
          toast("Film sekmesini açmak için Platformu aç düğmesine bas.");
        }
      }
      label();
      window.postMessage(
        { channel: "tsuki-to-tab", check: true },
        location.origin,
      );
    },
    reset() {
      key = null;
      paired.clear();
      linked = false;
      clearInterval(countdown);
      $("platformPanel").hidden = true;
      $("count").textContent = "Birlikte say";
    },
    offline() {
      paired.clear();
      label();
    },
    left(id) {
      paired.delete(id);
      label();
    },
    receive(m, from) {
      if (!key) return;
      if (m.count === key) count();
      if (m.paired === key) {
        if (m.active) paired.add(from);
        else paired.delete(from);
        if (!m.reply) send({ paired: key, active: linked, reply: true });
        label();
      }
      if (m.external === key && linked && valid(m))
        window.postMessage(
          { channel: "tsuki-to-tab", playing: m.playing, time: m.time },
          location.origin,
        );
    },
  };
}
