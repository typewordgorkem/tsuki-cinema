import { chooser } from "./catalog.mjs";
import { platform, platformControls } from "./platform.mjs";
import { source, token, correct } from "./core.mjs";
const $ = (id) => document.getElementById(id);
let api;
function youtube() {
  if (!api)
    api = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = reject;
      document.head.append(s);
    });
  return api;
}
export function createPlayer({ send, toast, host, link, streamOf, clock }) {
  const video = $("film"),
    box = $("youtube"),
    unlock = $("unlock"),
    level = $("shareVolume");
  level.oninput = () => (video.volume = level.value / 100);
  let item,
    yt,
    ready = false,
    pending,
    ignore = 0,
    timer,
    watch,
    sharing,
    object,
    owns = false,
    blocked,
    nudge;
  const tabs = platformControls(send, host, toast);
  const shared = () => item?.kind === "file" || item?.kind === "screen";
  const snapshot = () => ({
    time: yt ? yt.getCurrentTime() : video.currentTime,
    playing: yt ? yt.getPlayerState() === 1 : !video.paused,
  });
  function publish(pulse = false) {
    if (
      !item ||
      !ready ||
      (!owns && shared()) ||
      Date.now() < ignore ||
      item.kind === "screen"
    )
      return;
    send({ sync: item.key, ...snapshot(), pulse, at: clock() });
  }
  function reset() {
    tabs.reset();
    clearInterval(timer);
    clearInterval(watch);
    clearTimeout(blocked);
    pace(1);
    item = null;
    ready = false;
    pending = null;
    ignore = 0;
    owns = false;
    yt?.destroy();
    yt = null;
    box.replaceChildren();
    if (sharing) {
      sharing.getTracks().forEach((t) => t.stop());
      sharing = null;
      link()?.update(2, null);
      link()?.update(3, null);
    }
    video.onloadedmetadata =
      video.onerror =
      video.onplay =
      video.onpause =
      video.onseeked =
        null;
    video.pause();
    video.srcObject = null;
    video.removeAttribute("src");
    video.load();
    if (object) URL.revokeObjectURL(object);
    object = null;
    video.muted = false;
    video.controls = true;
    unlock.hidden =
      video.hidden =
      box.hidden =
      level.hidden =
      $("streamBar").hidden =
        true;
    $("welcome").hidden = false;
  }
  // A remote command is echoed by the player once it takes effect, which may
  // take a while when it buffers; that echo must not be sent back.
  function settle() {
    if (ignore > Date.now() + 400) ignore = Date.now() + 300;
  }
  function play() {
    clearTimeout(blocked);
    if (yt) {
      yt.playVideo();
      // Browsers refuse playback with sound until the page has been touched once.
      blocked = setTimeout(() => {
        if (yt && ![1, 3].includes(yt.getPlayerState())) unlock.hidden = false;
      }, 2500);
    } else
      video
        .play()
        .then(() => {
          unlock.hidden = true;
          settle();
        })
        .catch((e) => {
          if (e.name === "NotAllowedError") unlock.hidden = false;
        });
  }
  unlock.onclick = play;
  // Plays slightly faster or slower until the gap is gone, then returns to 1x.
  function pace(rate, gap = 0) {
    clearTimeout(nudge);
    if (yt) {
      const rates = yt.getAvailablePlaybackRates?.() || [1];
      rate = rates.reduce((a, b) =>
        Math.abs(b - rate) < Math.abs(a - rate) ? b : a,
      );
      // YouTube may offer only coarse steps; then catch up only larger gaps.
      if (rate !== 1 && Math.abs(rate - 1) > 0.3) rate = 1;
      yt.setPlaybackRate?.(rate);
    } else video.playbackRate = rate;
    if (rate !== 1)
      nudge = setTimeout(() => pace(1), (gap / (rate - 1)) * 1000);
  }
  function apply(m) {
    if (!ready) {
      pending = m;
      return;
    }
    if (shared() && !owns) return;
    // Project the sender's position to now using the shared room clock.
    const age = Number.isFinite(m.at)
      ? Math.min(5, Math.max(0, (clock() - m.at) / 1000))
      : 0;
    const target = m.time + (m.playing ? age : 0);
    const s = snapshot(),
      fix = correct(s.time, target, m.playing);
    if (fix === "seek" || s.playing !== m.playing) pace(1);
    else if (fix) pace(1 + Math.max(-0.15, Math.min(0.15, fix)), fix);
    const seek = fix === "seek";
    if (!seek && s.playing === m.playing) return;
    ignore = Date.now() + (m.playing ? 4000 : yt ? 850 : 350);
    if (seek) {
      if (yt) yt.seekTo(target, true);
      else video.currentTime = target;
    }
    if (m.playing) return play();
    clearTimeout(blocked);
    unlock.hidden = true;
    if (yt) yt.pauseVideo();
    else video.pause();
  }
  function loaded() {
    ready = true;
    if (pending) {
      const m = pending;
      pending = null;
      apply(m);
    } else if (owns) publish();
  }
  function attach() {
    if (!sharing) return;
    link()?.update(2, sharing.getVideoTracks()[0]);
    link()?.update(3, sharing.getAudioTracks()[0]);
  }
  function view() {
    const stream = item && streamOf(item.from);
    if (!stream || !shared() || owns || video.srcObject === stream) return;
    video.hidden = false;
    // A live share has no timeline; a local pause would only freeze this view.
    video.controls = false;
    level.hidden = false;
    video.volume = level.value / 100;
    video.srcObject = stream;
    play();
  }
  function start(desc, mine, file) {
    reset();
    item = desc;
    owns = mine;
    if (mine) send({ item });
    $("welcome").hidden = true;
    if (item.kind === "platform") {
      tabs.show(item);
      return;
    }
    if (!shared() && host)
      timer = setInterval(() => {
        if (ready && snapshot().playing) publish(true);
      }, 2000);
    if (shared() && !owns) {
      view();
      return;
    }
    if (item.kind === "youtube") {
      // YouTube reports no state change for a seek while paused, so watch for it.
      let last = 0;
      watch = setInterval(() => {
        if (!yt || !ready) return;
        const now = snapshot();
        if (!now.playing && Math.abs(now.time - last) > 0.5) publish();
        last = now.time;
      }, 1000);
      box.hidden = false;
      const target = document.createElement("div");
      box.append(target);
      youtube()
        .then(() => {
          if (desc !== item) return;
          yt = new YT.Player(target, {
            videoId: item.id,
            playerVars: { playsinline: 1, origin: location.origin },
            events: {
              onReady: loaded,
              onStateChange: (e) => {
                if (e.data === 1) {
                  unlock.hidden = true;
                  setTimeout(settle);
                }
                if ([0, 1, 2].includes(e.data)) publish();
              },
              onError: (e) =>
                toast(
                  [101, 150].includes(e.data)
                    ? "Bu video başka sitelerde oynatılmaya izin vermiyor"
                    : e.data === 100
                      ? "Video bulunamadı veya gizli"
                      : e.data === 2
                        ? "YouTube bağlantısını kontrol et"
                        : "YouTube oynatıcısı durdu. Sayfayı yenileyip tekrar dene",
                ),
            },
          });
        })
        .catch(() => toast("YouTube yüklenemedi"));
      return;
    }
    video.hidden = false;
    if (item.kind === "screen") {
      sharing = file;
      video.muted = true;
      video.controls = false;
      video.srcObject = file;
      $("streamBar").hidden = false;
      attach();
      play();
      file.getVideoTracks()[0].onended = stop;
      return;
    }
    if (file) {
      $("streamBar").hidden = false;
      $("stats").textContent = "Dosya paylaşımı";
    }
    video.onerror = () =>
      toast("Video açılamadı. Biçimi ve adresi kontrol et.");
    video.onloadedmetadata = () => {
      if (desc !== item) return;
      if (file) {
        sharing = video.captureStream();
        sharing.onaddtrack = attach;
        attach();
      }
      loaded();
    };
    video.onplay = video.onpause = video.onseeked = () => publish();
    video.src = file ? (object = URL.createObjectURL(file)) : item.id;
  }
  function stop() {
    send({ stop: item?.key });
    reset();
  }
  $("stop").onclick = stop;
  $("choose").onclick = $("change").onclick = () => {
    $("warning").textContent = "";
    $("picker").showModal();
  };
  function selectPlatform(desc) {
    if (!host) {
      $("warning").textContent = "Platformu ev sahibi seçer.";
      return;
    }
    start({ ...desc, key: token() }, true);
    $("picker").close();
    if (desc.raw) window.open(desc.raw, "_blank", "noopener,noreferrer");
  }
  chooser(host, selectPlatform);
  $("anySite").hidden = !host;
  $("anySite").onclick = () =>
    selectPlatform({ kind: "platform", label: "Diğer platform", raw: "" });
  $("urlForm").onsubmit = (e) => {
    e.preventDefault();
    try {
      const raw = $("url").value.trim();
      const service = platform(raw);
      if (service) return selectPlatform(service);
      start({ ...source(raw), raw, key: token() }, true);
      $("picker").close();
    } catch (err) {
      $("warning").textContent = err.message;
    }
  };
  $("localFile").hidden = !video.captureStream;
  $("fileButton").onclick = () => $("file").click();
  $("file").onchange = () => {
    const file = $("file").files[0];
    if (file) {
      start({ kind: "file", key: token() }, true, file);
      $("picker").close();
      $("file").value = "";
    }
  };
  return {
    screen(stream) {
      start({ kind: "screen", key: token() }, true, stream);
    },
    get stream() {
      return sharing;
    },
    remote: view,
    left(id) {
      tabs.left(id);
      if (item && !owns && shared() && item.from === id) reset();
    },
    online() {
      if (owns && item) {
        send({ item });
        attach();
        publish();
      }
    },
    offline() {
      tabs.offline();
      if (shared() || !owns) reset();
    },
    close: reset,
    receive(m, from) {
      tabs.receive(m, from);
      if (m.item) {
        const { kind, raw, key } = m.item;
        if (typeof key !== "string" || key === item?.key) return;
        if (kind === "platform") {
          if (host) return;
          const desc =
            raw === "" ? { kind, label: "Diğer platform", raw } : platform(raw);
          if (desc) start({ ...desc, key }, false);
        } else if (kind === "screen" || kind === "file")
          start({ kind, key, from }, false);
        else
          try {
            start({ ...source(raw), raw, key }, false);
          } catch {}
      }
      if (!item) return;
      if (m.stop === item.key) reset();
      else if (
        m.sync === item.key &&
        Number.isFinite(m.time) &&
        m.time >= 0 &&
        typeof m.playing === "boolean"
      )
        apply(m);
    },
  };
}
