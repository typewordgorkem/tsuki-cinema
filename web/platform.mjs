export { platform } from "./catalog.mjs";
import { t, onLang, label as named } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
export function platformControls(send, host, toast) {
  let position,
    stamp,
    playing,
    key,
    countdown,
    linked = false;
  const paired = new Set();
  $("howSync").onclick = () => $("setup").showModal();
  function label() {
    $("platformPanel").dataset.linked = String(linked);
    const others = paired.size
      ? t("platform.more", { n: paired.size })
      : t("platform.moreWait");
    $("syncStatus").textContent =
      t(linked ? "platform.you" : "platform.youWait") + " · " + others;
    $("pair").textContent = linked
      ? paired.size
        ? t("platform.players", { n: paired.size + 1 })
        : t("platform.you") + " · " + t("platform.moreWait")
      : t("platform.noAddon");
  }
  function syncHost() {
    if (host && linked && paired.size)
      window.postMessage(
        { channel: "tsuki-to-tab", snapshot: true },
        location.origin,
      );
  }
  function count() {
    clearInterval(countdown);
    let n = 3;
    const show = (text) => {
      // Switching the language must not write over the number.
      $("count").removeAttribute("data-i18n");
      $("count").textContent = text;
      $("platformPanel").dataset.count = n < 0 ? "" : text;
    };
    show(String(n));
    countdown = setInterval(() => {
      n--;
      show(n > 0 ? String(n) : t("platform.go"));
      if (n >= 0) return;
      clearInterval(countdown);
      named($("count"), "platform.count");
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
      toast(t("platform.blocked"));
      return;
    }
    if (typeof m.attached === "boolean") {
      if (linked && !m.attached) toast(t("platform.lost"));
      linked = m.attached;
      syncHost();
      send({ paired: key, active: linked });
      label();
    }
    if (linked && valid(m)) {
      position = m.time;
      stamp = Date.now();
      playing = m.playing;
    }
    if (linked && valid(m) && (!m.pulse || host))
      send({ external: key, playing: m.playing, time: m.time });
  });
  // Counting down or not, the idle label follows the language.
  onLang(() => {
    if (key) label();
  });
  return {
    suspend() {
      if (!linked || !Number.isFinite(position)) return;
      const time = position + (playing ? (Date.now() - stamp) / 1000 : 0);
      window.postMessage(
        { channel: "tsuki-to-tab", playing: false, time },
        location.origin,
      );
      return time;
    },
    show(item) {
      position = item.resume;
      playing = false;
      if (Number.isFinite(item.resume))
        window.postMessage(
          { channel: "tsuki-to-tab", playing: false, time: item.resume },
          location.origin,
        );
      key = item.key;
      $("platformPanel").hidden = false;
      $("serviceName").textContent = item.label;
      $("serviceNote").textContent = item.note || "";
      $("serviceNote").hidden = !item.note;
      $("serviceLink").hidden = !item.raw;
      $("serviceLink").href = item.raw || "#";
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
      $("platformPanel").dataset.count = "";
      $("platformPanel").hidden = true;
      named($("count"), "platform.count");
    },
    offline() {
      paired.clear();
      label();
    },
    left(id) {
      paired.delete(id);
      label();
    },
    receive(m, from, name) {
      if (!key) return;
      if (m.count === key) count();
      if (m.paired === key) {
        if (m.active) {
          paired.add(from);
          syncHost();
        } else if (paired.delete(from))
          toast(t("platform.lostOther", { name: name || t("peer.someone") }));
        if (!m.reply) send({ paired: key, active: linked, reply: true });
        label();
      }
      if (m.external === key && linked && valid(m)) {
        position = m.time;
        stamp = Date.now();
        playing = m.playing;
      }
      if (m.external === key && linked && valid(m))
        window.postMessage(
          { channel: "tsuki-to-tab", playing: m.playing, time: m.time },
          location.origin,
        );
    },
  };
}
