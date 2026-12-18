(() => {
  const ctl = new AbortController();
  const send = (data) => chrome.runtime.sendMessage(data).catch(() => {});
  const area = (v) => v.clientWidth * v.clientHeight;
  const main = () =>
    [...document.querySelectorAll("video")].sort(
      (a, b) => area(b) - area(a),
    )[0];
  let ignore = 0,
    last = 0;
  function publish(e) {
    const v = e.target,
      pulse = e.type === "timeupdate";
    if (
      !(v instanceof HTMLVideoElement) ||
      Date.now() < ignore ||
      (pulse && (v.paused || Date.now() - last < 5000)) ||
      v !== main()
    )
      return;
    last = Date.now();
    send({ time: v.currentTime, playing: !v.paused, pulse });
  }
  function receive(m) {
    if (m.detach) {
      ctl.abort();
      chrome.runtime.onMessage.removeListener(receive);
      return;
    }
    const v = main();
    if (!v || v.readyState < 1) {
      send({ blocked: true });
      return;
    }
    const seek = Math.abs(v.currentTime - m.time) > (m.playing ? 1.4 : 0.25);
    if (!seek && m.playing === !v.paused) return;
    ignore = Date.now() + 650;
    try {
      if (seek) v.currentTime = m.time;
      if (!m.playing) v.pause();
      else v.play().catch(() => send({ blocked: true }));
    } catch {
      send({ blocked: true });
    }
  }
  chrome.runtime.onMessage.addListener(receive);
  for (const event of ["play", "pause", "seeked", "timeupdate"])
    document.addEventListener(event, publish, {
      capture: true,
      signal: ctl.signal,
    });
  window.addEventListener("pagehide", () => send({ unload: true }), {
    signal: ctl.signal,
  });
})();
