// Vimeo and Twitch play inside the room. Uses the real players, so it needs
// internet access and Google Chrome, since Vimeo streams H.264, which the
// bundled Chromium cannot decode. Twitch accepts localhost as a parent page.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const BASE = process.env.BASE || "http://localhost:8374/";
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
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
      const p = await ctx.newPage();
      p.setDefaultTimeout(45000);
      p.on("pageerror", (e) => console.log("pageerror", e.message));
      pages.push(p);
    }
    const [h, g] = pages;
    await h.goto(BASE);
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await g.waitForSelector("body.online");
    for (const [link, frame] of [
      ["https://vimeo.com/76979871", "player.vimeo.com/video/76979871"],
      ["https://www.twitch.tv/videos/2200000000", "player.twitch.tv"],
    ]) {
      await h.click("#change");
      await h.fill("#url", link);
      await h.click("#urlForm button");
      for (const p of pages)
        await p.waitForSelector(`#youtube iframe[src*='${frame}']`);
      assert.equal(await h.evaluate(() => document.hidden), false);
      console.log("Embedded", link);
    }
    // Vimeo follows the host's play and seek on the guest.
    await h.click("#change");
    await h.fill("#url", "https://vimeo.com/76979871");
    await h.click("#urlForm button");
    const time = (p) =>
      p
        .frameLocator("#youtube iframe")
        .locator("video")
        .evaluate((v) => ({ t: v.currentTime, paused: v.paused }));
    const hv = h.frameLocator("#youtube iframe").locator("video");
    await hv.waitFor({ state: "attached" });
    await h.waitForTimeout(3000);
    await hv.evaluate((v) => {
      v.muted = true;
      v.currentTime = 30;
      v.play();
    });
    for (let i = 0; i < 60; i++) {
      const s = await time(g).catch(() => null);
      if (s && !s.paused && s.t > 30) {
        console.log("Vimeo guest follows at", s.t.toFixed(1));
        console.log("Vimeo and Twitch embeds passed");
        return;
      }
      await g.waitForTimeout(500);
    }
    throw Error("guest did not follow: " + JSON.stringify(await time(g)));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
