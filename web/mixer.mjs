// These controls only change local playback. No setting is sent to the room.
import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const panel = $("mixer"),
  trigger = $("mix"),
  film = $("film"),
  slider = $("shareVolume");
const voices = new Set();
// Levels last for this tab: people reconnect and pages get reloaded.
const store = "tsuki-levels";
let levels = {};
try {
  levels = JSON.parse(sessionStorage.getItem(store)) || {};
} catch {}
function keep(name, value) {
  levels[name] = value;
  try {
    sessionStorage.setItem(store, JSON.stringify(levels));
  } catch {}
}
let mode, context, player;
let level = levels.film || { value: 100, muted: false };
const adjustable = (() => {
  const probe = document.createElement("audio");
  try {
    probe.volume = 0.5;
    return probe.volume === 0.5;
  } catch {
    return false;
  }
})();
function close() {
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
}
trigger.onclick = (e) => {
  if (!panel.hidden) return close();
  panel.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
  observe();
  refresh();
  if (!e.detail) $("mixClose").focus();
};
$("mixClose").onclick = () => {
  close();
  trigger.focus();
};
document.addEventListener("pointerdown", (e) => {
  if (!panel.contains(e.target) && !trigger.contains(e.target)) close();
});
document.addEventListener("keydown", (e) => {
  if (!panel.hidden && e.key === "Escape") {
    e.preventDefault();
    $("mixClose").click();
  }
});

// A context made before the first click stays silent until one arrives.
document.addEventListener("click", () => context?.resume().catch(() => {}));

// Some mobile browsers ignore HTMLMediaElement.volume, and none goes past
// 100%. Route a received audio track through gain only in those cases.
function output(video) {
  let node, gain, source;
  function clear() {
    node?.disconnect();
    gain?.disconnect();
    node = gain = source = null;
  }
  function set(percent) {
    const value = percent / 100;
    if (adjustable) video.volume = Math.min(1, value);
    const track = video.srcObject?.getAudioTracks()[0];
    // Without a track yet, attach() asks again once it arrives.
    if (!track || value === 1 || (value < 1 && (adjustable || !value))) {
      clear();
      video.muted = !adjustable && value === 0;
      return true;
    }
    try {
      if (source !== track) {
        clear();
        context ??= new AudioContext();
        gain = context.createGain();
        node = context.createMediaStreamSource(new MediaStream([track]));
        node.connect(gain).connect(context.destination);
        source = track;
      }
      gain.gain.value = value;
      const connected = node;
      context
        .resume()
        .then(() => {
          if (node === connected) video.muted = true;
        })
        .catch(() => {
          if (node === connected) {
            clear();
            video.muted = false;
            $("deviceHint").hidden = false;
          }
        });
      return true;
    } catch {
      clear();
      video.muted = false;
      return false;
    }
  }
  return {
    set,
    clear,
    get routed() {
      return !!node;
    },
  };
}
const movie = output(film);
// Only a received share can be amplified, and phones that ignore volume can
// still mute the rest.
const limit = () => (mode === "stream" ? 200 : 100);
const fixed = () => !adjustable && mode !== "stream";
const shown = () => (fixed() ? 100 : Math.min(level.value, limit()));
const muted = () => level.muted || shown() === 0;
function refresh() {
  const usable = ["movie", "stream", "embed"].includes(mode);
  $("mixEmpty").hidden = !!mode || voices.size > 0;
  $("mixProvider").hidden = mode !== "provider";
  $("mixMovie").hidden = slider.hidden = !usable;
  slider.disabled = fixed();
  slider.max = limit();
  slider.value = shown();
  $("mixMute").textContent = t(muted() ? "mix.unmute" : "mix.mute");
  $("filmLevel").textContent = slider.value + "%";
}
let changed = 0;
function push() {
  changed = Date.now();
  if (mode === "embed") {
    if (!fixed()) player?.setVolume(shown());
    if (level.muted) player?.mute();
    else player?.unMute();
  } else if (level.muted) {
    movie.clear();
    film.muted = true;
  } else if (!movie.set(shown())) {
    $("deviceHint").hidden = false;
    level.value = 100;
  }
  keep("film", level);
  refresh();
}
// The film's own controls can change the sound too.
function observe() {
  if (mode === "embed") {
    // The embedded player answers a moment after each command.
    if (!player || Date.now() - changed < 800) return;
    note(Math.round(player.getVolume()), player.isMuted());
  } else if (["movie", "stream"].includes(mode) && !movie.routed)
    note(adjustable ? Math.round(film.volume * 100) : shown(), film.muted);
}
function note(value, silent) {
  if (!Number.isFinite(value)) return;
  if (value === Math.min(100, shown()) && silent === level.muted) return;
  if (value !== Math.min(100, shown())) level.value = value;
  level.muted = silent && value > 0;
  keep("film", level);
  refresh();
}
export function movieSource(next, embedded) {
  movie.clear();
  mode = next;
  player = embedded;
  $("deviceHint").hidden = !["movie", "embed"].includes(next) || !fixed();
  if (next === "movie" || next === "stream") {
    if (adjustable) film.volume = Math.min(1, shown() / 100);
    film.muted = level.muted;
  }
  // A player nobody touched here keeps the volume its own site remembers.
  else if (player && levels.film) push();
  refresh();
}
export function attachAudio() {
  if (mode === "stream" && levels.film && !level.muted) push();
}
film.addEventListener("volumechange", observe);
slider.oninput = () => {
  level = { value: Number(slider.value), muted: false };
  push();
};
export function toggleMovie() {
  if (slider.hidden) return;
  observe();
  if (muted()) level = { value: level.value || 100, muted: false };
  else level.muted = true;
  push();
}
$("mixMute").onclick = toggleMovie;
export function voiceControl(peer) {
  const control = output(peer.video),
    tile = peer.tile.querySelector(".volume");
  const line = document.createElement("label"),
    name = document.createElement("span"),
    level = document.createElement("output"),
    range = document.createElement("input");
  range.className = "voice";
  range.type = "range";
  // Every room calls its host "host", so only the name tells hosts apart.
  const id = "id:" + peer.tile.dataset.peer;
  let known = id === "id:host" ? undefined : levels[id];
  range.value = tile.value;
  line.append(name, level, range);
  $("voices").append(line);
  const update = () => {
    name.textContent = peer.profile?.name || t("peer.name");
    const title = t("peer.volumeOf", { name: name.textContent });
    for (const input of [range, tile]) input.setAttribute("aria-label", title);
    level.textContent = range.value + "%";
  };
  tile.removeAttribute("data-i18n-attr");
  function set(value) {
    if (!control.set(value)) {
      $("deviceHint").hidden = false;
      value = 100;
    }
    tile.value = range.value = value;
    update();
  }
  tile.oninput = range.oninput = (e) => {
    known = Number(e.target.value);
    set(known);
    keep(id, known);
    if (peer.profile) keep("name:" + peer.profile.name, known);
  };
  if (known !== undefined) set(known);
  voices.add(update);
  update();
  refresh();
  return {
    // Someone who reloaded has a new id but the same name.
    named(alone) {
      if (known === undefined && alone) {
        known = levels["name:" + peer.profile.name];
        if (known !== undefined) set(known);
      }
      update();
    },
    attach() {
      if (known !== undefined) set(known);
    },
    close() {
      control.clear();
      voices.delete(update);
      line.remove();
      refresh();
    },
  };
}
onLang(() => {
  for (const update of voices) update();
  refresh();
});
refresh();
