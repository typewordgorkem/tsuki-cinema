// Camera placement is local, even while the room changes sources.
const $ = (id) => document.getElementById(id);
const main = document.querySelector("main"),
  dock = $("dock"),
  handle = $("moveTiles"),
  size = $("tileSize");
let corner = 0,
  drag;
function position() {
  dock.dataset.corner = corner;
  main.style.setProperty("--camera", size.value + "px");
  try {
    localStorage.setItem("tsuki-layout", JSON.stringify([corner, size.value]));
  } catch {}
}
try {
  const [saved, width] = JSON.parse(localStorage.getItem("tsuki-layout"));
  if ([0, 1, 2, 3].includes(saved)) corner = saved;
  size.value = width;
} catch {}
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
  $("participants").focus();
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
    return;
  }
  try {
    await main.requestFullscreen();
  } catch {
    document.body.classList.toggle("expanded");
  }
};
