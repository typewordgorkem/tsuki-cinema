export { platform } from "./catalog.mjs";
import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
export function platformControls(send, host, toast) {
  let position,
    stamp,
    playing,
    key,
    countdown,
    linked = false;
  const paired = new Set();
  let followWindow = null;
  // The guest prepares a tab in advance; the host's platform choice then opens
  // in it, because browsers block tabs that open without a click.
  function mark() {
    const on = !!followWindow;
    $("follow").textContent = t(on ? "follow.ready" : "follow.set");
    $("follow").title = t(on ? "follow.tipOn" : "follow.tipOff");
    $("follow").setAttribute("aria-pressed", String(on));
  }
  mark();
  setInterval(() => {
    if (followWindow?.closed) {
      followWindow = null;
      mark();
    }
  }, 1000);
  function follow() {
    const open = followWindow && !followWindow.closed;
    if (open) {
      followWindow.close();
      followWindow = null;
    } else {
      followWindow = window.open("about:blank", "_blank");
      if (!followWindow) {
        toast(t("platform.noTab"));
        return;
      }
      followWindow.opener = null;
      const doc = followWindow.document;
      doc.title = t("platform.tabTitle");
      doc.body.style.cssText =
        "background:#12121e;color:#ffd0bf;font:18px system-ui;padding:10vw";
      doc.body.textContent = t("platform.tabBody");
      if (key && !$("serviceLink").hidden)
        followWindow.location.replace($("serviceLink").href);
    }
    mark();
  }
  $("follow").onclick = follow;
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
    $("count").textContent = String(n);
    countdown = setInterval(() => {
      $("count").textContent =
        --n > 0 ? String(n) : t(n === 0 ? "platform.go" : "platform.count");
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
      toast(t("platform.blocked"));
      return;
    }
    if (typeof m.attached === "boolean") {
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
    mark();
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
      if (!Number.isFinite(item.resume) && item.raw && !host && followWindow) {
        try {
          if (followWindow.closed) throw Error();
          followWindow.location.replace(item.raw);
        } catch {
          followWindow = null;
          mark();
          toast(t("platform.noTab2"));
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
      $("count").textContent = t("platform.count");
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
        if (m.active) {
          paired.add(from);
          syncHost();
        } else paired.delete(from);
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
