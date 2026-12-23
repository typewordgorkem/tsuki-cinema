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
    const errors = [];
    const open = async (url) => {
      // A browser of their own: one browser holds one seat.
      const ctx = await b.newContext({ locale: "tr-TR" });
      await ctx.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
      await ctx.addInitScript(() => {
        const devices = navigator.mediaDevices;
        devices.getDisplayMedia = () =>
          devices.getUserMedia({ video: { width: 640, height: 360 } });
      });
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
    // Everyone picked the same name, so the host can still tell them apart.
    assert.deepEqual(await h.locator(".peer .name").allInnerTexts(), [
      "Test",
      "Test 2",
      "Test 3",
      "Test 4",
    ]);
    // Only the host may remove people; everyone sets their own volume.
    assert.equal(await h.locator(".peer .kick:visible").count(), 4);
    assert.equal(await guests[0].locator(".peer .kick:visible").count(), 0);
    await h.locator(".peer .volume").first().fill("30");
    assert.equal(
      await h
        .locator(".peer audio")
        .first()
        .evaluate((v) => v.volume),
      0.3,
    );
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
    await h.click("#mix");
    await h.locator("#shareVolume").fill("50");
    assert.equal(await h.locator("#film").evaluate((v) => v.volume), 0.5);
    assert.equal(await caster.locator("#shareVolume").isVisible(), false);

    await h.click("#mix");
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
    assert.equal(await h.locator("#shareVolume").isVisible(), false);

    // Removing someone keeps the host in full screen, and can be called off.
    await h.bringToFront();
    await h.click("#wide");
    await h.waitForFunction(() => document.fullscreenElement);
    for (const answer of ["#kickNo", "#kickYes"]) {
      await h.locator(".peer").first().hover();
      await h.locator(".peer .kick").first().click();
      await h.click(answer);
    }
    assert(await h.evaluate(() => !!document.fullscreenElement));
    await h.click("#wide");
    const out = rest.slice(1);
    const gone = await Promise.any(
      out.map((p) => p.waitForSelector("#end[open]").then(() => p)),
    );
    assert.equal(
      await gone.innerText("#end h2"),
      "Ev sahibi seni odadan çıkardı",
    );
    const stay = [h, ...out.filter((p) => p !== gone)];
    await Promise.all(
      stay.map((p) =>
        p.waitForFunction(
          () => document.querySelectorAll(".peer").length === 2,
        ),
      ),
    );
    // The removed tab does not dial back in, not even after a reload.
    await gone.waitForTimeout(5000);
    assert.equal(await gone.locator(".peer").count(), 0);
    assert.equal(await h.innerText("#status"), "3 kişi odada");
    assert.deepEqual(errors, []);
    await gone.reload();
    await gone.waitForSelector("#end[open]:has-text('seni odadan çıkardı')");
    console.log(
      "Five seats, full-room refusal, volumes, guest broadcast, departure and removal passed",
    );
  } finally {
    await b.close();
  }
})();
