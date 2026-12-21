(() => {
  const ctl = new AbortController();
  const send = (data) => chrome.runtime.sendMessage(data).catch(() => {});
  function receive(data) {
    if (data.detach) {
      ctl.abort();
      chrome.runtime.onMessage.removeListener(receive);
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
