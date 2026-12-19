// Uses the real YouTube player and Tsuki Sync, so it needs internet access.
// The host's quality choice reaches the guest, who may still lower it.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const VIDEO =
  process.env.VIDEO || "https://www.youtube.com/watch?v=aqz-KE-bpKQ";
(async () => {
  const ctxs = [];
  try {
    const open = async () => {
      const ctx = await chromium.launchPersistentContext("", {
        channel: "chromium",
        locale: "tr-TR",
        headless: true,
        args: [
          "--allow-loopback-in-peer-connection",
          "--autoplay-policy=no-user-gesture-required",
          "--disable-features=WebRtcHideLocalIpsWithMdns",
          "--disable-extensions-except=" + process.cwd() + "/extension",
          "--load-extension=" + process.cwd() + "/extension",
        ],
      });
      ctxs.push(ctx);
      await ctx.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
      const p = ctx.pages()[0];
      p.setDefaultTimeout(45000);
      return p;
    };
    const h = await open(),
      g = await open();
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await g.waitForSelector("body.online");
    await h.click("#choose");
    await h.fill("#url", VIDEO);
    await h.click("#urlForm button");
    const frame = async (p) => {
      const f = await (
        await p.waitForSelector("#youtube iframe[src*='youtube.com/embed']")
      ).contentFrame();
      await f.waitForFunction(
        () => document.getElementById("movie_player")?.setPlaybackQualityRange,
      );
      return f;
    };
    const [hf, gf] = [await frame(h), await frame(g)];
    const pref = (f) =>
      f.evaluate(() =>
        document
          .getElementById("movie_player")
          .getUserPlaybackQualityPreference(),
      );
    const choose = (f, q) =>
      f.evaluate(
        (q) =>
          document.getElementById("movie_player").setPlaybackQualityRange(q, q),
        q,
      );
    // Quality applies once the player streams.
    for (const f of [hf, gf])
      await f.evaluate(() => document.getElementById("movie_player").mute());
    await hf.evaluate(() =>
      document.getElementById("movie_player").playVideo(),
    );
    for (const f of [hf, gf])
      await f.waitForFunction(
        () => document.getElementById("movie_player").getPlayerState() === 1,
      );
    // The host picks 720p, as from the player's own menu.
    await choose(hf, "hd720");
    await gf.waitForFunction(
      () =>
        document
          .getElementById("movie_player")
          .getUserPlaybackQualityPreference() === "hd720",
    );
    await g.waitForSelector("#notice:has-text('720p')");
    // The guest lowers it for itself; later updates from the host keep it.
    await choose(gf, "small");
    await g.waitForTimeout(5000);
    assert.equal(await pref(gf), "small");
    assert.equal(await pref(hf), "hd720");
    console.log(
      "YouTube quality follows the host; the guest keeps its own choice",
    );
  } finally {
    for (const c of ctxs) await c.close();
  }
})();
