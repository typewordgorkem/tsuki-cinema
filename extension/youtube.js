// Runs inside YouTube embeds so a Tsuki room can read and set the quality,
// which the public embed API no longer allows. It stays silent until the
// embedding page asks.
(() => {
  if (window.top === window) return;
  let origin, last, pending;
  const player = () => document.getElementById("movie_player");
  // A choice made while paused only sticks once the player streams.
  function apply() {
    const p = player();
    if (!pending || !p?.setPlaybackQualityRange) return;
    try {
      p.setPlaybackQualityRange(pending, pending);
    } catch {}
    if (p.getUserPlaybackQualityPreference?.() === pending) pending = null;
  }
  function report(force) {
    const pref = player()?.getUserPlaybackQualityPreference?.();
    if (!origin || !pref || (pref === last && !force)) return;
    last = pref;
    parent.postMessage({ tsuki: "quality", pref }, origin);
  }
  window.addEventListener("message", (e) => {
    if (e.source !== parent || e.data?.tsuki !== "quality") return;
    origin = e.origin;
    const set = e.data.set;
    if (typeof set === "string" && /^[a-z0-9]{2,8}$/.test(set)) {
      pending = set;
      apply();
    }
    report(true);
  });
  setInterval(() => {
    apply();
    report();
  }, 1000);
})();
