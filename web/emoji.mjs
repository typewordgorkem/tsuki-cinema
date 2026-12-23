// Emoji by name, and the pictures people add themselves. A person's own
// pictures stay in their browser and are handed to whoever is in the room.
import { t, label } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const names =
  "smile 😄 grin 😁 joy 😂 rofl 🤣 wink 😉 blush 😊 cool 😎 love 😍 kiss 😘 yum 😋 tongue 😜 think 🤔 neutral 😐 smirk 😏 roll 🙄 sleepy 😴 sad 😢 sob 😭 angry 😡 scream 😱 shock 😮 cry 🥲 party 🥳 nerd 🤓 clown 🤡 ghost 👻 skull 💀 robot 🤖 alien 👽 poop 💩 heart ❤️ hearts 💕 pink 💖 broken 💔 fire 🔥 star ⭐ sparkles ✨ boom 💥 hundred 💯 tada 🎉 gift 🎁 up 👍 down 👎 ok 👌 clap 👏 wave 👋 pray 🙏 muscle 💪 fingers 🤞 eyes 👀 hug 🤗 shrug 🤷 facepalm 🤦 dance 💃 run 🏃 popcorn 🍿 film 🎬 tv 📺 music 🎵 game 🎮 trophy 🏆 pizza 🍕 burger 🍔 cake 🍰 coffee ☕ tea 🍵 beer 🍺 cheers 🥂 moon 🌙 sun ☀️ rain 🌧️ snow ❄️ rainbow 🌈 rose 🌹 cat 🐱 dog 🐶 fox 🦊 panda 🐼 unicorn 🦄 monkey 🙈 check ✅ cross ❌ question ❓ warning ⚠️ bell 🔔 rocket 🚀 car 🚗 clock ⏰".split(
    " ",
  );
export const emoji = new Map();
for (let i = 0; i < names.length; i += 2) emoji.set(names[i], names[i + 1]);
export const MOST = 20;
const named = /^[a-z0-9_]{2,24}$/;
const picture = /^data:image\/(webp|png|jpeg);base64,[a-z0-9+/]+={0,2}$/i;
// Pictures arrive from other people, so only small images under plain names pass.
export function pictures(raw) {
  const good = new Map();
  if (raw && typeof raw === "object")
    for (const [name, src] of Object.entries(raw).slice(0, MOST))
      if (
        named.test(name) &&
        typeof src === "string" &&
        src.length <= 24000 &&
        picture.test(src)
      )
        good.set(name, src);
  return good;
}
export const plain = (name) =>
  name
    .toLowerCase()
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
// Marks that turn the reading direction could disguise where a link leads.
const web =
  /\b(?:https?:\/\/|www\.)[^\s<>"\u200e\u200f\u202a-\u202e\u2066-\u2069]+/gi;
// Cuts a message into plain text, web addresses and picture names. Whoever
// draws it puts text in as text, so nothing a person types becomes markup.
export function pieces(text, find = () => {}) {
  const out = [];
  const words = (s) => {
    let from = 0;
    for (const m of s.matchAll(/:([a-z0-9_]{2,24}):/g)) {
      const src = find(m[1]);
      if (!src || m.index < from) continue;
      if (m.index > from) out.push({ text: s.slice(from, m.index) });
      out.push({ emote: m[1], src });
      from = m.index + m[0].length;
    }
    if (from < s.length) out.push({ text: s.slice(from) });
  };
  let from = 0;
  for (const m of text.matchAll(web)) {
    // The full stop after an address belongs to the sentence.
    let raw = m[0].replace(/[.,!?;:'…*\]}]+$/, "");
    while (raw.endsWith(")") && raw.split(")").length > raw.split("(").length)
      raw = raw.slice(0, -1);
    let url;
    try {
      url = new URL(/^www\./i.test(raw) ? "https://" + raw : raw);
    } catch {
      continue;
    }
    // A name before an @ hides where the address really leads.
    if (!["http:", "https:"].includes(url.protocol) || url.username) continue;
    words(text.slice(from, m.index));
    out.push({ text: raw, url: url.href });
    from = m.index + raw.length;
  }
  words(text.slice(from));
  return out;
}
// Known names become emoji before sending, so every version shows them.
export const spell = (text, find) =>
  pieces(text, (name) => !find?.(name) && emoji.get(name))
    .map((p) => (p.emote ? p.src : p.text))
    .join("");
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, 64 / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/webp", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(Error());
    };
    img.src = url;
  });
}
const store = "tsuki-emotes";
export function emotePicker(send) {
  const box = $("emojiBox"),
    hints = $("emojiHints"),
    field = $("chatText"),
    others = new Map();
  let mine = new Map();
  try {
    mine = pictures(JSON.parse(localStorage.getItem(store)));
  } catch {}
  const all = () => {
    const list = new Map();
    for (const set of [...others.values(), mine])
      for (const [name, src] of set) list.set(name, src);
    return list;
  };
  // Two people may use one name; a message shows its sender's picture.
  const find = (name, from) => others.get(from)?.get(name) ?? all().get(name);
  const share = (to) => send({ custom: Object.fromEntries(mine), to });
  function insert(text, from = field.selectionStart) {
    const longer = text.length - (field.selectionEnd - from);
    if (field.value.length + longer <= field.maxLength)
      field.setRangeText(text, from, field.selectionEnd, "end");
    field.focus();
  }
  function button(name, src) {
    const b = document.createElement("button");
    b.type = "button";
    b.title = ":" + name + ":";
    b.setAttribute("aria-label", name);
    if (src) {
      const img = new Image();
      img.src = src;
      img.alt = "";
      b.append(img);
    } else b.textContent = emoji.get(name);
    return b;
  }
  function draw() {
    const own = $("ownEmotes");
    own.replaceChildren();
    for (const [name, src] of all()) {
      const cell = document.createElement("span"),
        b = button(name, src);
      b.onclick = () => insert(":" + name + ": ");
      cell.append(b);
      if (mine.has(name)) {
        const drop = document.createElement("button");
        drop.type = "button";
        drop.className = "drop";
        drop.textContent = "×";
        drop.setAttribute("aria-label", t("emoji.drop", { name }));
        // The second press deletes; the button is small and easy to hit.
        drop.onclick = () => {
          if (!drop.classList.contains("sure")) {
            drop.classList.add("sure");
            drop.textContent = t("emoji.sure");
            return;
          }
          mine.delete(name);
          keep();
        };
        cell.append(drop);
      }
      own.append(cell);
    }
    $("emoteAdd").disabled = mine.size >= MOST;
  }
  function keep() {
    try {
      localStorage.setItem(store, JSON.stringify(Object.fromEntries(mine)));
    } catch {}
    draw();
    share();
  }
  for (const name of emoji.keys()) {
    const b = button(name);
    b.onclick = () => insert(emoji.get(name));
    $("emojiList").append(b);
  }
  function toggle(on) {
    box.hidden = !on;
    $("emojiOpen").setAttribute("aria-expanded", String(on));
    if (on) {
      hints.hidden = true;
      draw();
      // Only as tall as the messages above the field, or its start is cut off.
      const list = $("messages").getBoundingClientRect(),
        form = $("chatForm").getBoundingClientRect();
      box.style.maxHeight =
        Math.max(120, Math.min(270, form.top - list.top)) + "px";
    }
  }
  $("emojiOpen").onclick = (e) => {
    toggle(box.hidden);
    // From the keyboard, go in; the list lies before this button.
    if (!e.detail && !box.hidden) $("emojiList").firstElementChild.focus();
  };
  box.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    toggle(false);
    $("emojiOpen").focus();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest?.("#emojiBox, #emojiOpen")) toggle(false);
  });
  // Enter in the name field must not send the message being written.
  $("emoteName").onkeydown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    $("emoteAdd").click();
  };
  $("emoteAdd").onclick = () => $("emoteFile").click();
  $("emoteFile").onchange = async () => {
    const file = $("emoteFile").files[0],
      name = plain($("emoteName").value || file?.name || "");
    $("emoteFile").value = "";
    if (!file) return;
    const note = (key) => (key ? label($("emoteNote"), key) : 0);
    $("emoteNote").textContent = "";
    if (!named.test(name)) return note("emoji.badName");
    if (emoji.has(name)) return note("emoji.taken");
    if (mine.size >= MOST && !mine.has(name)) return;
    try {
      const good = pictures({ [name]: await shrink(file) });
      if (!good.size) throw Error();
      mine.set(name, good.get(name));
    } catch {
      return note("emoji.badFile");
    }
    $("emoteName").value = "";
    keep();
  };
  // Suggestions while a name is being typed after a colon.
  let chosen = 0;
  function suggest() {
    const typed = field.value.slice(0, field.selectionStart),
      word = typed.match(/(?:^|\s):([a-z0-9_]{2,24})$/i)?.[1].toLowerCase();
    const list = word
      ? [...all().keys(), ...emoji.keys()]
          .filter((name) => name.includes(word))
          .sort((a, b) => b.startsWith(word) - a.startsWith(word))
          .slice(0, 6)
      : [];
    hints.replaceChildren();
    chosen = 0;
    for (const name of list) {
      const b = button(name, find(name)),
        text = document.createElement("span");
      text.textContent = ":" + name + ":";
      b.append(text);
      b.setAttribute("role", "option");
      b.onpointerdown = (e) => e.preventDefault();
      b.onclick = () => {
        insert(
          (find(name) ? ":" + name + ":" : emoji.get(name)) + " ",
          field.selectionStart - word.length - 1,
        );
        hints.hidden = true;
      };
      hints.append(b);
    }
    hints.hidden = !list.length;
    mark();
  }
  function mark() {
    for (const [i, b] of [...hints.children].entries())
      b.setAttribute("aria-selected", String(i === chosen));
  }
  field.addEventListener("input", suggest);
  field.addEventListener("blur", () => (hints.hidden = true));
  field.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (!hints.hidden || !box.hidden)) {
      e.stopPropagation();
      hints.hidden = true;
      return toggle(false);
    }
    if (hints.hidden) return;
    const n = hints.childElementCount;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      chosen = (chosen + (e.key === "ArrowDown" ? 1 : n - 1)) % n;
      mark();
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      hints.children[chosen].click();
    }
  });
  return {
    find,
    share: (to) => mine.size && share(to),
    receive(m, from) {
      if (!m.custom || typeof m.custom !== "object") return;
      others.set(from, pictures(m.custom));
      if (!box.hidden) draw();
    },
    left(from) {
      if (others.delete(from) && !box.hidden) draw();
    },
    close: () => toggle(false),
  };
}
