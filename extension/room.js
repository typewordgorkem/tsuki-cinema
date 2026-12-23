(() => {
  const ctl = new AbortController();
  // After the extension is updated this copy is cut off from it.
  const alive = () => !!chrome.runtime?.id;
  const send = (data) =>
    alive()
      ? chrome.runtime.sendMessage(data).catch(() => {})
      : receive({ detach: true });
  const pulse = setInterval(() => alive() || receive({ detach: true }), 3000);
  function receive(data) {
    if (data.detach) {
      ctl.abort();
      clearInterval(pulse);
      if (alive()) chrome.runtime.onMessage.removeListener(receive);
      data = { attached: false };
    }
    window.postMessage({ ...data, channel: "tsuki-from-tab" }, location.origin);
  }
  chrome.runtime.onMessage.addListener(receive);
  window.addEventListener(
    "message",
    (e) => {
      if (
        e.source !== window ||
        e.origin !== location.origin ||
        e.data?.channel !== "tsuki-to-tab"
      )
        return;
      const { time, playing, check, snapshot } = e.data;
      send({ time, playing, check, snapshot });
    },
    { signal: ctl.signal },
  );
  window.addEventListener("pagehide", () => send({ unload: true }), {
    signal: ctl.signal,
  });
  send({ check: true });
})();
