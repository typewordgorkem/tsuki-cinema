// These controls only change local playback. No setting is sent to the room.
import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const panel = $("mixer"),
  trigger = $("mix"),
  film = $("film"),
  slider = $("shareVolume");
const voices = new Set();
const saved = new Map();
let mode, context;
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
trigger.onclick = () => {
  if (!panel.hidden) return close();
  panel.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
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

// Some mobile browsers ignore HTMLMediaElement.volume. Route a received
// audio track through gain only when the listener explicitly moves a slider.
function output(video) {
  let node, gain, source;
  function clear() {
    node?.disconnect();
    gain?.disconnect();
    node = gain = source = null;
  }
  function set(percent) {
    const value = percent / 100;
    if (adjustable) {
      video.volume = value;
      video.muted = false;
      return true;
    }
    const track = video.srcObject?.getAudioTracks()[0];
    if (!track || value === 0 || value === 1) {
      clear();
      video.muted = value === 0;
      return value === 0 || value === 1;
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
function refresh() {
  $("mixEmpty").hidden = !!mode || voices.size > 0;
  $("mixProvider").hidden = mode !== "provider";
  $("mixMovie").hidden = slider.hidden = !["movie", "stream"].includes(mode);
  $("mixMute").textContent = t(muted() ? "mix.unmute" : "mix.mute");
  $("filmLevel").textContent = slider.value + "%";
}
function muted() {
  return movie.routed ? slider.value === "0" : film.muted || film.volume === 0;
}
export function movieSource(next) {
  movie.clear();
  mode = next;
  $("deviceHint").hidden = true;
  if (next === "movie" || next === "stream") {
    const state = saved.get(next) || { value: 100, muted: false };
    slider.value = state.value;
    if (adjustable) film.volume = state.value / 100;
    film.muted = state.muted;
    if (!adjustable && next === "movie") {
      $("deviceHint").hidden = false;
      slider.disabled = true;
    } else slider.disabled = false;
  }
  refresh();
}
export function attachAudio() {
  if (!adjustable && !slider.hidden && !film.muted && slider.value !== "100")
    slider.oninput();
}
function remember() {
  if (slider.hidden) return;
  if (adjustable) slider.value = Math.round(film.volume * 100);
  saved.set(mode, {
    value: Number(slider.value),
    muted: !movie.routed && film.muted,
  });
  refresh();
}
film.addEventListener("volumechange", remember);
slider.oninput = () => {
  if (!movie.set(Number(slider.value))) {
    $("deviceHint").hidden = false;
    slider.value = 100;
  }
  remember();
};
export function toggleMovie() {
  if (slider.hidden) return;
  if (muted()) {
    if (slider.value === "0") slider.value = 100;
    slider.oninput();
  } else {
    movie.clear();
    film.muted = true;
    remember();
  }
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
  tile.oninput = range.oninput = (e) => {
    let value = Number(e.target.value);
    if (!control.set(value)) {
      $("deviceHint").hidden = false;
      value = 100;
    }
    tile.value = range.value = value;
    update();
  };
  voices.add(update);
  update();
  refresh();
  return {
    update,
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
