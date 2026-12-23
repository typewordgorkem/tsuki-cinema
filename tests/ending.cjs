// The end of a YouTube video. A stand-in plays for YouTube that, like the
// real one at times, reports 0:00 once it has ended and plays when moved then.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const player = `window.YT = { Player: class {
  constructor(el, { videoId, events }) {
    Object.assign(this, { id: videoId, events, state: -1, time: 0, starts: 0, seeks: [] });
    window.fake = this;
    setInterval(() => {
      if (this.state !== 1) return;
      this.time += 0.1;
      if (this.time >= 60) this.end();
    }, 100);
    setTimeout(() => events.onReady({}), 50);
  }
  set(state) { this.state = state; this.events.onStateChange({ data: state }); }
  end() { this.time = 60; this.set(0); if (!this.stays) this.time = 0; }
  playVideo() { if (this.state !== 1 && !this.refuses) { this.starts++; this.set(1); } }
  pauseVideo() { if (this.state === 1) this.set(2); }
  seekTo(t) { this.seeks.push(t); this.time = t; if (this.state !== 2) this.playVideo(); }
  getCurrentTime() { return this.time; }
  getDuration() { return 60; }
  getPlayerState() { return this.state; }
  getAvailablePlaybackRates() { return [1]; }
  setPlaybackRate() {} getIframe() {} destroy() { this.state = -1; }
  getVolume() { return 100; } isMuted() { return false; }
  setVolume(v) { this.volume = v; } mute() {} unMute() {}
} }; window.onYouTubeIframeAPIReady();`;
(async () => {
  const browser = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
    ],
  });
  try {
    const open = async (url, name) => {
      const p = await (await browser.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(12000);
      await p.addInitScript(
        (name) =>
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          ),
        name,
      );
      await p.route(/youtube\.com|ytimg\.com/, (r) =>
        r.request().url().includes("iframe_api")
          ? r.fulfill({ body: player, contentType: "text/javascript" })
          : r.request().url().includes("oembed")
            ? r.fulfill({ json: { title: "Film" } })
            : r.abort(),
      );
      await p.goto(url);
      return p;
    };
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/", "Ay"),
      g = await open(await h.inputValue("#address"), "Can");
    await g.waitForSelector("body.online");
    const link = (id) => "https://youtu.be/" + id;
    await h.click("#choose");
    await h.fill("#url", link("aaaaaaaaaaa"));
    await h.click("#urlForm button");
    for (const p of [h, g]) await p.waitForFunction(() => window.fake);
    await h.waitForTimeout(300);
    await h.evaluate(() => fake.playVideo());
    await g.waitForFunction(() => fake.state === 1);
    await h.waitForTimeout(2700);
    await g.evaluate(() => (fake.stays = true));
    await h.evaluate(() => (fake.time = 59.5));
    await g.evaluate(() => (fake.time = 59.5));
    for (const p of [h, g]) await p.waitForSelector("#ended:not([hidden])");
    const before = await g.evaluate(() => [fake.starts, fake.seeks.length]);
    // Longer than two of the host's regular reports.
    await h.waitForTimeout(4500);
    for (const p of [h, g]) assert(await p.isVisible("#ended"));
    assert.deepEqual(
      await g.evaluate(() => [fake.starts, fake.seeks.length]),
      before,
      "nothing wound the ended video back",
    );
    assert(await h.isHidden("#ballot"));

    // Suggestions open a vote, and the winner plays for both.
    const suggest = async (p, id) => {
      await p.click("#next");
      await p.fill("#url", link(id));
      await p.click("#enqueue");
      await p.click("#picker .close");
    };
    await suggest(h, "bbbbbbbbbbb");
    await suggest(g, "ccccccccccc");
    for (const p of [h, g])
      await p.waitForFunction(
        () => document.querySelectorAll("#ballot button").length === 2,
      );
    await h.locator("#ballot button").nth(1).click();
    await g.waitForSelector("#ballot button:first-child :text('👍 1')");
    await g.locator("#ballot button").first().click();
    for (const p of [h, g])
      await p.waitForFunction(() => fake.id === "ccccccccccc");
    // The other suggestion stays in line.
    await g.click("#change");
    assert.equal(await g.locator("#queue li").count(), 1);
    await g.click("#picker .close");
    console.log("A finished video stays finished and the vote picks the next");

    // A browser that waits for a click gets one clear button, although the
    // host's reports keep arriving.
    await g.evaluate(() => {
      fake.refuses = true;
      fake.state = 2;
    });
    await g.waitForSelector("#unlock:not([hidden])");
    await g.evaluate(() => (fake.refuses = false));
    await g.click("#unlock");
    await g.waitForFunction(() => fake.state === 1);
    // A video that may not play here says why and makes room for the next.
    for (const p of [h, g])
      await p.evaluate(() => fake.events.onError({ data: 101 }));
    for (const p of [h, g])
      await p.waitForSelector("#ended:has-text('başka sitelerde')");
    for (const p of [h, g])
      await p.waitForFunction(() => fake.id === "bbbbbbbbbbb");
    assert(await g.isHidden("#ended"));
    // Picking something during someone else's vote keeps your own vote.
    const k = await open(await h.inputValue("#address"), "Ece");
    await k.waitForSelector("body.online");
    const pick = async (p, id) => {
      await p.click("#change");
      await p.fill("#url", link(id));
      await p.click("#urlForm button");
    };
    await k.waitForFunction(() => window.fake?.id === "bbbbbbbbbbb");
    await pick(g, "ccccccccccc");
    await k.waitForSelector("#approval:not([hidden]) #accept:not([hidden])");
    // The question sits above the picker's own controls, not over them.
    await h.click("#change");
    await h.waitForFunction(
      () =>
        approval.getBoundingClientRect().bottom <=
        url.getBoundingClientRect().top,
    );
    await h.click("#picker .close");
    await pick(k, "ddddddddddd");
    await k.waitForSelector("#notice:has-text('sıra')");
    assert(await k.isVisible("#approval"));
    await k.click("#accept");
    for (const p of [h, g, k])
      await p.waitForFunction(() => fake.id === "ccccccccccc");
    // Whoever changes the evening is named.
    for (const p of [h, g, k]) await p.evaluate(() => fake.end());
    for (const p of [h, g, k]) await p.waitForSelector("#upNext:not([hidden])");
    assert(await g.isHidden("#ballot"));
    await g.click("#nextWait");
    for (const p of [h, k])
      await p.waitForSelector("#notice:has-text('Can geri sayımı durdurdu')");
    // The host's page reloads: the film returns to where it was, paused.
    await h.click("#again");
    await h.evaluate(() => (fake.time = 31));
    h.on("dialog", (d) => d.accept());
    await h.reload();
    await h.waitForFunction(
      () => window.fake?.id === "ccccccccccc" && fake.seeks.at(-1) >= 30,
    );
    await g.waitForFunction(
      () => fake.id === "ccccccccccc" && fake.state !== 1,
    );
    console.log("Blocked playback and blocked videos do not stop the evening");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
