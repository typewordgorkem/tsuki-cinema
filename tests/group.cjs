const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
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
    const ctx = await b.newContext();
    await ctx.addInitScript(() =>
      localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
    );
    await ctx.addInitScript(() => {
      const devices = navigator.mediaDevices;
      devices.getDisplayMedia = () =>
        devices.getUserMedia({ video: { width: 640, height: 360 } });
    });
    const errors = [];
    const open = async (url) => {
      const p = await ctx.newPage();
      p.setDefaultTimeout(30000);
      p.on("pageerror", (e) => errors.push(e.message));
      if (url) await p.goto(url);
      return p;
    };
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    const guests = [];
    for (let i = 0; i < 4; i++) {
      guests.push(await open(url));
      await guests[i].waitForSelector("body.online");
    }
    const all = [h, ...guests];
    const seen = (p, n) =>
      p.waitForFunction(
        (n) =>
          [...document.querySelectorAll(".peer video")].filter(
            (v) => v.videoWidth > 0,
          ).length === n,
        n,
      );
    for (const p of all) await p.click("#cam");
    await Promise.all(all.map((p) => seen(p, 4)));
    assert.equal(await h.innerText("#status"), "5 kişi odada");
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

    const extra = await open(url);
    await extra.waitForFunction(
      () => document.querySelector("#status").innerText === "Oda dolu",
    );
    await extra.close();

    const caster = guests[1];
    await caster.click("#cast");
    await caster.click("#display");
    await Promise.all(
      all
        .filter((p) => p !== caster)
        .map((p) =>
          p.waitForFunction(() => {
            const v = document.querySelector("#film");
            return !v.hidden && v.videoWidth > 0 && v.currentTime > 0;
          }),
        ),
    );

    await caster.click("#exit");
    const rest = all.filter((p) => p !== caster);
    await Promise.all(
      rest.map((p) =>
        p.waitForFunction(
          () =>
            document.querySelectorAll(".peer").length === 3 &&
            document.querySelector("#film").hidden,
        ),
      ),
    );
    await Promise.all(rest.map((p) => seen(p, 3)));
    assert.deepEqual(errors, []);
    console.log(
      "Five seats, full-room refusal, guest broadcast to all and departure passed",
    );
  } finally {
    await b.close();
  }
})();
