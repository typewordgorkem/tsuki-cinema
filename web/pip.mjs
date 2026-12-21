// Keeps everyone's camera and the mic/camera buttons in a small window above
// other tabs, so the room stays in view while a film plays in its own tab
// (Netflix, Apple TV). Chromium and Firefox float a copy of the tiles with
// Document Picture-in-Picture; Chromium also opens it by itself on a tab
// switch while the camera or mic is on. Safari can float one video only.
import { t } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
// Own layout: the page's responsive rules target aside and main.
const css = `body{max-width:none;margin:0;padding:8px;min-height:0;height:100vh;
display:grid;grid-template-rows:minmax(0,1fr) auto;gap:8px}
#tiles{display:grid;gap:8px;min-height:0;grid-auto-rows:minmax(0,1fr);
grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr))}
.tile{aspect-ratio:auto;min-height:0}.tools{justify-content:center}
#tiles:has(.tile:nth-child(3)){grid-template-columns:repeat(2,minmax(0,1fr))}#tiles .tile{border-radius:14px}.avatar{height:min(72px,40%);font-size:min(38px,8vh);margin:0}`;

export function floating(toast) {
  const button = $("float"),
    doc = "documentPictureInPicture" in window;
  button.hidden = !doc && !document.pictureInPictureEnabled;
  let win, timer;
  const clones = new Map();
  // Copies tiles by markup and shares each video's stream; muted, since the
  // room's own tiles already play the sound.
  function sync() {
    const d = win.document,
      tiles = [...document.querySelectorAll("#people .tile:not(#waiting)")];
    for (const [tile, c] of clones)
      if (!tiles.includes(tile)) {
        c.el.remove();
        clones.delete(tile);
      }
    for (const tile of tiles) {
      let c = clones.get(tile);
      if (c?.html !== tile.innerHTML) {
        const el = d.importNode(tile, true);
        el.querySelectorAll(".kick, #ownEdit").forEach((e) => e.remove());
        const level = el.querySelector(".volume");
        if (level)
          level.oninput = () => {
            const range = tile.querySelector(".volume");
            range.value = level.value;
            range.dispatchEvent(new Event("input"));
          };
        el.removeAttribute("tabindex");
        if (c) c.el.replaceWith(el);
        else d.getElementById("tiles").append(el);
        c = { el, html: tile.innerHTML };
        clones.set(tile, c);
      }
      const level = c.el.querySelector(".volume");
      if (level) level.value = tile.querySelector(".volume").value;
      c.el.className = tile.className;
      c.el.hidden = tile.hidden;
      const from = tile.querySelector("video"),
        to = c.el.querySelector("video");
      to.muted = true;
      if (to.srcObject !== from.srcObject) {
        to.srcObject = from.srcObject;
        to.play().catch(() => {});
      }
    }
    d.documentElement.className = document.documentElement.className;
    d.documentElement.classList.toggle(
      "light",
      document.documentElement.classList.contains("light"),
    );
    d.documentElement.lang = document.documentElement.lang;
    d.body.dataset.people = document.body.dataset.people;
    for (const id of ["mic", "cam"]) {
      const a = $(id),
        b = d.getElementById(id);
      if (b.innerHTML !== a.innerHTML) b.innerHTML = a.innerHTML;
      for (const name of ["title", "aria-label", "aria-pressed"])
        b.setAttribute(name, a.getAttribute(name) || "");
      b.disabled = a.disabled;
    }
  }
  async function open() {
    if (win) return;
    if (!doc) {
      const video = document.querySelector(
        "#people .peer video.show, #self.show",
      );
      if (!video) return toast(t("float.none"));
      return video.requestPictureInPicture().catch(() => {});
    }
    try {
      win = await documentPictureInPicture.requestWindow({
        width: 300,
        height: 420,
      });
    } catch {
      return;
    }
    const d = win.document;
    for (const s of document.styleSheets)
      if (s.href)
        d.head.append(
          Object.assign(d.createElement("link"), {
            rel: "stylesheet",
            href: s.href,
          }),
        );
    d.head.append(
      Object.assign(d.createElement("style"), { textContent: css }),
    );
    d.title = "Tsuki";
    d.body.innerHTML =
      '<div id="tiles"></div><div class="tools">' +
      '<button id="mic"></button><button id="cam"></button></div>';
    for (const id of ["mic", "cam"])
      d.getElementById(id).onclick = () => $(id).click();
    button.setAttribute("aria-pressed", "true");
    sync();
    timer = setInterval(sync, 500);
    win.addEventListener("pagehide", () => {
      clearInterval(timer);
      clones.clear();
      win = null;
      button.setAttribute("aria-pressed", "false");
    });
  }
  button.onclick = () => (win ? win.close() : open());
  // Chromium calls this when the tab is hidden while the camera or mic is on.
  try {
    navigator.mediaSession.setActionHandler("enterpictureinpicture", open);
  } catch {}
}
