import { guide } from "./guide.mjs";
import { broadcast } from "./broadcast.mjs";
import { createPlayer } from "./player.mjs";
import { connect, media, seats } from "./room.mjs";
import { token, valid, profile, sign } from "./core.mjs";
import { profiles, paint } from "./profile.mjs";
import { reactions } from "./emote.mjs";
import { chat } from "./chat.mjs";
import { local, live } from "./mode.mjs";
const $ = (id) => document.getElementById(id);
const icons = {
  cast: "M2 16V4h20v12h-5M12 21V10m-4 4 4-4 4 4M2 16h5",
  play: "M6 4v16l14-8Z",
  link: "M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
  film: "M3 3h18v18H3zM7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4M7 12h10",
  mute: "M2 2l20 20M9 9v3a3 3 0 0 0 5 2M15 9V5a3 3 0 0 0-5-2M5 11a7 7 0 0 0 12 6M12 18v4m-4 0h8",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8",
  off: "M2 2l20 20M3 6h3m4 0h5v5l6-4v10l-3-2M3 6v12h12v-3",
  cam: "M2 6h13v12H2ZM15 11l7-4v10l-7-4",
  wide: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  exit: "M2 15Q12 6 22 15l-3 4-4-3v-2H9v2l-4 3Z",
  x: "M6 6l12 12M6 18L18 6",
  edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  chat: "M4 5h16v11H9l-5 4z",
  send: "M3 11l18-8-8 18-2-8z",
  smile:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 14a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01",
};
function icon(el, key) {
  el.querySelector("svg")?.remove();
  el.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      icons[key] +
      '"/></svg>',
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => icon(el, el.dataset.icon));
const host = !location.hash,
  secret = host ? token() : location.hash.slice(1);
const status = (s) => ($("status").textContent = s);
let hide;
function toast(s) {
  $("notice").textContent = s;
  $("notice").hidden = false;
  clearTimeout(hide);
  hide = setTimeout(() => ($("notice").hidden = true), 4500);
}
$("mode").textContent = local ? "Kendi sunucun" : "Doğrudan bağlantı";
$("address").value = location.href.split("#")[0] + "#" + secret;
$("invite").hidden = !host;
$("invite").onclick = () => $("share").showModal();
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("address").value);
    $("share").close();
    toast("Davet bağlantısı kopyalandı");
  } catch {
    $("address").select();
    document.execCommand("copy");
  }
};
document
  .querySelectorAll(".close")
  .forEach((el) => (el.onclick = () => el.closest("dialog").close()));
$("wide").onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  const main = document.querySelector("main");
  try {
    await main.requestFullscreen();
  } catch {
    document.body.classList.toggle("expanded");
  }
};
let room,
  ended = false,
  player,
  limits;
const devices = [null, null];
// Pages builds live in v/<commit>/; a long-open tab can meet a newer guest.
// Guests estimate the host's clock so sync messages can be aged precisely.
let offset = 0,
  best = Infinity;
function ping() {
  if (!host && peers.has("host")) send({ ping: Date.now(), to: "host" });
}
setInterval(ping, 30000);
const build = document.baseURI.match(/\/v\/(\w+)\//)?.[1] || "dev";
let warned = false;
const peers = new Map();
const send = (m) => room?.send(m);
const state = (to) => send({ av: devices.map(Boolean), to });
// One connection per participant: every upload is encoded once per viewer.
const mesh = {
  update(i, track) {
    for (const p of peers.values()) p.rtc.update(i, track);
  },
  setLimits(next) {
    limits = next;
    tune();
  },
  async metrics() {
    for (const p of peers.values()) return p.rtc.metrics();
  },
};
function tune() {
  if (!limits) return;
  const max = limits.maxBitrate;
  const maxBitrate = Math.round(Math.max(max / (peers.size || 1), max * 0.4));
  for (const p of peers.values()) p.rtc.setLimits({ ...limits, maxBitrate });
}
function draw(i, track) {
  const key = i ? "mic" : "cam",
    el = $(key),
    active = !!track;
  devices[i] = track;
  el.setAttribute("aria-pressed", String(active));
  el.title = (i ? "Mikrofonu " : "Kamerayı ") + (active ? "kapat" : "aç");
  el.setAttribute("aria-label", el.title);
  icon(el, active ? key : i ? "mute" : "off");
  if (!i) {
    $("self").srcObject = track ? new MediaStream([track]) : null;
    $("self").classList.toggle("show", active);
  } else $("myMic").hidden = active;
  mesh.update(i, track);
  state();
}
for (const [i, key] of ["cam", "mic"].entries())
  $(key).onclick = async () => {
    if (devices[i]) {
      devices[i].stop();
      draw(i, null);
      return;
    }
    $(key).disabled = true;
    try {
      const capture = await navigator.mediaDevices.getUserMedia(
        i
          ? { audio: { echoCancellation: true, noiseSuppression: true } }
          : {
              video: {
                width: { ideal: 480 },
                height: { ideal: 360 },
                frameRate: { ideal: 15, max: 20 },
              },
            },
      );
      const track = capture.getTracks()[0];
      if (ended) {
        track.stop();
        return;
      }
      track.onended = () => draw(i, null);
      draw(i, track);
      tour.done(key);
    } catch (err) {
      tour.blocked(key, err);
      toast(
        (i ? "Mikrofon" : "Kamera") +
          " açılamadı. Tarayıcı izinlerini kontrol et.",
      );
    } finally {
      $(key).disabled = false;
    }
  };
function refresh() {
  const n = peers.size;
  document.body.classList.toggle("online", n > 0);
  document.body.classList.toggle("full", n >= seats);
  $("waiting").hidden = n > 0;
  document.body.dataset.people = String(n + 1);
  status(
    n
      ? n + 1 + " kişi odada"
      : host
        ? "Davet bekleniyor"
        : "Ev sahibi bekleniyor…",
  );
}
function drop(id) {
  const p = peers.get(id);
  if (!p) return;
  peers.delete(id);
  if (p.profile && !ended) toast(p.profile.name + " ayrıldı");
  p.rtc.close();
  p.tile.remove();
  player?.left(id);
  if (!peers.size) player?.offline();
  tune();
  refresh();
}
function join(id, initiator, iceServers) {
  drop(id);
  const tile = $("peerTile").content.firstElementChild.cloneNode(true),
    video = tile.querySelector("video");
  icon(tile.querySelector(".mic"), "mute");
  tile.dataset.peer = id;
  $("people").append(tile);
  const p = { tile, video, share: null };
  const volume = tile.querySelector(".volume"),
    kick = tile.querySelector(".kick");
  volume.oninput = () => (video.volume = volume.value / 100);
  kick.hidden = !host;
  kick.onclick = () => {
    const name = p.profile?.name || "Katılımcı";
    if (confirm(name + " odadan çıkarılsın mı?")) room.remove(id);
  };
  p.rtc = media(
    initiator,
    (m) => send({ ...m, to: id }),
    (index, stream) => {
      if (index) {
        p.share = stream;
        player?.remote();
        return;
      }
      video.srcObject = stream;
      video.play().catch(() => {});
    },
    () => toast("Medya bağlantısı kurulamadı. Farklı bir ağ deneyin."),
    iceServers,
  );
  peers.set(id, p);
  devices.forEach((t, i) => p.rtc.update(i, t));
  tune();
  refresh();
  state(id);
  send({ build, to: id });
  if (id === "host") for (let i = 0; i < 5; i++) setTimeout(ping, 300 * i);
  // The room hears about a newcomer only after the profile is chosen.
  if (you.ready) send({ profile: you.me, to: id });
  player?.online();
}
function clear() {
  for (const id of [...peers.keys()]) drop(id);
}
function leave() {
  ended = true;
  clear();
  room?.close();
  devices.forEach((t) => t?.stop());
  player?.close();
  status("Ayrıldın");
}
window.addEventListener("pagehide", leave);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
$("exit").onclick = () => {
  leave();
  $("end").showModal();
};
$("end").oncancel = (e) => e.preventDefault();
$("restart").onclick = () =>
  location.replace(location.pathname + "?new=" + Date.now());
if (!valid(secret)) {
  status("Geçersiz bağlantı");
  throw Error("Invalid invitation");
}
const you = profiles(host, (me) => {
  self();
  send({ profile: me });
});
function self() {
  paint($("ownAvatar"), you.me);
  $("ownName").textContent = you.me.name + " · sen";
}
self();
const tour = guide(host);
const emote = reactions(send);
const talk = chat(send, toast);
// Everyone in the room derives the same unguessable stream path.
const studio =
  live && "/media/live/" + (await sign(secret, "obs")).slice(0, 32);
player = createPlayer({
  send,
  host,
  toast,
  link: () => mesh,
  streamOf: (id) => peers.get(id)?.share,
  clock: () => Date.now() + offset,
  studio,
});
broadcast({ player, toast, link: () => mesh, studio });
const hint = setTimeout(() => {
  if (!peers.size && !ended && !host)
    toast("Bağlantı gecikirse iki tarafta da mikrofon iznini kontrol edin.");
}, 14000);
room = await connect(secret, host, {
  ready() {
    if (!peers.size) status(host ? "Davet bekleniyor" : "Odaya katılıyor…");
  },
  join(id, initiator, iceServers) {
    clearTimeout(hint);
    if (host) tour.done("invite");
    join(id, initiator, iceServers);
  },
  leave: drop,
  message(m, from) {
    const p = peers.get(from);
    if (!p) return;
    if (m.sdp || m.ice)
      p.rtc.handle(m).catch(() => toast("Medya bağlantısı kesildi"));
    if (Array.isArray(m.av)) {
      if (m.av[1] && p.video.paused)
        p.video.play().catch(() => toast("Sesi açmak için ekrana dokun"));
      p.video.classList.toggle("show", !!m.av[0]);
      p.tile.querySelector(".mic").hidden = !!m.av[1];
    }
    if (host && Number.isFinite(m.ping))
      send({ pong: m.ping, at: Date.now(), to: from });
    if (!host && from === "host" && Number.isFinite(m.pong)) {
      const now = Date.now(),
        rtt = now - m.pong;
      // Keep the sample with the shortest round trip; let it age slowly.
      if (rtt >= 0 && rtt <= best + 20) {
        best = Math.min(best, rtt);
        offset = m.at - (m.pong + now) / 2;
      }
    }
    if (typeof m.build === "string" && m.build !== build && !warned) {
      warned = true;
      toast(
        "Odadakiler farklı sürüm kullanıyor. Sorun olursa herkes sayfayı yenilesin.",
      );
    }
    if (m.profile) {
      const first = !p.profile;
      p.profile = profile(m.profile);
      paint(p.tile.querySelector(".avatar"), p.profile);
      p.tile.querySelector(".name").textContent = p.profile.name;
      p.tile.querySelector(".volume").ariaLabel =
        p.profile.name + " ses seviyesi";
      if (first) toast(p.profile.name + " katıldı");
    }
    const name = p.profile?.name || "Katılımcı";
    emote.receive(m, name, from);
    talk.receive(m, name, from);
    player?.receive(m, from, name);
  },
  offline: clear,
  busy() {
    status("Oda dolu");
  },
  removed() {
    leave();
    status("Ev sahibi seni odadan çıkardı");
    $("end").querySelector("h2").textContent = "Ev sahibi seni odadan çıkardı";
    $("end").showModal();
  },
  error(type) {
    status(
      type === "unavailable-id"
        ? "Yeni oda açmak için yenile"
        : "Bağlantı kurulamadı",
    );
  },
});
document.addEventListener("click", () => {
  for (const { video } of peers.values())
    if (video.srcObject && video.paused) video.play().catch(() => {});
});
