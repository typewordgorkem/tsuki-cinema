// Host and guest play the same linked video; checks how closely they stay
// together after play, a guest seek, and pause.
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const movie = fs.readFileSync(process.env.MOVIE);
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const pages = [];
    for (let i = 0; i < 2; i++) {
      const ctx = await b.newContext({ locale: "tr-TR" });
      await ctx.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
      // The guest starts playback late, like a player that has to buffer.
      if (i)
        await ctx.addInitScript(() => {
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function () {
            return new Promise((r) => setTimeout(r, 700)).then(() =>
              play.call(this),
            );
          };
        });
      // Serve the clip with range replies, as a real video host would.
      await ctx.route("https://media.example/movie.webm", (r) => {
        const start = Number(
          r.request().headers().range?.match(/\d+/)?.[0] || 0,
        );
        return r.fulfill({
          status: 206,
          contentType: "video/webm",
          headers: {
            "accept-ranges": "bytes",
            "content-range": `bytes ${start}-${movie.length - 1}/${movie.length}`,
          },
          body: movie.subarray(start),
        });
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(30000);
      pages.push(p);
    }
    const [h, g] = pages;
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await g.waitForSelector("body.online");
    await h.click("#choose");
    await h.fill("#url", "https://media.example/movie.webm");
    await h.click("#urlForm button");
    for (const p of pages)
      await p.waitForFunction(
        () => document.querySelector("#film").readyState >= 2,
      );
    // Both clocks are this machine's, so positions can be compared directly.
    const position = (p) =>
      p.evaluate(() => {
        const v = document.querySelector("#film");
        return { t: v.currentTime, at: Date.now(), paused: v.paused };
      });
    async function spread() {
      const [a, z] = await Promise.all(pages.map(position));
      return Math.abs(a.t - (z.t - (z.at - a.at) / 1000));
    }
    await h.locator("#film").evaluate((v) => v.play());
    await g.waitForFunction(() => !document.querySelector("#film").paused);
    await h.waitForTimeout(6000);
    const afterPlay = await spread();
    await g.locator("#film").evaluate((v) => (v.currentTime = 1));
    await h.waitForTimeout(2500);
    const afterSeek = await spread();
    // The guest's video stalls on a slow connection: the host waits for it.
    await g.locator("#film").evaluate((v) => {
      Object.defineProperty(v, "readyState", {
        get: () => 1,
        configurable: true,
      });
      v.dispatchEvent(new Event("waiting"));
    });
    await h.waitForFunction(() => document.querySelector("#film").paused);
    await h.waitForSelector("#waitFor:has-text('Test videoyu yüklüyor')");
    await g.waitForSelector("#waitFor:has-text('Diğerleri seni bekliyor')");
    // Loaded while paused for someone else: only "canplay" tells.
    await g.locator("#film").evaluate((v) => {
      delete v.readyState;
      v.dispatchEvent(new Event("canplay"));
    });
    await h.waitForFunction(() => !document.querySelector("#film").paused);
    for (const p of pages)
      await p.waitForSelector("#waitFor", { state: "hidden" });
    // Nobody has to sit through a wait.
    await h.waitForTimeout(1500);
    await g.locator("#film").evaluate((v) => {
      Object.defineProperty(v, "readyState", {
        get: () => 1,
        configurable: true,
      });
      v.dispatchEvent(new Event("waiting"));
    });
    assert.notEqual(
      await h
        .locator("#waitFor")
        .evaluate((e) => getComputedStyle(e).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
    await h.click("#waitFor button");
    await h.waitForFunction(() => !document.querySelector("#film").paused);
    await g.locator("#film").evaluate((v) => {
      delete v.readyState;
      v.dispatchEvent(new Event("playing"));
    });
    await h.waitForTimeout(3000);
    const afterStall = await spread();
    await h.locator("#film").evaluate((v) => v.pause());
    await g.waitForFunction(() => document.querySelector("#film").paused);
    const paused = await spread();
    console.log(
      `Linked video sync: ${Math.round(afterPlay * 1000)} ms after play, ${Math.round(afterSeek * 1000)} ms after a guest seek, ${Math.round(afterStall * 1000)} ms after a stall, ${Math.round(paused * 1000)} ms paused`,
    );
    const limit = Number(process.env.LIMIT || 0.15);
    for (const s of [afterPlay, afterSeek, afterStall, paused])
      assert.ok(s < limit, String(s));
  } finally {
    await b.close();
  }
})();
