import { guide } from "./guide.mjs";
import { broadcast } from "./broadcast.mjs";
import { createPlayer } from "./player.mjs";
import { connect, media } from "./room.mjs";
import { token, valid } from "./core.mjs";
import { local } from "./mode.mjs";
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
let rtc,
  room,
  ended = false,
  player;
const devices = [null, null];
const send = (m) => room?.send(m);
const state = () => send({ av: devices.map(Boolean) });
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
  rtc?.update(i, track);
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
function clear() {
  rtc?.close();
  rtc = null;
  document.body.classList.remove("online");
  $("remote").srcObject = null;
  $("remote").classList.remove("show");
  $("remoteMic").hidden = false;
  $("partner").textContent = "Bekleniyor";
  player?.offline();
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
const tour = guide(host);
player = createPlayer({ send, host, toast, link: () => rtc });
broadcast({ player, toast, link: () => rtc });
const hint = setTimeout(() => {
  if (!rtc && !ended && !host)
    toast("Bağlantı gecikirse iki tarafta da mikrofon iznini kontrol edin.");
}, 14000);
room = await connect(secret, host, {
  ready() {
    if (!rtc) status(host ? "Davet bekleniyor" : "Odaya katılıyor…");
  },
  online(iceServers) {
    clearTimeout(hint);
    if (host) tour.done("invite");
    document.body.classList.add("online");
    status("İkiniz de buradasınız");
    $("partner").textContent = "Partnerin";
    rtc = media(
      host,
      send,
      (index, stream) => {
        if (index) {
          player?.remote(stream);
          return;
        }
        $("remote").srcObject = stream;
        $("remote")
          .play()
          .catch(() => {});
      },
      () => toast("Medya bağlantısı kurulamadı. Farklı bir ağ deneyin."),
      iceServers,
    );
    devices.forEach((t, i) => rtc.update(i, t));
    state();
    player?.online();
  },
  message(m) {
    if (m.sdp || m.ice)
      rtc?.handle(m).catch(() => toast("Medya bağlantısı kesildi"));
    if (Array.isArray(m.av)) {
      if (m.av[1] && $("remote").paused)
        $("remote")
          .play()
          .catch(() => toast("Sesi açmak için ekrana dokun"));
      $("remote").classList.toggle("show", !!m.av[0]);
      $("remoteMic").hidden = !!m.av[1];
    }
    player?.receive(m);
  },
  offline() {
    clear();
    status(host ? "Davet bekleniyor" : "Ev sahibi bekleniyor…");
  },
  busy() {
    status("Oda dolu");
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
  if ($("remote").srcObject && $("remote").paused)
    $("remote")
      .play()
      .catch(() => {});
});
