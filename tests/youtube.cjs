// Uses the real YouTube player, so it needs internet access.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const VIDEO =
  process.env.VIDEO || "https://www.youtube.com/watch?v=aqz-KE-bpKQ";
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const pages = [];
    // Default autoplay rules: guests only interact with the profile dialog.
    for (let i = 0; i < 3; i++) {
      const p = await (await b.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(45000);
      p.on("pageerror", (e) => console.log("pageerror", e.message));
      pages.push(p);
    }
    const [h, ...guests] = pages;
    const named = async (p, name) => {
      await p.fill("#nick", name);
      await p.click("#saveProfile");
    };
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await named(h, "Ev");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    // The second guest comes back with a saved profile.
    await guests[1].addInitScript(() =>
      localStorage.setItem("tsuki-profile", '{"name":"Misafir 2","avatar":3}'),
    );
    for (const [i, g] of guests.entries()) {
      await g.goto(url);
      if (!i) await named(g, "Misafir 1");
      await g.waitForSelector("body.online");
    }
    await h.waitForFunction(
      () => document.querySelector("#status").innerText === "3 kişi odada",
    );
    await h.click("#choose");
    await h.fill("#url", VIDEO);
    await h.click("#urlForm button");
    // Every participant gets its own YouTube player.
    for (const p of pages)
      await p.waitForSelector("#youtube iframe[src*='youtube.com/embed']");
    const frames = pages.map((p) =>
      p.frameLocator("#youtube iframe").locator("video"),
    );
    for (const f of frames) await f.waitFor({ state: "attached" });
    const state = (f) =>
      f.evaluate((v) => ({ t: v.currentTime, paused: v.paused }));
    // The host presses play inside the YouTube player itself. Automated
    // Chromium loses YouTube streams after a few seconds, so the check is
    // brief; pause and seek sync is covered with a plain video in play.cjs.
    const big = h
      .frameLocator("#youtube iframe")
      .locator(".ytmCuedOverlayPlayButton, .ytp-large-play-button")
      .first();
    await big.waitFor();
    // A click that lands before YouTube is ready is ignored, as for a person.
    for (let i = 0; i < 4 && (await state(frames[0])).paused; i++) {
      if (await big.isVisible()) await big.click();
      await h.waitForTimeout(2500);
    }
    const until = async (check, ms = 45000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        const s = await Promise.all(frames.map(state));
        if (check(s)) return s;
        await new Promise((r) => setTimeout(r, 500));
      }
      if (process.env.SHOTS)
        for (const [i, p] of pages.entries())
          await p.screenshot({ path: process.env.SHOTS + "fail" + i + ".png" });
      for (const p of pages)
        console.log(
          (
            await p
              .frameLocator("#youtube iframe")
              .locator("body")
              .innerText()
              .catch((e) => e.message)
          ).slice(0, 300),
        );
      throw Error(
        "YouTube state: " +
          JSON.stringify(await Promise.all(frames.map(state))),
      );
    };
    let s = await until((s) => s.every((x) => !x.paused && x.t > 3));
    console.log("Playing", s.map((x) => x.t.toFixed(1)).join(" / "));
    const spread = (s) =>
      Math.max(...s.map((x) => x.t)) - Math.min(...s.map((x) => x.t));
    await h.waitForTimeout(8000);
    s = await Promise.all(frames.map(state));
    console.log("Drift after 8 s", spread(s).toFixed(2), "s");
    assert(spread(s) < 0.3, "players stay together");

    if (process.env.SHOTS)
      for (const [i, p] of pages.entries())
        await p.screenshot({ path: process.env.SHOTS + "yt" + i + ".png" });

    // One speed for everyone, chosen in the room.
    const speed = async (value) => {
      await guests[0].click("#more");
      await guests[0].selectOption("#speed", value);
      await guests[0].keyboard.press("Escape");
      for (let i = 0; i < 20; i++) {
        const now = await Promise.all(
          frames.map((f) => f.evaluate((v) => v.playbackRate)),
        );
        if (now.every((r) => r === Number(value))) return;
        await h.waitForTimeout(400);
      }
      throw Error("speed " + value);
    };
    await speed("1.5");
    await speed("1");

    // At the end, YouTube's suggestion grid is covered and replay works.
    await frames[0].evaluate((v) => (v.currentTime = v.duration - 1));
    await h.waitForSelector("#ended:not([hidden])");
    assert.equal(await h.isVisible("#next"), true);
    await guests[0].waitForSelector("#ended:not([hidden])");
    assert.equal(await guests[0].isVisible("#next"), true);
    await h.click("#again");
    await h.waitForSelector("#ended", { state: "hidden" });
    await until((s) => !s[0].paused && s[0].t < 30);
    console.log("End screen covered and replay works");

    await h.click("#change");
    await h.fill("#url", "https://youtu.be/M7lc1UVf-VE");
    await h.click("#enqueue");
    await h.click("#picker .close");
    await frames[0].evaluate((v) => (v.currentTime = v.duration - 1));
    for (const page of pages) {
      await page.waitForSelector('#youtube iframe[src*="M7lc1UVf-VE"]');
      assert.equal(page.context().pages().length, 1);
    }
    await until((s) => s.every((x) => !x.paused && x.t > 1));
    console.log(
      "The next YouTube video plays in all three rooms without popups",
    );

    // The host switches from YouTube to a screen broadcast.
    await h.click("#cast");
    await h.click("#display");
    for (const g of guests)
      await g.waitForFunction(() => {
        const v = document.querySelector("#film");
        return (
          !v.hidden && v.srcObject && v.videoWidth > 0 && v.currentTime > 0.5
        );
      });
    for (const g of guests)
      assert.equal(await g.locator("#youtube").isHidden(), true);
    await h.waitForFunction(() =>
      document.getElementById("stats").title.includes("FPS"),
    );
    console.log("Broadcast", await h.innerText("#stats"));
    if (process.env.SHOTS)
      for (const [i, p] of pages.entries())
        await p.screenshot({ path: process.env.SHOTS + "cast" + i + ".png" });
    await h.click("#stop");
    for (const g of guests) await g.waitForSelector("#youtube iframe");
    console.log("YouTube sync for three people and broadcast handoff passed");
  } finally {
    await b.close();
  }
})();
