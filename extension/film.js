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
    ignore = 0,
    last = 0;
  function publish(e) {
    const pulse = e.type === "timeupdate";
    if (
      e.target !== video ||
      Date.now() < ignore ||
      (pulse && (video.paused || Date.now() - last < 5000))
    )
      return;
    last = Date.now();
    send({ time: video.currentTime, playing: !video.paused, pulse });
  }
  const events = ["play", "pause", "seeked", "timeupdate"];
  function follow() {
    const next = largest();
    if (next === video) return;
    for (const type of events) video?.removeEventListener(type, publish);
    video = next;
    for (const type of events)
      video?.addEventListener(type, publish, { signal: ctl.signal });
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
    // Every frame gets the command; only one holding the film answers it.
    if (!v) {
      if (window === top && !document.querySelector("iframe"))
        send({ blocked: true });
      return;
    }
    if (v.readyState < 1) {
      send({ blocked: true });
      return;
    }
    // Live streams such as Twitch channels only play and pause.
    const seek =
      Number.isFinite(v.duration) &&
      Math.abs(v.currentTime - m.time) > (m.playing ? 1.4 : 0.25);
    if (!seek && m.playing === !v.paused) return;
    ignore = Date.now() + 650;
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
  if (window === top)
    window.addEventListener("pagehide", () => send({ unload: true }), {
      signal: ctl.signal,
    });
})();
