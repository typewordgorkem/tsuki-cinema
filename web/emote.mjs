import { emotes } from "./core.mjs";
import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const gap = 150;
export function reactions(send) {
  const recent = new Map();
  function show(index, name, from = "") {
    const now = Date.now();
    // Each sender gets a short cooldown and the stage keeps a bounded number.
    if (now - (recent.get(from) || 0) < gap) return false;
    if ($("floats").childElementCount >= 24) return false;
    recent.set(from, now);
    const el = document.createElement("div");
    el.className = "float";
    el.style.left = 6 + Math.random() * 78 + "%";
    el.style.setProperty("--sway", (Math.random() * 2 - 1) * 28 + "px");
    const face = document.createElement("span");
    face.textContent = emotes[index];
    const who = document.createElement("small");
    who.textContent = name;
    el.append(face, who);
    el.onanimationend = () => el.remove();
    $("floats").append(el);
    return true;
  }
  emotes.forEach((emote, i) => {
    const b = document.createElement("button");
    b.textContent = emote;
    b.dataset.emote = emote;
    b.setAttribute("aria-label", t("react.label", { e: emote }));
    b.onclick = () => {
      if (show(i, t("you"))) send({ emote: i });
    };
    $("reactions").append(b);
  });
  // 1 to 8 react without opening anything over the film.
  document.addEventListener("keydown", (e) => {
    const b = /^[1-9]$/.test(e.key) && $("reactions").children[e.key - 1];
    if (
      b &&
      !(e.ctrlKey || e.metaKey || e.altKey || e.repeat) &&
      !e.target.closest("input, textarea, select, dialog, [contenteditable]") &&
      !document.querySelector("dialog[open]")
    )
      b.click();
  });
  onLang(() =>
    $("reactions").childNodes.forEach((b) =>
      b.setAttribute("aria-label", t("react.label", { e: b.dataset.emote })),
    ),
  );
  $("reactions").addEventListener("toggle", (e) => {
    if (e.newState !== "open") return;
    const r = $("react").getBoundingClientRect(),
      box = $("reactions");
    box.style.left =
      Math.min(
        Math.max(r.left + r.width / 2, box.offsetWidth / 2 + 8),
        innerWidth - box.offsetWidth / 2 - 8,
      ) + "px";
    // Open above the film's own buttons, not on them.
    const film = $("stage").getBoundingClientRect(),
      top = r.top - box.offsetHeight - 12;
    box.style.top =
      Math.max(
        8,
        top < film.bottom && r.top - film.bottom < 80
          ? Math.min(top, film.bottom - 76 - box.offsetHeight)
          : top,
      ) + "px";
  });
  return {
    receive(m, name, from) {
      if (Number.isInteger(m.emote) && m.emote >= 0 && m.emote < emotes.length)
        show(m.emote, name, from);
    },
  };
}
