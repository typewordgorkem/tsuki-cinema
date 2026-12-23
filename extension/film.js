(() => {
  const ctl = new AbortController();
  const send = (data) => chrome.runtime.sendMessage(data).catch(() => {});
  const area = (v) => v.clientWidth * v.clientHeight;
  // Players such as Disney+ and Apple TV keep the video inside shadow roots.
  function videos(root = document, found = []) {
    for (const el of root.querySelectorAll("*")) {
      if (el instanceof HTMLVideoElement) found.push(el);
      else if (el.shadowRoot) videos(el.shadowRoot, found);
    }
    return found;
  }
  const largest = () => videos().sort((a, b) => area(b) - area(a))[0];
  // Netflix stops with an error when currentTime is set; it seeks through its own player.
  const netflix = /(^|\.)netflix\.com$/.test(location.hostname);
  let video,
    echo,
    length,
    another = false,
    last = 0;
  function publish(e) {
    const pulse = e.type === "timeupdate";
    if (
      e.target !== video ||
      (echo &&
        Date.now() < echo.until &&
        !video.paused === echo.playing &&
        (e.type !== "seeked" ||
          Math.abs(video.currentTime - echo.time) < 0.5)) ||
      (pulse && (video.paused || Date.now() - last < 5000))
    )
      return;
    // The next episode starts by itself: the others are still in this one, so
    // wait until someone here presses something.
    if (another && !navigator.userActivation?.isActive) return;
    another = false;
    echo = null;
    last = Date.now();
    send({ time: video.currentTime, playing: !video.paused, pulse });
  }
  const events = ["play", "pause", "seeked", "timeupdate"];
  const FILM = 600;
  function measure() {
    if (length && Math.abs(video.duration - length) > 1) another = true;
    length = video.duration || length;
  }
  function follow() {
    // An ad beside the film is not the film, whatever its size, and a short
    // preview does not take the place of a long film that is gone. A longer
    // video is: then the first one was only the preview.
    const next = largest();
    if (
      video?.isConnected &&
      (video.currentSrc || video.srcObject) &&
      !(next?.duration > video.duration)
    )
      return;
    if (next === video || (length > FILM && !(next?.duration > FILM))) return;
    video?.removeEventListener("loadedmetadata", measure);
    next?.addEventListener("loadedmetadata", measure, { signal: ctl.signal });
    for (const type of events) video?.removeEventListener(type, publish);
    video = next;
    for (const type of events)
      video?.addEventListener(type, publish, { signal: ctl.signal });
    if (video?.duration) measure();
  }
  function receive(m) {
    if (m.detach) {
      ctl.abort();
      clearInterval(timer);
      chrome.runtime.onMessage.removeListener(receive);
      return;
    }
    follow();
    const v = video;

    if (!v) {
      send({ blocked: true });
      return;
    }
    if (v.readyState < 1) {
      send({ blocked: true });
      return;
    }
    if (m.snapshot) {
      send({ time: v.currentTime, playing: !v.paused, pulse: true });
      return;
    }
    another = false;
    // Live streams such as Twitch channels only play and pause.
    const seek =
      Number.isFinite(v.duration) &&
      Math.abs(v.currentTime - m.time) > (m.playing ? 1.4 : 0.25);
    if (!seek && m.playing === !v.paused) return;
    echo = { playing: m.playing, time: m.time, until: Date.now() + 10000 };
    try {
      if (seek && netflix)
        window.postMessage(
          { channel: "tsuki-seek", ms: Math.round(m.time * 1000) },
          location.origin,
        );
      else if (seek) v.currentTime = m.time;
      if (!m.playing) v.pause();
      else v.play().catch(() => send({ blocked: true }));
    } catch {
      send({ blocked: true });
    }
  }
  follow();
  const timer = setInterval(follow, 1000);
  chrome.runtime.onMessage.addListener(receive);
  // Embedded players and ads come and go; only leaving the page unbinds it.
  window.addEventListener("pagehide", () => send({ unload: true }), {
    signal: ctl.signal,
  });
})();
