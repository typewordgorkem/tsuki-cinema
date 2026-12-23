// Keeps everyone's camera and the mic/camera buttons in a small window above
// other tabs, so the room stays in view while a film plays in its own tab
// (Netflix, Apple TV). Chromium and Firefox float a copy of the tiles with
// Document Picture-in-Picture; Chromium also opens it by itself on a tab
// switch while the camera or mic is on. Safari can float one video only.
import { t } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
// A complete style of its own: the page's rules for wide and narrow screens
// would read this window's size and pull the layout apart.
const css = `*{box-sizing:border-box}[hidden]{display:none!important}
:root{color-scheme:dark;--bg:#111117;--tile:#262833;--ink:#fff;--line:#ffffff1f;--btn:#262833}
:root.light{color-scheme:light;--bg:#f7f5f1;--tile:#ecdcd2;--ink:#2a2230;--line:#00000017;--btn:#fff}
body{margin:0;padding:8px;height:100vh;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:8px;
background:var(--bg);color:var(--ink);font:500 13px system-ui,sans-serif}
#tiles{display:grid;gap:8px;min-height:0;grid-auto-rows:minmax(0,1fr)}
.tile{position:relative;min-height:0;overflow:hidden;border-radius:12px;background:var(--tile);
display:grid;place-items:center;container-type:size}
.tile video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;visibility:hidden}
.tile video.show{visibility:visible}
#self{transform:scaleX(-1)}
.avatar{font-size:min(44px,50cqh);line-height:1}
.avatar img{display:block;width:1.6em;height:1.6em;border-radius:50%;object-fit:cover}
.tile label{position:absolute;left:6px;bottom:6px;max-width:calc(100% - 46px);display:flex;align-items:center;
gap:6px;padding:4px 8px;border-radius:8px;background:#101019bb;color:#fff;font-size:12px}
.tile label span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tile label i{flex:none;width:7px;height:7px;border-radius:50%;background:#80dabc}
.tile>span{position:absolute;right:6px;bottom:6px;padding:5px;border-radius:8px;background:#101019bb;color:#fff}
svg{display:block;width:15px;height:15px}
.peerTools{position:absolute;top:6px;right:6px;display:flex;padding:6px 8px;border-radius:8px;
background:#101019bb;opacity:0;transition:opacity .15s}
.tile:hover .peerTools,.tile:has(:focus-visible) .peerTools{opacity:1}
.volume{width:min(90px,60cqw);height:14px;margin:0;accent-color:#ffaf88}
.tile.speaking{outline:3px solid #80dabc;outline-offset:-3px}
@container (max-height:70px){.peerTools{display:none}}
@container (max-height:80px){.tile label,.tile>span:not(.mic){display:none}}
#news{grid-row:1;margin:0;padding:6px 10px;border-radius:10px;background:#ffd2c5;color:#23150e;overflow:hidden;
text-overflow:ellipsis;white-space:nowrap}
body:has(#news:not([hidden])){grid-template-rows:auto minmax(0,1fr) auto}
.tools{display:flex;justify-content:center;gap:8px}
.tools button{display:grid;place-items:center;width:52px;height:38px;padding:0;cursor:pointer;
border:1px solid var(--line);border-radius:12px;background:var(--btn);color:inherit}
.tools button[aria-pressed=true]{background:#ffaf88;color:#23150e}
.tools button:disabled{opacity:.5}
.tools button:focus-visible{outline:2px solid #ffaf88;outline-offset:2px}
.tools svg{width:20px;height:20px}`;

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
    // The latest message or notice, for someone watching in another tab.
    const news = [$("notice"), $("peek")].find((el) => !el.hidden),
      line = d.getElementById("news");
    line.hidden = !news;
    if (news)
      line.textContent =
        news.id === "notice"
          ? news.textContent
          : [...news.querySelectorAll("strong, span")]
              .map((el) => el.textContent)
              .join(": ");
    d.documentElement.lang = document.documentElement.lang;
    arrange();
    for (const id of ["mic", "cam"]) {
      const a = $(id),
        b = d.getElementById(id);
      if (b.innerHTML !== a.innerHTML) b.innerHTML = a.innerHTML;
      for (const name of ["title", "aria-label", "aria-pressed"])
        b.setAttribute(name, a.getAttribute(name) || "");
      b.disabled = a.disabled;
    }
  }
  // Picks the column count that leaves the largest pictures.
  function arrange() {
    const box = win.document.getElementById("tiles"),
      n = clones.size;
    let best = 1,
      size = 0;
    for (let columns = 1; columns <= n; columns++) {
      const width = Math.min(
        box.clientWidth / columns,
        (box.clientHeight / Math.ceil(n / columns)) * (4 / 3),
      );
      if (width > size) [best, size] = [columns, width];
    }
    box.style.gridTemplateColumns = `repeat(${best}, minmax(0, 1fr))`;
  }
  async function open() {
    if (win) return;
    if (!doc) {
      const out = document.pictureInPictureElement;
      if (out?.closest("#people")) return document.exitPictureInPicture();
      const video = document.querySelector(
        "#people .peer video.show, #self.show",
      );
      if (!video) return toast(t("float.none"));
      video.onenterpictureinpicture = () =>
        button.setAttribute("aria-pressed", "true");
      video.onleavepictureinpicture = () =>
        button.setAttribute("aria-pressed", "false");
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
    d.head.append(
      Object.assign(d.createElement("style"), { textContent: css }),
    );
    d.title = "Tsuki";
    d.body.innerHTML =
      '<p id="news" role="status" hidden></p><div id="tiles"></div><div class="tools">' +
      '<button id="mic"></button><button id="cam"></button></div>';
    for (const id of ["mic", "cam"])
      d.getElementById(id).onclick = () => $(id).click();
    button.setAttribute("aria-pressed", "true");
    // Each camera shows once: here, until this window closes.
    document.querySelector("main").classList.add("floated");
    sync();
    timer = setInterval(sync, 500);
    win.addEventListener("resize", arrange);
    win.addEventListener("pagehide", () => {
      clearInterval(timer);
      clones.clear();
      win = null;
      document.querySelector("main").classList.remove("floated");
      button.setAttribute("aria-pressed", "false");
    });
  }
  // Placing the cameras in the room brings them back to it.
  document.addEventListener("tsuki-dock", () => win?.close());
  button.onclick = () => (win ? win.close() : open());
  // Chromium calls this when the tab is hidden while the camera or mic is on.
  try {
    navigator.mediaSession.setActionHandler("enterpictureinpicture", open);
  } catch {}
}
