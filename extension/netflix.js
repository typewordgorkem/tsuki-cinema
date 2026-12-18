// Runs in the page so it can reach the Netflix player; it only seeks.
(() => {
  if (window.tsukiSeek) return;
  window.tsukiSeek = true;
  window.addEventListener("message", (e) => {
    if (
      e.source !== window ||
      e.data?.channel !== "tsuki-seek" ||
      !Number.isFinite(e.data.ms)
    )
      return;
    try {
      const api =
        window.netflix.appContext.state.playerApp.getAPI().videoPlayer;
      const [id] = api.getAllPlayerSessionIds();
      api.getVideoPlayerBySessionId(id).seek(e.data.ms);
    } catch {}
  });
})();
