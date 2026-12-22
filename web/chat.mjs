import { t, label } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
let ear;
// A soft two-note chime, quiet enough to sit under a film.
function chime() {
  try {
    ear ??= new AudioContext();
    if (ear.state === "suspended") ear.resume();
    const t = ear.currentTime;
    for (const [i, hz] of [880, 1175].entries()) {
      const o = ear.createOscillator(),
        g = ear.createGain();
      o.type = "sine";
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.045, t + i * 0.09 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.35);
      o.connect(g).connect(ear.destination);
      o.start(t + i * 0.09);
      o.stop(t + i * 0.09 + 0.4);
    }
  } catch {}
}
export function chat(send, toast) {
  const panel = $("chat"),
    last = new Map();
  let unread = 0,
    rung = 0;
  // In full screen the chat lies over the film instead of beside it. The
  // same list and text field move there, so nothing typed or read is lost.
  const over = $("overChat"),
    parts = ["messages", "chatEmpty", "chatForm"].map($);
  const wide = matchMedia("(orientation: landscape)");
  let on = false;
  const shown = () => on;
  function place() {
    const film =
        !!document.querySelector("main:fullscreen, body.expanded main") &&
        $("welcome").hidden &&
        wide.matches,
      home = film ? over : panel,
      typing = document.activeElement === $("chatText");
    if (parts[0].parentElement !== home) home.append(...parts);
    over.hidden = !on || !film;
    panel.hidden = !on || film;
    if (on) end();
    if (on && typing) $("chatText").focus();
  }
  const watch = new MutationObserver(place);
  watch.observe(document.body, { attributeFilter: ["class"] });
  watch.observe($("welcome"), { attributeFilter: ["hidden"] });
  document.addEventListener("fullscreenchange", place);
  wide.addEventListener("change", place);
  function badge() {
    $("unread").hidden = !unread;
    $("unread").textContent = unread > 9 ? "9+" : String(unread);
    $("talk").setAttribute(
      "aria-description",
      unread ? t("chat.unread", { n: unread }) : "",
    );
  }
  function add(name, text, mine) {
    const list = $("messages"),
      latest = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    const li = document.createElement("li"),
      who = document.createElement("strong");
    if (mine) li.className = "mine";
    if (mine) label(who, "you");
    else who.textContent = name;
    li.append(who, document.createTextNode(text));
    list.append(li);
    while (list.childElementCount > 200) list.firstElementChild.remove();
    $("chatEmpty").hidden = true;
    // Someone reading older messages keeps their place.
    if (mine || latest) end();
  }
  const end = () => ($("messages").scrollTop = $("messages").scrollHeight);
  let atEnd = true;
  $("messages").addEventListener("scroll", () => {
    const list = $("messages");
    atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  });
  // Turning a phone or opening its keyboard keeps the newest message in view.
  new ResizeObserver(() => atEnd && end()).observe($("messages"));
  function open() {
    on = true;
    place();
    $("talk").setAttribute("aria-expanded", "true");
    unread = 0;
    badge();
    end();
    $("chatText").focus();
  }
  function closeChat() {
    on = false;
    place();
    $("talk").setAttribute("aria-expanded", "false");
    $("talk").focus();
  }
  $("talk").onclick = () => (shown() ? closeChat() : open());
  $("chatClose").onclick = () => closeChat();
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      shown() &&
      !document.querySelector("dialog[open], :popover-open")
    )
      closeChat();
  });
  $("chatForm").onsubmit = (e) => {
    e.preventDefault();
    const text = $("chatText").value.trim();
    $("chatText").focus();
    if (!text) return;
    if (send({ chat: text }) === false) return toast(t("chat.offline"));
    $("chatText").value = "";
    add("", text, true);
  };
  return {
    receive(m, name, from) {
      if (typeof m.chat !== "string") return;
      const text = m.chat.trim().slice(0, 500),
        now = Date.now();
      // Quick typing passes; a misbehaving client cannot flood the room.
      const times = (last.get(from) || []).filter((at) => now - at < 5000);
      if (!text || times.length >= 12) return;
      last.set(from, [...times, now]);
      add(name, text, false);
      if ((!shown() || document.hidden) && now - rung > 1500) {
        rung = now;
        chime();
      }
      if (shown()) return;
      $("talk").classList.remove("ping");
      void $("talk").offsetWidth;
      $("talk").classList.add("ping");
      unread++;
      badge();
      toast(name + ": " + (text.length > 80 ? text.slice(0, 79) + "…" : text));
    },
  };
}
