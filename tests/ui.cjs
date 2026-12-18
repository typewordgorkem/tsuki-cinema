const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch(
    process.env.WEBKIT
      ? {}
      : {
          args: [
            "--allow-loopback-in-peer-connection",
            "--disable-features=WebRtcHideLocalIpsWithMdns",
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
          ],
        },
  );
  try {
    const ctx = await browser.newContext(
        process.env.WEBKIT ? { permissions: ["camera", "microphone"] } : {},
      ),
      h = await ctx.newPage(),
      g = await ctx.newPage();
    const errors = [];
    for (const p of [h, g]) {
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(45000);
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 150));
      });
    }
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    await g.goto(url);
    if (process.env.WEBKIT) {
      for (const p of [h, g]) {
        console.log(
          "WebKit RTC",
          await p.evaluate(() => [
            typeof RTCPeerConnection,
            document.querySelector("#status").innerText,
          ]),
        );
        await p.click("#mic");
        await p.waitForTimeout(300);
        console.log(
          "Media",
          await p.locator("#mic").getAttribute("aria-pressed"),
          await p.locator("#notice").textContent(),
        );
      }
    }
    try {
      await Promise.all([h, g].map((p) => p.waitForSelector("body.online")));
    } catch (e) {
      for (const p of [h, g])
        console.log("Room status", await p.innerText("#status"));
      console.log(errors);
      throw e;
    }
    for (const [width, height] of [
      [1350, 820],
      [390, 844],
      [844, 390],
    ]) {
      await h.setViewportSize({ width, height });
      assert(await h.evaluate(() => document.body.scrollWidth <= innerWidth));
      if (process.env.SHOTS)
        await h.screenshot({ path: process.env.SHOTS + width + ".png" });
    }
    if (!process.env.WEBKIT) {
      for (const p of [h, g]) {
        await p.click("#cam");
        await p.click("#mic");
      }
      for (const p of [h, g])
        await p.waitForFunction(
          () => document.querySelector(".peer video").videoWidth > 0,
        );
      await g.click("#cam");
      await h.waitForSelector(".peer video.show", { state: "detached" });
    }
    await g.click("#exit");
    await h.waitForSelector("body.online", { state: "detached" });
    assert.deepEqual(errors, []);
    console.log("Invite, responsive layout and exit passed");
  } finally {
    await browser.close();
  }
})();
