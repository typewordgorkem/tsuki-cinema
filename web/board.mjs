// Drawings and notes on and around the picture. Everyone's board is 16:9 and
// the film sits inset in it, so a mark is in the same place on every screen
// and there is room at the edges.
import { t, onLang } from "./i18n.mjs";
export const W = 1600,
  H = 900;
const INSET = 0.84,
  MOST = 300,
  POINTS = 400,
  colors = ["#ff5d5d", "#ffd34d", "#5be08a", "#5ab4ff", "#ffffff"];
const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
// Notes arrive from other people, so only plain shapes and text pass.
export function note(raw) {
  if (!raw || typeof raw !== "object") return;
  const { id, color, points, text, x, y } = raw;
  if (!/^[0-9a-f]{12}$/.test(id) || !whole(color, colors.length - 1)) return;
  if (typeof text === "string") {
    const clean = text.trim().slice(0, 200);
    return clean && whole(x, W) && whole(y, H)
      ? { id, color, text: clean, x, y }
      : undefined;
  }
  if (
    !Array.isArray(points) ||
    points.length < 2 ||
    points.length > POINTS * 2 ||
    points.length % 2 ||
    !points.every((v, i) => whole(v, i % 2 ? H : W))
  )
    return;
  return { id, color, points: [...points] };
}
export function board({ send, host, self, toast }) {
  const $ = (id) => document.getElementById(id),
    main = document.querySelector("main"),
    svg = $("board"),
    bar = $("boardBar"),
    stage = $("stage");
  // Each entry is a note plus who made it and whether only this person has it.
  const notes = new Map();
  let tool = "pen",
    color = 0,
    on = false,
    hidden = false,
    stroke,
    sent = 0;
  const NS = "http://www.w3.org/2000/svg",
    playing = () => $("welcome").hidden && $("platformPanel").hidden,
    mine = (n) => n.by === "me" || n.by === self();
  const id = () =>
    [...crypto.getRandomValues(new Uint8Array(6))]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  const big = () => (stage.clientWidth && stage.clientWidth < 600 ? 2.2 : 1);
  let drawnAt = 1;
  function place() {
    if (drawnAt !== big()) {
      drawnAt = big();
      for (const n of notes.values()) if (n.text) render(n);
    }
    const { clientWidth: w, clientHeight: h } = stage,
      width = Math.min(w, (h * 16) / 9) * INSET;
    stage.style.setProperty("--inset", width + "px");
  }
  new ResizeObserver(place).observe(stage);
  function show() {
    const seen = playing() && !hidden && (on || notes.size > 0);
    if (!playing()) on = false;
    main.classList.toggle("boarded", seen);
    main.classList.toggle("drawing", on);
    svg.classList.toggle("text", tool === "text");
    bar.hidden = !on;
    $("drawOpen").hidden = !playing();
    $("drawOpen").setAttribute("aria-pressed", String(on));
    $("drawPen").setAttribute("aria-pressed", String(tool === "pen"));
    $("drawText").setAttribute("aria-pressed", String(tool === "text"));
    $("drawHide").hidden = !notes.size || !playing();
    $("drawHide").setAttribute("aria-pressed", String(hidden));
    const own = [...notes.values()].some(mine);
    $("drawUndo").disabled = $("drawMine").disabled = !own;
    $("drawAll").hidden = !host;
    $("drawAll").disabled = !notes.size;
    for (const b of $("drawColors").children)
      b.setAttribute("aria-pressed", String(Number(b.value) === color));
  }
  for (const el of [$("welcome"), $("platformPanel")])
    new MutationObserver(show).observe(el, { attributeFilter: ["hidden"] });
  function render(n) {
    svg.querySelector(`[data-note="${n.id}"]`)?.remove();
    let el;
    if (n.text) {
      // On a small screen notes are drawn larger, or nobody could read them.
      const wide = 420 * big();
      el = document.createElementNS(NS, "foreignObject");
      const box = document.createElement("div");
      box.textContent = n.text;
      box.style.color = colors[n.color];
      box.style.fontSize = 26 * big() + "px";
      el.setAttribute("x", Math.min(n.x, W - wide));
      el.setAttribute("width", wide);
      el.setAttribute("height", H);
      el.append(box);
      // All of it stays on the board.
      requestAnimationFrame(() =>
        el.setAttribute(
          "y",
          Math.max(0, Math.min(n.y, H - box.offsetHeight - 10)),
        ),
      );
    } else {
      el = document.createElementNS(NS, "polyline");
      // A tap leaves a dot.
      const p = n.points.length > 2 ? n.points : [...n.points, ...n.points];
      el.setAttribute("points", p.join(" "));
      el.setAttribute("stroke", colors[n.color]);
    }
    el.dataset.note = n.id;
    svg.append(el);
  }
  function put(n, by, own, line) {
    if (!notes.has(n.id) && notes.size >= MOST) return false;
    notes.set(n.id, { ...n, by, own, line });
    render(n);
    return true;
  }
  function take(n) {
    notes.delete(n.id);
    svg.querySelector(`[data-note="${n.id}"]`)?.remove();
  }
  const open = ({ by, own, line, ...n }) => n;
  // The pieces of one long line share "line", so they are undone together.
  let line = 0;
  function add(n) {
    const before = notes.get(n.id),
      own = before ? before.own : !$("drawShare").checked;
    if (!put(n, "me", own, line)) return void toast(t("draw.full"));
    if (!own) send({ board: { add: n } });
    show();
  }
  const at = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    );
    return [
      Math.round(Math.max(0, Math.min(W, p.x))),
      Math.round(Math.max(0, Math.min(H, p.y))),
    ];
  };
  svg.onpointerdown = (e) => {
    if (e.button || e.target.closest("input")) return;
    const [x, y] = at(e);
    if (tool === "text") {
      e.preventDefault();
      return write(x, y);
    }
    line++;
    svg.setPointerCapture(e.pointerId);
    stroke = { id: id(), color, points: [x, y] };
    add(stroke);
    sent = Date.now();
  };
  svg.onpointermove = (e) => {
    if (!stroke) return;
    for (const one of e.getCoalescedEvents?.() ?? [e]) {
      const [x, y] = at(one),
        [a, b] = stroke.points.slice(-2);
      if (Math.hypot(x - a, y - b) < 4) continue;
      stroke.points.push(x, y);
      // A long line goes on as a new one from the same point.
      if (stroke.points.length >= POINTS * 2) {
        add(stroke);
        stroke = { id: id(), color, points: [x, y] };
      }
    }
    if (Date.now() - sent > 250) {
      sent = Date.now();
      add(stroke);
    } else render(stroke);
  };
  svg.onpointerup = svg.onpointercancel = () => {
    if (!stroke) return;
    const last = stroke;
    stroke = null;
    add(last);
  };
  function write(x, y) {
    // Leaving the field keeps what is in it.
    svg.querySelector(".writing input")?.blur();
    line++;
    const holder = document.createElementNS(NS, "foreignObject"),
      field = document.createElement("input");
    holder.setAttribute("class", "writing");
    holder.setAttribute("x", Math.min(x, W - 420));
    holder.setAttribute("y", Math.min(y, H - 60));
    holder.setAttribute("width", 420);
    holder.setAttribute("height", 60);
    field.maxLength = 200;
    field.placeholder = t("draw.write");
    field.setAttribute("aria-label", t("draw.write"));
    let done = false;
    const finish = (keep) => {
      if (done) return;
      done = true;
      const n = note({ id: id(), color, text: field.value, x, y });
      holder.remove();
      if (keep && n) add(n);
    };
    field.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === "Enter") finish(true);
      if (e.key === "Escape") finish(false);
    };
    field.onblur = () => finish(true);
    holder.append(field);
    svg.append(holder);
    field.focus();
  }
  function remove(list) {
    const shared = list.filter((n) => !n.own).map((n) => n.id);
    list.forEach(take);
    if (shared.length) send({ board: { remove: shared } });
    show();
  }
  for (const [value, code] of colors.entries()) {
    const b = document.createElement("button");
    b.type = "button";
    b.value = value;
    b.style.setProperty("--ink", code);
    const name = () =>
      b.setAttribute("aria-label", t("draw.color", { n: value + 1 }));
    name();
    onLang(name);
    b.onclick = () => {
      color = value;
      show();
    };
    $("drawColors").append(b);
  }
  $("drawPen").onclick = () => {
    tool = "pen";
    show();
  };
  $("drawText").onclick = () => {
    tool = "text";
    show();
  };
  $("drawUndo").onclick = () => {
    const own = [...notes.values()].filter(mine),
      last = own.at(-1);
    remove(own.filter((n) => n === last || (n.line && n.line === last.line)));
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && on && !document.querySelector("dialog[open]"))
      $("drawClose").click();
  });
  $("drawMine").onclick = () => remove([...notes.values()].filter(mine));
  $("drawAll").onclick = () => {
    [...notes.values()].forEach(take);
    send({ board: { clear: true } });
    show();
  };
  $("drawOpen").onclick = () => {
    on = !on;
    hidden = false;
    show();
  };
  $("drawClose").onclick = () => {
    on = false;
    show();
  };
  $("drawHide").onclick = () => {
    hidden = !hidden;
    if (hidden) on = false;
    show();
  };
  show();
  return {
    // What was drawn belongs to the film it was drawn on.
    fresh() {
      [...notes.values()].forEach(take);
      on = hidden = false;
      show();
    },
    // Someone new gets what is on the board.
    greet(to) {
      const all = [...notes.values()].filter((n) => !n.own);
      if (host)
        send({
          to,
          board: {
            all: all.map((n) => ({ ...open(n), by: mine(n) ? "host" : n.by })),
          },
        });
    },
    receive(m, name, from) {
      const b = m.board;
      if (!b || typeof b !== "object") return;
      if (b.add) {
        const n = note(b.add),
          old = n && notes.get(n.id);
        // Nobody can redraw someone else's note.
        if (!n || (old && old.by !== from)) return;
        const first = !notes.size;
        put(n, from, false);
        if (first && playing()) toast(t("draw.started", { name }));
      }
      if (Array.isArray(b.remove))
        for (const one of b.remove.slice(0, MOST)) {
          const n = notes.get(one);
          if (n && (n.by === from || from === "host") && !n.own) take(n);
        }
      if (from === "host") {
        if (b.clear) for (const n of [...notes.values()]) if (!n.own) take(n);
        if (Array.isArray(b.all)) {
          for (const n of [...notes.values()]) if (!n.own) take(n);
          for (const raw of b.all.slice(0, MOST)) {
            const n = note(raw);
            if (n) put(n, typeof raw.by === "string" ? raw.by : "host", false);
          }
        }
      }
      show();
    },
  };
}
