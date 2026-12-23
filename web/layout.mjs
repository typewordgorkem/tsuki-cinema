// Camera placement is local, even while the room changes sources.
import { t, label, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const main = document.querySelector("main"),
  dock = $("dock"),
  handle = $("moveTiles"),
  size = $("viewSize");
let corner = 0,
  // Where the cameras were left when not in a corner, as parts of the way
  // across and down, so it holds on any window size.
  spot = null,
  drag;
function lay() {
  dock.dataset.corner = corner;
  dock.toggleAttribute("data-free", !!spot);
  dock.style.setProperty("--fx", spot?.[0] ?? 0);
  dock.style.setProperty("--fy", spot?.[1] ?? 0);
}
function position() {
  lay();
  fit();
  try {
    localStorage.setItem(
      "tsuki-layout",
      JSON.stringify([corner, size.value, spot]),
    );
  } catch {}
}
try {
  const [saved, width, at] = JSON.parse(localStorage.getItem("tsuki-layout"));
  if ([0, 1, 2, 3].includes(saved)) corner = saved;
  size.value = width;
  if (at?.length === 2 && at.every((v) => v >= 0 && v <= 1)) spot = at;
} catch {}
$("home").href = location.pathname;
// Cameras over the film keep their shape: when they would not all fit above
// the player's own buttons, the whole strip gets smaller, not flatter.
const people = $("people"),
  tiles = () =>
    [...people.querySelectorAll(".tile:not([hidden])")].filter(
      (el) => getComputedStyle(el).display !== "none",
    );
// Beside the film everyone gets the same frame, as large as fits and close to
// the shape of a camera picture, so no face is cut to a strip.
const upright = matchMedia("(orientation: portrait)");
function gallery() {
  const style = getComputedStyle(dock),
    on =
      innerHeight > 520 &&
      style.position !== "absolute" &&
      style.display !== "none" &&
      (style.display !== "contents" || (upright.matches && $("chat").hidden));
  people.classList.toggle("gallery", on);
  if (!on) return;
  const GAP = 8,
    n = tiles().length,
    talking = !$("chat").hidden,
    // Rounded up by half a pixel, a full row would break into two.
    width = (dock.clientWidth || people.clientWidth) - 1,
    // Next to the chat the faces take a share of the column, not all of it.
    height = talking
      ? dock.clientHeight *
        Math.min(0.55, 0.34 * main.style.getPropertyValue("--zoom"))
      : people.clientHeight;
  let best = [0, 0, 0];
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols),
      w = (width - GAP * (cols - 1)) / cols,
      h = Math.min((height - GAP * (rows - 1)) / rows, w / 1.15),
      fits = Math.min(w, h * 1.7);
    if (fits * h > best[0] * best[1]) best = [fits, h, rows];
  }
  const [w, h, rows] = best.map(Math.floor);
  people.style.setProperty("--w", w + "px");
  people.style.setProperty("--h", h + "px");
  people.style.setProperty(
    "--all",
    talking ? rows * h + (rows - 1) * GAP + "px" : "auto",
  );
}
function fit() {
  const all = tiles().length,
    cams = document.querySelectorAll("#people .tile video.show").length,
    around = corner % 2 ? 205 : 140,
    room = $("stage").clientHeight - around - (all - cams) * 42 - cams * 8;
  // The slider also widens the people's side of the room.
  main.style.setProperty("--zoom", size.value / size.defaultValue);
  const wide = (rows) =>
    Math.round(
      Math.max(
        80,
        Math.min(
          size.value * Math.max(1, innerWidth / 1700),
          innerWidth * 0.3,
          cams ? (room / rows) * 1.6 : Infinity,
        ),
      ),
    );
  // Four or five in one column on a low screen would be stamps.
  const pair = cams > 3 && wide(cams) < 140;
  people.classList.toggle("pair", pair);
  main.style.setProperty(
    "--tile",
    wide(pair ? Math.ceil(all / 2) : cams) + "px",
  );
  gallery();
}
const refit = new ResizeObserver(fit);
for (const el of [$("stage"), dock, people]) refit.observe(el);
const watch = new MutationObserver(fit);
watch.observe($("chat"), { attributeFilter: ["hidden"] });
watch.observe(main, { attributeFilter: ["class"] });
watch.observe(document.body, { attributeFilter: ["class"] });
new MutationObserver(fit).observe($("people"), {
  subtree: true,
  childList: true,
  attributeFilter: ["class", "hidden"],
});
position();
// The slider in the menu works in every arrangement, the buttons on the
// cameras are closer at hand while they lie over the film.
size.oninput = position;
for (const [id, by] of [
  ["smaller", -25],
  ["bigger", 25],
])
  $(id).onclick = () => {
    size.value = Number(size.value) + by;
    position();
  };
// Where the cameras are while something plays. "pinned" keeps them off the
// film; a row above it and the wide grid build on that.
const views = {
  over: ["viewOver", []],
  top: ["viewTop", ["pinned", "viewTop"]],
  side: ["participants", ["pinned"]],
  grid: ["viewGrid", ["pinned", "viewGrid"]],
  hidden: ["viewHidden", ["noTiles"]],
};
let view;
function arrange(next) {
  view = Object.hasOwn(views, next) ? next : "over";
  main.classList.remove("pinned", "viewTop", "viewGrid", "noTiles");
  main.classList.add(...views[view][1]);
  mark();
  try {
    localStorage.setItem("tsuki-view", view);
  } catch {}
}
function mark() {
  for (const [name, [id]] of Object.entries(views))
    $(id).setAttribute("aria-pressed", String(name === view));
  // Upright these two look the same as the first one.
  if (upright.matches && ["side", "grid"].includes(view))
    $("viewOver").setAttribute("aria-pressed", "true");
}
const dockAgain = () => document.dispatchEvent(new Event("tsuki-dock"));
for (const [name, [id]] of Object.entries(views))
  $(id).onclick = () => {
    dockAgain();
    arrange(view === name ? "over" : name);
  };
// Without room beside the film, the cameras are under it, or on a phone held
// sideways next to it. The button says which.
const low = matchMedia("(max-height: 520px)");
const place = () => {
  label(
    $("viewOver").querySelector("[data-i18n]") || $("viewOver"),
    upright.matches ? "view.below" : low.matches ? "view.side" : "view.over",
  );
  mark();
};
for (const media of [upright, low]) media.addEventListener("change", place);
place();
let kept;
try {
  kept = localStorage.getItem("tsuki-view");
} catch {}
arrange(kept);
let shown = view === "hidden" ? "over" : view;
$("hideTiles").onclick = () => {
  shown = view;
  arrange("hidden");
  $("showTiles").focus();
};
$("showTiles").onclick = () => arrange(shown);
// Turning on your camera means wanting to see it.
$("cam").addEventListener("click", () => {
  if (view === "hidden" && !$("self").classList.contains("show"))
    arrange(shown);
});
// Your own picture can go away while the others still see you.
function alone(on) {
  main.classList.toggle("noSelf", on);
  $("hideSelf").setAttribute("aria-pressed", String(on));
  try {
    localStorage.setItem("tsuki-self", on ? "hidden" : "shown");
  } catch {}
}
$("hideSelf").onclick = () => alone(!main.classList.contains("noSelf"));
try {
  if (localStorage.getItem("tsuki-self") === "hidden") alone(true);
} catch {}

// The film in a small window. A video element can leave the page; an embedded
// player would start over if it moved, so it shrinks inside the page instead.
const film = $("film"),
  stage = $("stage"),
  bar = $("miniBar");
const leaves = () =>
  !film.hidden && film.videoWidth > 0 && document.pictureInPictureEnabled;
let moved = [0, 0];
function mini(on) {
  // The people take the film's place, so they have to be there.
  if (on && view === "hidden") arrange("over");
  if (on) dockAgain();
  main.classList.toggle("mini", on);
  bar.hidden = !on;
  moved = [0, 0];
  stage.style.translate = "";
  $("pop").setAttribute("aria-pressed", String(on));
}
$("pop").onclick = async () => {
  if (main.classList.contains("mini")) return mini(false);
  if (document.pictureInPictureElement === film)
    return document.exitPictureInPicture();
  if (leaves())
    try {
      return await film.requestPictureInPicture();
    } catch {}
  mini(true);
};
for (const type of ["enterpictureinpicture", "leavepictureinpicture"])
  film.addEventListener(type, () =>
    $("pop").setAttribute("aria-pressed", String(type[0] === "e")),
  );
$("miniClose").onclick = () => mini(false);
const nothing = () => !$("welcome").hidden || !$("platformPanel").hidden;
for (const id of ["welcome", "platformPanel"])
  new MutationObserver(() => {
    $("pop").hidden = nothing();
    if (!nothing()) return;
    mini(false);
    if (document.pictureInPictureElement === film)
      document.exitPictureInPicture().catch(() => {});
  }).observe($(id), { attributeFilter: ["hidden"] });
let held;
bar.onpointerdown = (e) => {
  if (e.target.closest("button")) return;
  held = [e.clientX - moved[0], e.clientY - moved[1]];
  bar.setPointerCapture(e.pointerId);
};
bar.onpointermove = (e) =>
  held && shift([e.clientX - held[0], e.clientY - held[1]]);
window.addEventListener(
  "resize",
  () => main.classList.contains("mini") && shift(moved),
);
function shift(next) {
  const box = stage.getBoundingClientRect();
  // It stays within the window.
  moved = next.map((to, i) => {
    const [start, length, room] = i
      ? [box.top, box.height, innerHeight]
      : [box.left, box.width, innerWidth];
    const home = start - moved[i];
    return Math.max(-home, Math.min(room - length - home, to));
  });
  stage.style.translate = moved.map((v) => v + "px").join(" ");
}
bar.onpointerup = bar.onpointercancel = () => (held = null);
// Cameras over the film follow the pointer. Let go near a corner and they
// settle in it; anywhere else they stay where they were put. The other
// arrangements have fixed places, so nothing there can be dragged.
const SNAP = 90,
  EDGE = 36;
const loose = () => getComputedStyle(dock).position === "absolute";
// How far the strip can travel, and where it is, from 0 to 1 both ways.
function travel() {
  const area = $("stage").getBoundingClientRect(),
    box = dock.getBoundingClientRect(),
    room = [area.width - box.width - 24, area.height - box.height - 76];
  return {
    room: room.map((v) => Math.max(1, v)),
    at: [box.left - area.left - 12, box.top - area.top - 12],
  };
}
function put([x, y], room) {
  spot = [x / room[0], y / room[1]].map((v) =>
    Math.max(0, Math.min(1, v || 0)),
  );
  // The chat and captions keep to the other side.
  corner = Number(spot[0] < 0.5) + 2 * Number(spot[1] > 0.5);
  lay();
}
function settle() {
  const before = dock.getBoundingClientRect(),
    { room } = travel(),
    // Distance to the nearer edge each way.
    gap = spot.map((v, i) => Math.min(v, 1 - v) * room[i]);
  if (Math.max(...gap) < SNAP) spot = null;
  else spot = spot.map((v, i) => (gap[i] < EDGE ? Math.round(v) : v));
  position();
  const after = dock.getBoundingClientRect();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    dock.animate(
      [
        {
          transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)`,
        },
        { transform: "none" },
      ],
      { duration: 160, easing: "ease-out" },
    );
}
dock.addEventListener("pointerdown", (e) => {
  if (
    e.button ||
    !loose() ||
    !e.target.closest("#moveTiles, .tile") ||
    e.target.closest("input, .tile button")
  )
    return;
  const { at, room } = travel();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at, room };
  // At once: a quick first move may already be over an embedded player.
  dock.setPointerCapture(e.pointerId);
});
// A tile's picture must not start the browser's own drag and drop.
dock.addEventListener("dragstart", (e) => e.preventDefault());
dock.addEventListener("pointermove", (e) => {
  if (drag?.id !== e.pointerId) return;
  const by = [e.clientX - drag.x, e.clientY - drag.y];
  if (!drag.moving) {
    if (Math.hypot(...by) < 5) return;
    drag.moving = true;
    dock.classList.add("dragging");
  }
  put([drag.at[0] + by[0], drag.at[1] + by[1]], drag.room);
});
for (const type of ["pointerup", "pointercancel"])
  dock.addEventListener(type, () => {
    const moving = drag?.moving;
    drag = null;
    dock.classList.remove("dragging");
    if (moving) settle();
  });
// A press without a drag leaves the cameras where they are; jumping away from
// the pointer surprised people. Enter goes to the next corner.
handle.onclick = (e) => {
  if (e.detail) return;
  spot = null;
  corner = (corner + 1) % 4;
  position();
};
handle.onkeydown = (e) => {
  const by = {
    ArrowLeft: [-24, 0],
    ArrowRight: [24, 0],
    ArrowUp: [0, -24],
    ArrowDown: [0, 24],
  }[e.key];
  if (!by || !loose()) return;
  // Here the arrows move the cameras, not the film.
  e.preventDefault();
  e.stopPropagation();
  const { at, room } = travel();
  put([at[0] + by[0], at[1] + by[1]], room);
  position();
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
  // An upright phone has no more room to give; sideways it does.
  if (!matchMedia("(pointer: coarse) and (max-width: 560px)").matches) return;
  try {
    await screen.orientation.lock("landscape");
  } catch {
    $("notice").textContent = t("turn");
    $("notice").hidden = false;
    setTimeout(() => ($("notice").hidden = true), 4500);
  }
};

// A player's own full screen would leave the cameras and the chat behind, so
// hand over to ours. Someone alone has neither.
const company = () =>
  document.body.classList.contains("online") ||
  document.querySelector("#people video.show");
document.addEventListener("fullscreenchange", async () => {
  const el = document.fullscreenElement;
  if (!el || el === main || !$("stage").contains(el) || !company()) return;
  await document.exitFullscreen();
  if (!document.body.classList.contains("expanded")) $("wide").click();
});
// iPhones can only fill the screen with the bare video; fill the page instead.
$("film").addEventListener("webkitbeginfullscreen", () => {
  if (!company()) return;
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
  menu.style.maxHeight = innerHeight - 16 + "px";
  menu.style.top = Math.max(8, r.top - menu.offsetHeight - 12) + "px";
});

// When a key press takes away what had the focus, a closed dialog or a hidden
// button, the next Tab goes on from the room and not from the page's top.
document.addEventListener(
  "keydown",
  (e) => {
    if (
      !["Enter", " ", "Escape"].includes(e.key) ||
      document.activeElement === document.body
    )
      return;
    setTimeout(() => {
      if (
        document.activeElement === document.body &&
        !document.querySelector("dialog[open]")
      )
        main.focus({ preventScroll: true });
    }, 300);
  },
  true,
);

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
  $("wide").dataset.cap = filled() ? t("cap.wideExit") : text;
  $("wide").title = text;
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
  regain();
  main.classList.add("idle");
}
// A click on an embedded player leaves the keyboard in it, where the room's
// keys do nothing. Once the pointer is out of the player, take it back.
function regain() {
  if (!tabbing && document.activeElement?.matches("#stage iframe"))
    document.activeElement.blur();
}
document.addEventListener("pointermove", (e) => {
  regain();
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
