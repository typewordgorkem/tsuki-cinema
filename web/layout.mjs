// Camera placement is local, even while the room changes sources.
import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const main = document.querySelector("main"),
  dock = $("dock"),
  handle = $("moveTiles"),
  size = $("tileSize");
let corner = 0,
  drag;
function position() {
  dock.dataset.corner = corner;
  fit();
  try {
    localStorage.setItem("tsuki-layout", JSON.stringify([corner, size.value]));
  } catch {}
}
try {
  const [saved, width] = JSON.parse(localStorage.getItem("tsuki-layout"));
  if ([0, 1, 2, 3].includes(saved)) corner = saved;
  size.value = width;
} catch {}
// The preview page moves its base address into a version folder.
$("home").href = location.pathname;
// Cameras over the film keep their shape: when they would not all fit above
// the player's own buttons, the whole strip gets smaller, not flatter.
function fit() {
  const all = document.querySelectorAll("#people .tile:not([hidden])").length,
    cams = document.querySelectorAll("#people .tile video.show").length,
    around = corner % 2 ? 205 : 140,
    room = $("stage").clientHeight - around - (all - cams) * 42 - cams * 8;
  // The slider also widens the people's side of the room.
  main.style.setProperty("--zoom", size.value / size.defaultValue);
  main.style.setProperty(
    "--tile",
    Math.round(
      Math.max(
        80,
        Math.min(
          size.value * Math.max(1, innerWidth / 1700),
          innerWidth * 0.3,
          cams ? (room / cams) * 1.6 : Infinity,
        ),
      ),
    ) + "px",
  );
}
new ResizeObserver(fit).observe($("stage"));
new MutationObserver(fit).observe($("people"), {
  subtree: true,
  childList: true,
  attributeFilter: ["class", "hidden"],
});
position();
size.oninput = position;
function pin(value) {
  main.classList.toggle("pinned", value);
  main.classList.remove("noTiles");
  $("participants").setAttribute("aria-pressed", String(value));
}
$("participants").onclick = () => pin(!main.classList.contains("pinned"));
$("hideTiles").onclick = () => {
  pin(false);
  main.classList.add("noTiles");
  $("more").focus();
};
handle.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY];
  handle.setPointerCapture(e.pointerId);
};
handle.onpointercancel = () => (drag = null);
handle.onpointerup = (e) => {
  if (!drag) return;
  const [x, y] = drag;
  drag = null;
  const bounds = $("stage").getBoundingClientRect();
  corner =
    Math.hypot(x - e.clientX, y - e.clientY) < 6
      ? (corner + 1) % 4
      : Number(e.clientX < bounds.x + bounds.width / 2) +
        2 * Number(e.clientY > bounds.y + bounds.height / 2);
  position();
};
handle.onclick = (e) => {
  if (e.detail === 0) {
    corner = (corner + 1) % 4;
    position();
  }
};

$("wide").onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (document.body.classList.contains("expanded")) {
    document.body.classList.remove("expanded");
    return wake();
  }
  try {
    await main.requestFullscreen();
  } catch {
    document.body.classList.toggle("expanded");
    wake();
  }
};

// A player's own full screen would leave the cameras behind, so hand over to
// ours. When nobody's camera is on there is nothing to lose.
const withCameras = () => document.querySelector("#people video.show");
document.addEventListener("fullscreenchange", async () => {
  const el = document.fullscreenElement;
  if (!el || el === main || !$("stage").contains(el) || !withCameras()) return;
  await document.exitFullscreen();
  if (!document.body.classList.contains("expanded")) $("wide").click();
});
// iPhones can only fill the screen with the bare video; fill the page instead.
$("film").addEventListener("webkitbeginfullscreen", () => {
  if (!withCameras()) return;
  $("film").webkitExitFullscreen();
  document.body.classList.add("expanded");
});

const menu = $("menu");
// First, so a dialog opened from here hands the focus back to "More".
menu.addEventListener(
  "click",
  (e) => e.target.closest("button") && menu.hidePopover(),
  true,
);
const trays = () => {
  for (const id of ["menu", "reactions"])
    if ($(id).matches(":popover-open")) $(id).hidePopover();
};
window.addEventListener("resize", trays);
// Forget the last place at once; "toggle" arrives a moment later.
menu.addEventListener("beforetoggle", () => menu.removeAttribute("style"));
menu.addEventListener("toggle", (e) => {
  if (e.newState !== "open") return;
  const r = $("more").getBoundingClientRect();
  menu.style.left =
    Math.max(8, Math.min(r.right, innerWidth - 8) - menu.offsetWidth) + "px";
  menu.style.top = Math.max(8, r.top - menu.offsetHeight - 12) + "px";
});

// A button pressed with the pointer lets go of the keyboard afterwards, so
// Space, K, M and F keep working on the film. Keyboard users keep their focus.
document.addEventListener("click", (e) => {
  const el = document.activeElement;
  if (e.detail && el?.closest("main button")) el.blur();
});
document.addEventListener("pointerup", (e) => {
  if (e.target.matches?.('main input[type="range"]'))
    setTimeout(() => e.target.blur());
});

// In full screen the controls leave a still room to the film.
const busy =
  ":has(#welcome:not([hidden]), #platformPanel:not([hidden]), #ended:not([hidden]), #unlock:not([hidden]), #approval:not([hidden]), #chat:not([hidden]), #mixer:not([hidden]))";
let resting, seen, tabbing;
const filled = () =>
  document.fullscreenElement === main ||
  document.body.classList.contains("expanded");
function names() {
  const text = t(filled() ? "wide.exit" : "wide");
  $("wide").dataset.cap = $("wide").title = text;
  $("wide").setAttribute("aria-label", text);
}
onLang(names);
function wake() {
  names();
  seen = null;
  main.classList.remove("idle");
  clearTimeout(resting);
  if (filled())
    // Movement inside an embedded player is invisible here, so wait longer.
    resting = setTimeout(
      rest,
      main.matches(":has(iframe:hover)") ? 8000 : 3000,
    );
}
function rest() {
  if (
    (tabbing && main.matches(":has(:focus-visible)")) ||
    main.matches(busy) ||
    document.querySelector("dialog[open]")
  )
    return wake();
  trays();
  main.classList.add("idle");
}
document.addEventListener("pointermove", (e) => {
  // Hiding the controls moves the page under a still pointer.
  if (main.classList.contains("idle")) {
    const [x, y] = seen || [];
    seen = [e.clientX, e.clientY];
    if (x === undefined || (x === e.clientX && y === e.clientY)) return;
  }
  wake();
});
// Escape hands focus back to a button without anyone looking for one.
document.addEventListener("keydown", (e) => {
  if (e.key === "Tab" || e.key === "Escape") tabbing = e.key === "Tab";
});
document.addEventListener("pointerdown", () => (tabbing = false));
for (const type of ["pointerdown", "keydown", "fullscreenchange"])
  document.addEventListener(type, wake, true);
