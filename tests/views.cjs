// Arrangements and size of the cameras, and the film in a small window.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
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
    const open = async (url, name) => {
      const p = await (await b.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(
        (name) =>
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          ),
        name,
      );
      await p.route("https://video.example/**", (r) =>
        r.fulfill({
          body: fs.readFileSync(process.env.MOVIE),
          contentType: "video/webm",
        }),
      );
      await p.goto(url);
      return p;
    };
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/", "Ay"),
      url = await h.inputValue("#address"),
      g = await open(url, "Can"),
      c = await open(url, "Ece");
    await h.waitForSelector('body.online[data-people="3"]');
    await h.setViewportSize({ width: 1366, height: 768 });
    for (const p of [h, g]) await p.click("#cam");
    await h.waitForSelector(".peer video.show");
    const size = async (value) => {
      await h.click("#more");
      await h.fill("#viewSize", String(value));
      await h.keyboard.press("Escape");
      await h.waitForTimeout(100);
    };
    const box = (s) =>
      h.evaluate((s) => {
        const { left, top, right, bottom, width, height } = document
          .querySelector(s)
          .getBoundingClientRect();
        return { left, top, right, bottom, width, height };
      }, s);
    // The size can be set with nothing on as well.
    await size(130);
    const small = (await box("#own")).width;
    await size(330);
    assert((await box("#own")).width > small * 1.2, "welcome size");
    await size(205);

    await h.click("#choose");
    await h.fill("#url", "https://video.example/a.webm");
    await h.click("#urlForm button");
    await h.waitForFunction(() => film.videoWidth > 0);
    const pick = async (id) => {
      await h.click("#more");
      await h.click("#" + id);
      assert.equal(await h.getAttribute("#" + id, "aria-pressed"), "true");
      await h.keyboard.press("Escape");
      await h.waitForTimeout(150);
    };
    const tiles = () =>
      h.$$eval("#people .tile:not([hidden])", (els) =>
        els.map((e) => {
          const { left, top, right, bottom, width, height } =
            e.getBoundingClientRect();
          return { left, top, right, bottom, width, height };
        }),
      );
    const apart = (a, b) =>
      a.right <= b.left + 1 ||
      b.right <= a.left + 1 ||
      a.bottom <= b.top + 1 ||
      b.bottom <= a.top + 1;
    for (const [width, height] of [
      [2560, 1300],
      [1366, 768],
      [1080, 1920],
    ]) {
      await h.setViewportSize({ width, height });
      for (const id of ["viewTop", "participants", "viewGrid"]) {
        await pick(id);
        for (const chat of [false, true]) {
          if (chat) await h.click("#talk");
          const at = `${id} ${width}x${height} chat ${chat}`,
            stage = await box("#stage"),
            nav = await box("nav"),
            all = await tiles();
          if (process.env.SHOTS)
            await h.screenshot({
              path: process.env.SHOTS + at.replace(/ /g, "-") + ".png",
            });
          assert.equal(all.length, 3);
          for (const [i, a] of all.entries()) {
            assert(a.width >= 60 && a.height >= 50, at + JSON.stringify(a));
            assert(apart(a, stage), "covers the film: " + at);
            assert(apart(a, nav), "covers the toolbar: " + at);
            for (const other of all.slice(i + 1))
              assert(apart(a, other), "tiles overlap: " + at);
          }
          assert(stage.width > 300 && stage.height > 200, at);
          assert(nav.bottom <= height && apart(stage, nav), at);
          if (id === "viewTop") {
            assert(
              all.every((a) => a.left >= 0 && a.right <= width),
              at,
            );
            assert(
              all.every((a) => a.bottom <= stage.top + 1),
              at,
            );
            assert(
              all.every((a) => Math.abs(a.top - all[0].top) < 2),
              at,
            );
          }
          if (chat) {
            const talk = await box("#chat");
            assert(talk.height > 200 && apart(talk, stage), "chat: " + at);
            assert(
              all.every((a) => apart(a, talk)),
              "chat: " + at,
            );
            await h.click("#talk");
          }
        }
      }
    }
    await h.setViewportSize({ width: 1366, height: 768 });
    for (const id of ["viewTop", "viewGrid", "viewOver"]) {
      await pick(id);
      await size(150);
      const less = (await box("#own")).height * (await box("#own")).width;
      await size(300);
      const more = (await box("#own")).height * (await box("#own")).width;
      assert(more > less * 1.2, "size in " + id);
    }
    await size(205);
    await pick("viewHidden");
    assert(await h.isHidden("#people"));
    await pick("viewTop");
    console.log("Cameras can be arranged and resized");

    // An embedded player shrinks inside the page and can be moved.
    await h.evaluate(() =>
      Object.defineProperty(document, "pictureInPictureEnabled", {
        value: false,
      }),
    );
    await h.click("#more");
    await h.click("#pop");
    await h.waitForTimeout(200);
    const at = await box("#stage");
    assert(at.width < 500 && at.width >= 260);
    assert((await tiles()).every((a) => a.width > 250 && a.height > 150));
    if (process.env.SHOTS)
      await h.screenshot({ path: process.env.SHOTS + "mini.png" });
    await h.mouse.move(at.left + 40, at.top + 12);
    await h.mouse.down();
    await h.mouse.move(at.left - 300, at.top - 200, { steps: 4 });
    await h.mouse.up();
    const then = await box("#stage");
    assert(then.left < at.left - 200 && then.top < at.top - 100);
    await h.mouse.move(then.left + 40, then.top + 12);
    await h.mouse.down();
    await h.mouse.move(-900, -900, { steps: 4 });
    await h.mouse.up();
    assert((await box("#stage")).left >= -1 && (await box("#stage")).top >= -1);
    await h.click("#miniClose");
    assert((await box("#stage")).width > 700);
    // The arrangement is this person's own and is remembered.
    assert.equal(await g.getAttribute("#viewTop", "aria-pressed"), "false");
    await g.click("#more");
    await g.click("#viewGrid");
    await g.reload();
    await g.waitForSelector("main.viewGrid");
    // A plain video leaves the page through the browser.
    await c.waitForFunction(() => film.videoWidth > 0);
    await c.evaluate(() => {
      film.requestPictureInPicture = async () => (window.asked = true);
    });
    await c.click("#more");
    await c.click("#pop");
    assert(await c.evaluate(() => asked || !document.pictureInPictureEnabled));
    assert.deepEqual(errors, []);
    console.log("The film fits in a small window");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
