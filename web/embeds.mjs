// Vimeo and Twitch players behind the same calls the room uses for YouTube's
// player: getCurrentTime, getPlayerState (1 playing, 2 paused, 3 loading,
// 0 ended), playVideo, pauseVideo, seekTo, destroy and the volume calls.
const scripts = {};
function script(src) {
  scripts[src] ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = (e) => {
      delete scripts[src];
      reject(e);
    };
    document.head.append(s);
  });
  return scripts[src];
}
export async function embed(kind, target, id, on) {
  if (kind === "vimeo") {
    await script("https://player.vimeo.com/api/player.js");
    return vimeo(target, id, on);
  }
  await script("https://player.twitch.tv/js/embed/v1.js");
  return twitch(target, id, on);
}
function vimeo(target, id, on) {
  let state = -1,
    time = 0,
    at = 0,
    volume = 100,
    muted = false;
  const p = new Vimeo.Player(target, {
    url: "https://vimeo.com/" + id,
    dnt: true,
    playsinline: true,
    // Its own full screen would leave the cameras behind.
    fullscreen: false,
  });
  const set = (s) => {
    state = s;
    on.onStateChange({ data: s });
  };
  // The API answers asynchronously, so the time is kept from its reports.
  const seen = (d) => {
    time = d.seconds;
    at = performance.now();
  };
  p.on("timeupdate", seen);
  p.on("seeked", seen);
  p.on("playing", () => set(1));
  p.on("pause", () => set(2));
  p.on("bufferstart", () => set(3));
  p.on("bufferend", () => state === 3 && set(1));
  p.on("ended", () => set(0));
  p.on("volumechange", (d) => {
    volume = d.volume * 100;
    muted = d.muted ?? muted;
  });
  p.on("playbackratechange", (d) =>
    on.onPlaybackRateChange({ data: d.playbackRate }),
  );
  p.on("error", () => on.onError({ data: 5 }));
  p.ready().then(on.onReady, () => on.onError({ data: 100 }));
  return {
    getCurrentTime: () =>
      state === 1 ? time + (performance.now() - at) / 1000 : time,
    getPlayerState: () => state,
    playVideo: () => p.play().catch(() => {}),
    pauseVideo: () => p.pause().catch(() => {}),
    seekTo(t) {
      seen({ seconds: t });
      p.setCurrentTime(t).catch(() => {});
    },
    getAvailablePlaybackRates: () => [0.5, 0.75, 1, 1.25, 1.5, 2],
    setPlaybackRate: (v) => p.setPlaybackRate(v).catch(() => {}),
    getVolume: () => volume,
    isMuted: () => muted,
    setVolume(v) {
      volume = v;
      p.setVolume(v / 100).catch(() => {});
    },
    mute() {
      muted = true;
      p.setMuted(true).catch(() => {});
    },
    unMute() {
      muted = false;
      p.setMuted(false).catch(() => {});
    },
    destroy: () => p.destroy().catch(() => {}),
  };
}
function twitch(target, id, on) {
  const vod = id.startsWith("v");
  let state = -1;
  const P = Twitch.Player,
    p = new P(target, {
      width: "100%",
      height: "100%",
      autoplay: false,
      allowfullscreen: false,
      parent: [location.hostname],
      ...(vod ? { video: id } : { channel: id }),
    });
  const set = (s) => () => {
    state = s;
    on.onStateChange({ data: s });
  };
  p.addEventListener(P.READY, on.onReady);
  p.addEventListener(P.PLAY, set(3));
  p.addEventListener(P.PLAYING, set(1));
  p.addEventListener(P.PAUSE, set(2));
  p.addEventListener(P.ENDED, set(0));
  return {
    // A live channel has no shared timeline; only play and pause follow.
    getCurrentTime: () => (vod ? p.getCurrentTime() : 0),
    getPlayerState: () => state,
    playVideo: () => p.play(),
    pauseVideo: () => p.pause(),
    seekTo: (t) => vod && p.seek(t),
    getVolume: () => p.getVolume() * 100,
    isMuted: () => p.getMuted(),
    setVolume: (v) => p.setVolume(v / 100),
    mute: () => p.setMuted(true),
    unMute: () => p.setMuted(false),
    destroy: () => target.remove(),
  };
}
