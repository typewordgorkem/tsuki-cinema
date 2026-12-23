import { t, label, onLang } from "./i18n.mjs";
import { paint } from "./profile.mjs";
import { emotePicker, pieces, spell } from "./emoji.mjs";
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
// Text goes in as text and addresses as links that cannot reach back here.
function write(el, text, find) {
  for (const part of pieces(text, find)) {
    if (part.url) {
      const a = document.createElement("a");
      a.href = part.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = part.text;
      el.append(a);
    } else if (part.emote) {
      const img = new Image();
      img.src = part.src;
      img.className = "emote";
      img.alt = img.title = ":" + part.emote + ":";
      el.append(img);
    } else el.append(part.text);
  }
}
export function chat(send, toast, me = () => ({ avatar: 0 }), run) {
  const panel = $("chat"),
    last = new Map();
  let unread = 0,
    rung = 0;
  // In full screen the chat lies over the film instead of beside it. The
  // same list and text field move there, so nothing typed or read is lost.
  const over = $("overChat"),
    parts = ["messages", "chatEmpty", "chatForm"].map($);
  const wide = matchMedia("(orientation: landscape)");
  let on = false,
    atEnd = true;
  const shown = () => on;
  function place() {
    const film =
        !!document.querySelector("main:fullscreen, body.expanded main") &&
        $("welcome").hidden &&
        wide.matches,
      home = film ? over : panel,
      typing = document.activeElement === $("chatText");
    over.hidden = !on || !film;
    panel.hidden = !on || film;
    if (parts[0].parentElement === home) return;
    // Someone reading older messages keeps their place in the new home.
    const list = $("messages"),
      stay = !atEnd && list.scrollTop;
    home.append(...parts);
    if (stay === false) end();
    else list.scrollTop = stay;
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
  onLang(badge);
  const emotes = emotePicker(send);
  let sent = 0;
  $("ring").checked = localStorage.getItem("tsuki-ring") !== "off";
  $("ring").onchange = () =>
    localStorage.setItem("tsuki-ring", $("ring").checked ? "on" : "off");
  // A message is { sender: { name, avatar }, text, at, mine }.
  function add({ sender, text, at, mine, from }) {
    const list = $("messages"),
      latest = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    const li = document.createElement("li"),
      face = document.createElement("div"),
      head = document.createElement("div"),
      who = document.createElement("strong"),
      time = document.createElement("time"),
      body = document.createElement("p");
    if (mine) li.className = "mine";
    if (mine) label(who, "you");
    else who.textContent = sender.name;
    face.className = "avatar";
    face.setAttribute("aria-hidden", "true");
    paint(face, sender);
    head.className = "sender";
    time.dateTime = new Date(at).toISOString();
    time.textContent = new Date(at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    head.append(who, time);
    body.className = "body";
    body.dir = "auto";
    write(body, text, (name) => emotes.find(name, from));
    li.append(face, head, body);
    list.append(li);
    trim();
    $("chatEmpty").hidden = true;
    // Someone reading older messages keeps their place.
    if (mine || latest) end();
    else if (shown()) $("chatNew").hidden = false;
    // Over a film, messages everybody has had time to read step aside.
    setTimeout(() => li.classList.add("old"), 20000);
  }
  function trim() {
    const list = $("messages");
    while (list.childElementCount > 200) list.firstElementChild.remove();
  }
  // A line only this person sees.
  function note(text) {
    const li = document.createElement("li");
    li.className = "system";
    li.textContent = text;
    $("messages").append(li);
    trim();
    $("chatEmpty").hidden = true;
    end();
  }
  let tall = 0;
  function end() {
    atEnd = true;
    tall = $("messages").clientHeight;
    $("chatNew").hidden = true;
    $("messages").scrollTop = $("messages").scrollHeight;
  }
  $("chatNew").onclick = end;
  $("messages").addEventListener("scroll", () => {
    const list = $("messages");
    // Another size moves the list by itself; nobody has scrolled.
    if (list.clientHeight !== tall) {
      tall = list.clientHeight;
      if (atEnd) return end();
    }
    atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    if (atEnd) $("chatNew").hidden = true;
  });
  // Turning a phone or opening its keyboard keeps the newest message in view.
  new ResizeObserver(() => atEnd && end()).observe($("messages"));
  // Shows who wrote and what, and leads to the chat.
  const peek = $("peek");
  let peeking;
  function preview({ sender, text, from }) {
    $("heard").textContent = sender.name + ": " + text;
    paint(peek.querySelector(".avatar"), sender);
    peek.querySelector("strong").textContent = sender.name;
    const line = peek.querySelector("span");
    line.replaceChildren();
    for (const part of pieces(
      text.length > 120 ? [...text].slice(0, 119).join("") + "…" : text,
      (name) => emotes.find(name, from),
    )) {
      if (!part.emote) {
        line.append(part.text);
        continue;
      }
      const img = new Image();
      img.src = part.src;
      img.alt = ":" + part.emote + ":";
      line.append(img);
    }
    peek.hidden = false;
    clearTimeout(peeking);
    // Someone in another tab finds it when they come back.
    peeking = setTimeout(function away() {
      if (document.hidden) peeking = setTimeout(away, 4000);
      else peek.hidden = true;
    }, 6000);
  }
  peek.onclick = () => open();
  function open() {
    peek.hidden = true;
    before = document.activeElement;
    on = true;
    place();
    $("talk").setAttribute("aria-expanded", "true");
    unread = 0;
    badge();
    end();
    $("chatText").focus();
  }
  let before;
  function closeChat() {
    on = false;
    emotes.close();
    place();
    $("talk").setAttribute("aria-expanded", "false");
    // Opened with a key from the film, it gives the keys back to the film.
    if (before === $("talk")) before.focus();
    else $("chatText").blur();
  }
  $("talk").onclick = () => {
    $("talk").focus();
    if (shown()) closeChat();
    else open();
  };
  $("chatClose").onclick = () => closeChat();
  document.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() === "t" &&
      !(e.ctrlKey || e.metaKey || e.altKey || e.repeat) &&
      !e.target.closest("input, textarea, select, dialog, [contenteditable]") &&
      !document.querySelector("dialog[open]")
    ) {
      // Or the letter would land in the field that opens.
      e.preventDefault();
      return shown() ? closeChat() : open();
    }
    if (
      e.key === "Escape" &&
      shown() &&
      !document.querySelector("dialog[open], :popover-open")
    )
      closeChat();
  });
  $("chatForm").onsubmit = async (e) => {
    e.preventDefault();
    const text = spell($("chatText").value.trim(), emotes.find).slice(0, 500);
    $("chatText").focus();
    if (!text) return;
    // A command stays here; one that failed stays in the field to correct.
    const asked = run?.(text);
    if (asked) {
      const typed = $("chatText").value,
        answer = await asked;
      if (answer.text) note(answer.text);
      if (answer.ok && $("chatText").value === typed) $("chatText").value = "";
      return;
    }
    if (send({ chat: text }) === false) return toast(t("chat.offline"));
    $("chatText").value = "";
    emotes.close();
    sent = Date.now();
    add({ sender: me(), text, at: sent, mine: true });
  };
  return {
    greet: emotes.share,
    left: emotes.left,
    // It takes a moment to notice that somebody is gone.
    lost(name) {
      if (Date.now() - sent < 20000) note(t("chat.lost", { name }));
    },
    clear() {
      $("messages").replaceChildren();
      $("chatEmpty").hidden = false;
    },
    receive(m, name, from, avatar = 0) {
      emotes.receive(m, from);
      if (typeof m.chat !== "string") return;
      const text = m.chat.trim().slice(0, 500),
        now = Date.now();
      // Quick typing passes; a misbehaving client cannot flood the room.
      const times = (last.get(from) || []).filter((at) => now - at < 5000);
      if (!text || times.length >= 12) return;
      last.set(from, [...times, now]);
      const message = { sender: { name, avatar }, text, at: now, from };
      add(message);
      if (
        $("ring").checked &&
        (!shown() || document.hidden) &&
        now - rung > 1500
      ) {
        rung = now;
        chime();
      }
      if (shown()) return document.hidden && preview(message);
      $("talk").classList.remove("ping");
      void $("talk").offsetWidth;
      $("talk").classList.add("ping");
      unread++;
      badge();
      preview(message);
    },
  };
}
