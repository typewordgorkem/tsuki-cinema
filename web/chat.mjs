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
    rung = 0,
    quiet = localStorage.getItem("tsuki-chime") === "off";
  function bell() {
    $("chime").setAttribute("aria-pressed", String(!quiet));
    $("chime").textContent = quiet ? "Ses kapalı" : "Ses açık";
  }
  bell();
  $("chime").onclick = () => {
    quiet = !quiet;
    localStorage.setItem("tsuki-chime", quiet ? "off" : "on");
    bell();
    if (!quiet) chime();
  };
  const shown = () => panel.matches(":popover-open");
  function badge() {
    $("unread").hidden = !unread;
    $("unread").textContent = unread > 9 ? "9+" : String(unread);
  }
  function add(name, text, mine) {
    const li = document.createElement("li"),
      who = document.createElement("strong");
    if (mine) li.className = "mine";
    who.textContent = name;
    li.append(who, document.createTextNode(text));
    $("messages").append(li);
    while ($("messages").childElementCount > 200)
      $("messages").firstElementChild.remove();
    $("chatEmpty").hidden = true;
    $("messages").scrollTop = $("messages").scrollHeight;
  }
  function open() {
    panel.showPopover();
    unread = 0;
    badge();
    $("chatText").focus();
  }
  $("talk").onclick = () => (shown() ? panel.hidePopover() : open());
  $("chatClose").onclick = () => panel.hidePopover();
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") panel.hidePopover();
  });
  $("chatForm").onsubmit = (e) => {
    e.preventDefault();
    const text = $("chatText").value.trim();
    if (!text) return;
    $("chatText").value = "";
    add("Sen", text, true);
    send({ chat: text });
  };
  return {
    receive(m, name, from) {
      if (typeof m.chat !== "string") return;
      const text = m.chat.trim().slice(0, 500),
        now = Date.now();
      // A short per-sender gap keeps a misbehaving client from flooding the room.
      if (!text || now - (last.get(from) || 0) < 250) return;
      last.set(from, now);
      add(name, text, false);
      if (!quiet && (!shown() || document.hidden) && now - rung > 1500) {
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
