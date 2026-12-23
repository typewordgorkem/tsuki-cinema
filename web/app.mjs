import "./layout.mjs";
import { voiceControl, duck } from "./mixer.mjs";
import { capture, gear, meter } from "./devices.mjs";
import { guide } from "./guide.mjs";
import { broadcast } from "./broadcast.mjs";
import { createPlayer } from "./player.mjs";
import { connect, media, seats } from "./room.mjs";
import { token, valid, profile, speech, sign } from "./core.mjs";
import { commands, simple } from "./commands.mjs";
import { profiles, paint } from "./profile.mjs";
import { reactions } from "./emote.mjs";
import { chat } from "./chat.mjs";
import { board } from "./board.mjs";
import { floating } from "./pip.mjs";
import { local, live, revision as build } from "./mode.mjs";
import { t, onLang, label, apply } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
import { icon } from "./icons.mjs";
document.documentElement.dataset.tsuki = "room";
$("mix").hidden = false;
// Embedded players report the page's address to their own servers, so the
// invitation leaves the address bar and stays with this history entry.
// Links pasted from a sentence can carry its closing punctuation along.
const invitation =
  location.hash.slice(1).replace(/(?:%..|[^\w])+$/, "") ||
  history.state?.room ||
  "";
if (location.hash)
  history.replaceState(
    { room: invitation },
    "",
    location.pathname + location.search,
  );
// An invitation pasted into this tab opens that room.
window.addEventListener("hashchange", () => location.reload());
// The host's room keeps its address, so friends can use one link for good.
// A second tab cannot open the same room and gets one for the moment.
const keep = "tsuki-room";
let lasting = false;
async function own() {
  const free =
    !navigator.locks ||
    (await new Promise((resolve) =>
      navigator.locks
        .request(keep, { signal: AbortSignal.timeout(1500) }, () => {
          resolve(true);
          return new Promise(() => {});
        })
        .catch(() => resolve(false)),
    ));
  if (!free) return token();
  try {
    if (!valid(localStorage.getItem(keep))) localStorage.setItem(keep, token());
    lasting = true;
    return localStorage.getItem(keep);
  } catch {
    return token();
  }
}
// Proves to the server that this browser opened the room.
function ownerKey() {
  try {
    if (!valid(localStorage.getItem("tsuki-owner")))
      localStorage.setItem("tsuki-owner", token());
    return localStorage.getItem("tsuki-owner");
  } catch {
    return token();
  }
}
const host = !invitation,
  secret = host ? await own() : invitation;
let said = ["status.connecting"];
const status = (key, vars) => {
  said = [key, vars];
  $("status").textContent = t(key, vars);
};
status(...said);
// The room's password, never kept as typed: only what proves knowing it. The
// host's stays with the lasting room, any other with this tab.
const lockStore = lasting ? localStorage : sessionStorage;
let pass = null;
try {
  const [room, key] = JSON.parse(lockStore.getItem("tsuki-pass")) || [];
  if (room === secret && /^[0-9a-f]{64}$/.test(key)) pass = key;
} catch {}
async function lock(text) {
  pass = text
    ? await sign(secret, "password:" + text.normalize("NFC").trim())
    : null;
  try {
    if (pass) lockStore.setItem("tsuki-pass", JSON.stringify([secret, pass]));
    else lockStore.removeItem("tsuki-pass");
  } catch {}
}
function lockState() {
  label($("lockState"), pass ? "lock.on" : "lock.none");
  label($("lockSet"), pass ? "lock.change" : "lock.set");
  $("lockOff").hidden = !pass;
}
lockState();
$("lockForm").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("lockText").value;
  if (!text.trim()) return $("lockText").focus();
  await lock(text);
  $("lockText").value = "";
  lockState();
};
$("lockOff").onclick = async () => {
  await lock("");
  lockState();
};
let tried = false;
$("locked").oncancel = (e) => e.preventDefault();
$("unlockForm").onsubmit = async (e) => {
  e.preventDefault();
  await lock($("unlockText").value);
  $("unlockText").value = "";
  $("locked").close();
  tried = true;
  status("status.joining");
  room.unlock();
};
let hide;
function toast(s) {
  const box = $("notice");
  box.textContent = s;
  box.hidden = !s;
  // An open dialog covers the page, so the message goes on top of it.
  box.removeAttribute("popover");
  if (s && document.querySelector("dialog[open]") && box.showPopover) {
    box.popover = "manual";
    box.showPopover();
  }
  clearTimeout(hide);
  hide = setTimeout(() => ($("notice").hidden = true), 4500);
}
const mode = () =>
  ($("mode").textContent = t(local ? "mode.local" : "mode.direct"));
mode();
$("address").value = location.href.split("#")[0] + "#" + secret;
$("invite").hidden = !host;
$("invite").onclick = $("friends").onclick = () => $("share").showModal();
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("address").value);
    $("share").close();
    toast(t("toast.copied"));
  } catch {
    $("address").select();
    if (!document.execCommand("copy")) return;
    $("share").close();
    toast(t("toast.copied"));
  }
};
label($("shareNote"), lasting ? "share.note" : "share.temporary");
$("send").hidden = !navigator.share;
$("send").onclick = () =>
  navigator
    .share({ title: "Tsuki", text: t("share.text"), url: $("address").value })
    .then(() => $("share").close())
    .catch(() => {});
$("renew").hidden = !lasting;
$("renew").onclick = () =>
  confirmed(
    t("share.renewAsk") + (pass ? " " + t("share.renewLock") : ""),
    "share.renewYes",
    () => {
      localStorage.setItem(keep, token());
      depart({ closed: true, renewed: true });
      restart();
    },
  );
document
  .querySelectorAll(".close")
  .forEach((el) => (el.onclick = () => el.closest("dialog").close()));
let room,
  ended = false,
  player,
  limits;
const devices = [null, null];
// Guests estimate the host's clock so sync messages can be aged precisely.
let offset = 0,
  best = Infinity;
function ping() {
  if (!host && peers.has("host")) send({ ping: Date.now(), to: "host" });
}
setInterval(ping, 3000);
function showNetwork() {
  if (!$("helpBox").open) return;
  $("network").hidden = !peers.size;
  $("paths").replaceChildren();
  for (const peer of peers.values()) {
    const stats = peer.rtc.network();
    const parts = [title(peer)];
    if (Number.isFinite(stats?.rtt)) {
      parts.push(
        t(stats.relay ? "net.relay" : "net.direct"),
        t("net.rtt", { n: stats.rtt }),
      );
    }
    const line = document.createElement("p");
    line.textContent = parts.join(" · ");
    $("paths").append(line);
  }
}
setInterval(showNetwork, 1000);
for (const id of ["info", "helpGuide"])
  $(id).addEventListener("click", () => queueMicrotask(showNetwork));
// Two people can pick the same name; number the later one.
function title(peer) {
  const name = peer.profile?.name || t("peer.name");
  let n = 1;
  for (const other of peers.values()) {
    if (other === peer) break;
    if (other.profile?.name === peer.profile?.name) n++;
  }
  return n > 1 ? name + " " + n : name;
}
let warned = false;
const peers = new Map();
// Turned on but kept quiet by the browser until the page is touched.
const silent = (p) =>
  p.audio.paused && p.tile.querySelector(".mic").hidden === true;
const listen = (p) =>
  p.audio.play().catch((e) => {
    if (e.name === "NotAllowedError" && silent(p)) $("hear").hidden = false;
  });
const send = (m) => room?.send(m);
const state = (to) => send({ av: devices.map(Boolean), to });
// One connection per participant: every upload is encoded once per viewer.
const mesh = {
  update(i, track) {
    if (i === 2 && !track)
      this.setLimits({ maxBitrate: 16000000, maxFramerate: 60 });
    for (const p of peers.values()) p.rtc.update(i, track);
  },
  setLimits(next) {
    limits = next;
    tune();
  },
  async metrics() {
    // Whoever gets the least decides what the sharer is told.
    const all = await Promise.all(
      [...peers.values()].map((p) => p.rtc.metrics().catch(() => {})),
    );
    return all
      .filter(Boolean)
      .sort((a, b) => (a.frameHeight ?? 1e4) - (b.frameHeight ?? 1e4))[0];
  },
};
function tune() {
  if (!limits) return;
  const max = limits.maxBitrate;
  const maxBitrate = Math.round(max / (peers.size || 1));
  for (const p of peers.values()) p.rtc.setLimits({ ...limits, maxBitrate });
}
// Button names follow the language and whether the device is on.
function names() {
  for (const [i, key] of ["cam", "mic"].entries()) {
    const text = t(key + (devices[i] ? ".off" : ".on"));
    $(key).title = text;
    // The name stays, "pressed" says whether it is on.
    $(key).setAttribute("aria-label", t("cap." + key));
  }
}
names();
floating(toast);
let ear;
const aloud = speech(0.02);
// Marks who is talking and turns the film down for the others' voices.
setInterval(() => {
  $("own").classList.toggle("speaking", aloud(ear?.level() ?? 0));
  let talk = false;
  for (const p of peers.values()) {
    const on =
      p.speech(p.rtc.level()) && p.tile.querySelector(".mic").hidden === true;
    p.tile.classList.toggle("speaking", on);
    if (on && Number(p.tile.querySelector(".volume").value)) talk = true;
  }
  duck(talk);
}, 100);
function draw(i, track) {
  const key = i ? "mic" : "cam",
    el = $(key),
    active = !!track;
  devices[i] = track;
  el.setAttribute("aria-pressed", String(active));
  names();
  icon(el, active ? key : i ? "mute" : "off");
  if (!i) {
    $("self").srcObject = track ? new MediaStream([track]) : null;
    $("self").classList.toggle("show", active);
  } else {
    $("myMic").hidden = active;
    ear?.close();
    ear = track && meter(track);
  }
  mesh.update(i, track);
  state();
  remember();
}
// A reloaded guest gets back what was on in this tab, in this room only.
function remember() {
  try {
    sessionStorage.setItem(
      "tsuki-av",
      JSON.stringify([secret, ...devices.map(Boolean)]),
    );
  } catch {}
}
async function restore() {
  let before = [];
  try {
    before = JSON.parse(sessionStorage.getItem("tsuki-av")) || [];
  } catch {}
  const [room, ...on] = before;
  if (room !== secret) return remember();
  label($("chatEmpty"), "chat.reloaded");
  for (const [i, key] of ["cam", "mic"].entries())
    if (on[i]) await $(key).onclick();
  const back = ["cam", "mic"].filter((_, i) => on[i] && devices[i]);
  if (back.length)
    toast(t("toast.back" + (back.length > 1 ? "" : "." + back[0])));
}
// When a headset goes away, the computer's own microphone takes over. Another
// camera could show something unexpected, so that one stays off.
async function lost(i) {
  draw(i, null);
  const next = i ? await capture(1, true).catch(() => null) : null;
  if (next && !ended && !devices[1]) {
    next.onended = () => lost(1);
    draw(1, next);
    toast(t("mic.swapped", { name: next.label }));
  } else {
    next?.stop();
    toast(t(i ? "mic.lost" : "cam.lost"));
  }
  retest(i);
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
      const track = await capture(i);
      if (ended) {
        track.stop();
        return;
      }
      // Fires only when the device goes away, not for our own stop().
      track.onended = () => lost(i);
      draw(i, track);
      tour.done(key);
    } catch (err) {
      tour.blocked(key, err);
      // The panel with the instructions is outside the full-screen view.
      if (document.body.classList.contains("expanded")) $("wide").click();
    } finally {
      $(key).disabled = false;
    }
  };
const retest = gear({
  note: (key) => toast(t(key)),
  live: (i) => devices[i],
  async swap(i) {
    const key = ["cam", "mic"][i];
    if (devices[i]) await $(key).onclick();
    await $(key).onclick();
  },
});
let met = false;
function refresh() {
  const n = peers.size;
  met ||= n > 0;
  document.body.classList.toggle("online", n > 0);
  if (n) document.body.classList.remove("refused");
  document.body.classList.toggle("full", n >= seats);
  $("waiting").hidden = n > 0;
  document.body.dataset.people = String(n + 1);
  if (n) status("status.people", { n: n + 1 });
  else status(host ? "status.invite" : "status.host");
  // The welcome screen names the one thing to do next.
  $("friends").hidden = !host || n > 0;
  $("friends").classList.toggle("accent", !n);
  $("choose").classList.toggle("accent", !host || n > 0);
  // Without the host there is nobody to open a film for.
  $("choose").hidden = !host && !n;
  label(
    $("lead"),
    n ? "lead.pick" : host ? "lead.invite" : met ? "lead.back" : "lead.wait",
  );
}
function drop(id, bye = true) {
  const p = peers.get(id);
  if (!p) return;
  peers.delete(id);
  if (p.profile && !ended)
    toast(t(bye ? "peer.left" : "peer.lost", { name: p.profile.name }));
  p.voice.close();
  p.rtc.close();
  p.tile.remove();
  player?.left(id);
  talk?.left(id);
  if (!bye && p.profile && !ended) talk?.lost(p.profile.name);
  // "Can 2" is only Can again once the other one is gone.
  for (const o of peers.values())
    if (o.profile) o.tile.querySelector(".name").textContent = title(o);
  if (!peers.size) player?.offline();
  if (![...peers.values()].some(silent)) $("hear").hidden = true;
  tune();
  refresh();
}
function join(id, initiator, iceServers) {
  drop(id);
  const tile = $("peerTile").content.firstElementChild.cloneNode(true),
    video = tile.querySelector("video"),
    audio = tile.querySelector("audio");
  apply(tile);
  icon(tile.querySelector(".mic"), "mute");
  tile.dataset.peer = id;
  $("people").append(tile);
  const p = { tile, video, audio, share: null, speech: speech(0.03) };
  const kick = tile.querySelector(".kick");
  p.voice = voiceControl(p);
  kick.hidden = !host;
  kick.onclick = () => {
    // The browser's own confirm() would leave full screen.
    confirmed(t("peer.kickAsk", { name: title(p) }), "peer.kick", () =>
      room.remove(id),
    );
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
      // A video element waits for a first picture before it plays anything, so
      // the voice has an element of its own and needs no camera.
      for (const [el, tracks] of [
        [video, stream.getVideoTracks()],
        [audio, stream.getAudioTracks()],
      ]) {
        if (!tracks.length || el.srcObject) continue;
        el.srcObject = new MediaStream(tracks);
        if (el === audio) listen(p);
        else el.play().catch(() => {});
      }
      p.voice.attach();
    },
    () => toast(t("toast.media")),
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
  if (you.ready) send({ profile: you.sent, to: id });
  talk.greet(id);
  notes.greet(id);
  player?.online();
}
function clear() {
  for (const id of [...peers.keys()]) drop(id);
}
function leave(last) {
  ended = true;
  clear();
  room?.close(last);
  devices.forEach((t) => t?.stop());
  player?.close(!!last);
  status("status.left");
}
// The host may only be reloading, so the guests are not told it is over.
window.addEventListener("pagehide", () => leave());
// Until the host's tab is back nobody can watch.
window.addEventListener("beforeunload", (e) => {
  if (host && peers.size && !ended) e.preventDefault();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
$("kickNo").onclick = () => $("kickAsk").close();
for (const [i, box] of document.querySelectorAll("dialog").entries()) {
  const heading = box.querySelector("h2");
  if (!heading) continue;
  heading.id ||= "heading" + i;
  box.setAttribute("aria-labelledby", heading.id);
}
function confirmed(question, action, yes) {
  $("kickName").textContent = question;
  $("kickYes").textContent = t(action);
  $("kickYes").onclick = () => {
    $("kickAsk").close();
    yes();
  };
  $("kickAsk").showModal();
}
function depart(last = { closed: true }) {
  try {
    sessionStorage.removeItem("tsuki-av");
  } catch {}
  leave(last);
}
const restart = () =>
  location.replace(location.pathname + "?new=" + Date.now());
function over(key) {
  status(key);
  // The host may open the same room again, and this link still leads there.
  $("rejoin").hidden =
    host || !["status.closed", "status.moved", "end.left"].includes(key);
  $("restart").classList.toggle("accent", $("rejoin").hidden);
  label($("end").querySelector("h2"), key);
  if (!$("end").open) $("end").showModal();
}
$("exit").onclick = () => {
  const go = () => {
    depart();
    over("end.left");
  };
  // A guest can come back; when the host leaves, the room is gone.
  if (host && peers.size) confirmed(t("exit.host"), "cap.exit", go);
  else go();
};
// The welcome screen is the home page. The host goes back to it with everyone
// still in the room; a guest has to leave the host's room for their own.
$("home").onclick = (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  if (!host)
    return confirmed(t("home.leave"), "home.leaveYes", () => {
      depart();
      restart();
    });
  if ($("welcome").hidden)
    confirmed(t("home.close"), "home.closeYes", () => player.home());
};
// A browser gives in to a second Escape; nothing is left behind this one.
$("end").onclose = () => $("end").showModal();
$("locked").onkeydown = (e) => {
  if (e.key === "Escape") e.preventDefault();
};
$("restart").onclick = restart;
$("rejoin").onclick = () => location.reload();
if (lasting) label($("restart"), "end.again");
if (!valid(secret)) {
  over("status.invalid");
  throw Error("Invalid invitation");
}
// Removed people do not come back by reloading this tab.
let out;
try {
  out = sessionStorage.getItem("tsuki-out");
} catch {}
if (out === secret) {
  over("status.removed");
  throw Error("Removed from this room");
}
// One seat per browser: the tab opened last takes over.
if (!host) {
  const tabs = new BroadcastChannel("tsuki-guest");
  tabs.postMessage(secret);
  tabs.onmessage = (e) => {
    if (e.data !== secret || ended) return;
    leave();
    over("status.moved");
  };
}
const you = profiles(host, () => {
  self();
  send({ profile: you.sent });
});
// The microphone and camera start only once "Join" is pressed.
if (!you.ready) {
  const wish = { mic: false, cam: false };
  const show = () => {
    for (const [id, key] of [
      ["joinMic", "mic"],
      ["joinCam", "cam"],
    ]) {
      const on = wish[key];
      $(id).setAttribute("aria-pressed", String(on));
      label($(id), "join." + key + (on ? ".on" : ".off"));
      icon($(id), on ? key : key === "mic" ? "mute" : "off");
      $(id).onclick = () => {
        wish[key] = !on;
        show();
      };
    }
  };
  show();
  $("joinWith").hidden = false;
  const start = () => {
    for (const key of ["mic", "cam"]) if (wish[key]) $(key).click();
  };
  $("profileForm").addEventListener("submit", start, { once: true });
  $("profile").addEventListener(
    "close",
    () => {
      $("joinWith").hidden = true;
      // Closing without "Join" drops the choices for good.
      $("profileForm").removeEventListener("submit", start);
    },
    { once: true },
  );
}
function self() {
  paint($("ownAvatar"), you.me);
  $("ownName").textContent = t("own", { name: you.me.name });
}
self();
const tour = guide();
refresh();
restore();
onLang(() => {
  mode();
  names();
  self();
  status(...said);
  for (const p of peers.values())
    if (p.raw) {
      p.profile = profile(p.raw, t(p.role));
      p.tile.querySelector(".name").textContent = title(p);
    }
});
const emote = reactions(send);
const talk = chat(
  send,
  toast,
  () => you.me,
  (text) => run(text),
);
const notes = board({
  send,
  host,
  toast,
  self: () => (host ? "host" : room?.self),
});
// The host keeps one unguessable stream path, so OBS is set up only once;
// guests learn it when the host starts the stream.
let obs = host && localStorage.getItem("tsuki-obs");
if (host && !/^[0-9a-f]{32}$/.test(obs))
  localStorage.setItem("tsuki-obs", (obs = token().slice(0, 32)));
const studio = live && (host ? "/media/live/" + obs : true);
player = createPlayer({
  self: () => (host ? "host" : room?.self),
  me: () => you.me.name,
  send,
  host,
  toast,
  link: () => mesh,
  streamOf: (id) => peers.get(id)?.share,
  clock: () => Date.now() + offset,
  crowd: () => ["host", ...peers.keys()],
  studio,
  changed: () => notes.fresh(),
  room: lasting && secret,
});
const run = commands({
  host,
  player,
  clear: () => talk.clear(),
  kick(name) {
    const found = [...peers].find(
      ([, p]) => simple(title(p)) === simple(name.replace(/^@/, "")),
    );
    if (!found) return false;
    found[1].tile.querySelector(".kick").onclick();
    return true;
  },
});
player.resume();
// This tab is not the room the friends were invited to.
if (host && !lasting) toast(t("share.temporary"));
broadcast({ player, toast, link: () => mesh, studio: host && studio });
const hint = setTimeout(() => {
  if (!peers.size && !ended && !host) toast(t("toast.slow"));
}, 14000);
room = await connect(
  secret,
  host,
  {
    ready() {
      // A short signaling outage leaves its error behind while people talk on.
      if (peers.size) refresh();
      else status(host ? "status.invite" : "status.joining");
    },
    pass: () => pass,
    locked({ wrong, wait }) {
      clearTimeout(hint);
      status("status.locked");
      // A reload tries the last password by itself; it may just be outdated.
      const note = !tried ? "note" : wait ? "wait" : wrong ? "wrong" : "note";
      label($("lockedNote"), "lock." + note);
      if (!$("locked").open) $("locked").showModal();
      $("unlockText").focus();
    },
    join(id, initiator, iceServers) {
      clearTimeout(hint);
      $("locked").close();
      join(id, initiator, iceServers);
    },
    leave: drop,
    message(m, from) {
      const p = peers.get(from);
      if (!p) return;
      if (
        m.sdp ||
        m.ice ||
        m.restart ||
        Number.isFinite(m.probe) ||
        Number.isFinite(m.response)
      )
        p.rtc.handle(m).catch(() => toast(t("toast.mediaLost")));
      if (Array.isArray(m.av)) {
        p.video.classList.toggle("show", !!m.av[0]);
        // Safari may have stopped the picture while it was hidden.
        if (m.av[0] && p.video.paused) p.video.play().catch(() => {});
        p.tile.querySelector(".mic").hidden = !!m.av[1];
        if (m.av[1] && p.audio.paused) listen(p);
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
        toast(t("toast.build"));
      }
      if (m.profile) {
        const first = !p.profile;
        p.raw = m.profile;
        p.role = from === "host" ? "guide.host" : "guide.guest";
        p.profile = profile(p.raw, t(p.role));
        paint(p.tile.querySelector(".avatar"), p.profile);
        const el = p.tile.querySelector(".name");
        el.removeAttribute("data-i18n");
        el.textContent = title(p);
        p.voice.named(
          [...peers.values()].every(
            (o) => o === p || o.profile?.name !== p.profile.name,
          ),
        );
        // The host was here first, so for a guest they never "join".
        if (first && from !== "host")
          toast(t("peer.joined", { name: title(p) }));
      }
      const name = title(p);
      emote.receive(m, name, from);
      talk.receive(m, name, from, p.profile?.avatar);
      notes.receive(m, name, from);
      player?.receive(m, from, name);
    },
    offline() {
      const lost = peers.size && !host && !ended;
      clear();
      if (lost) toast(t("toast.lost"));
    },
    busy() {
      clearTimeout(hint);
      status("status.full");
      label($("lead"), "toast.full");
      // Asked again every few seconds; once is enough to say.
      if (!document.body.classList.contains("refused")) toast(t("toast.full"));
      document.body.classList.add("refused");
    },
    removed() {
      depart();
      lock("");
      try {
        sessionStorage.setItem("tsuki-out", secret);
      } catch {}
      over("status.removed");
    },
    closed(renewed) {
      depart();
      over(renewed ? "status.renewed" : "status.closed");
    },
    error(type) {
      // Once connected, a lost network keeps being retried.
      status(
        type === "unavailable-id"
          ? "status.renew"
          : room?.self
            ? "status.again"
            : "status.failed",
      );
    },
  },
  { owner: ownerKey() },
);
document.addEventListener("click", () => {
  $("hear").hidden = true;
  for (const { video, audio } of peers.values())
    for (const el of [video, audio])
      if (el.srcObject && el.paused) el.play().catch(() => {});
});
