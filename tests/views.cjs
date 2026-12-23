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
        // Upright, these two would look the same as the usual one.
        if (height > width && id !== "viewTop") {
          assert(await h.isHidden("#" + id));
          continue;
        }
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
            // Upright the row wraps, so the faces use the height there is.
            assert(
              (height > width && !chat) ||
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
    for (const id of ["viewGrid", "viewTop", "viewOver"]) {
      await pick(id);
      await size(150);
      const less = (await box("#own")).height * (await box("#own")).width;
      await size(300);
      const more = (await box("#own")).height * (await box("#own")).width;
      assert(more > less * 1.2, "size in " + id);
    }
    await size(205);
    // Your own picture can go while the others stay.
    await h.click("#more");
    await h.click("#hideSelf");
    await h.keyboard.press("Escape");
    assert(await h.isHidden("#own"));
    assert(await h.isVisible("#people .peer"));
    await h.click("#more");
    await h.click("#hideSelf");
    await h.keyboard.press("Escape");
    assert(await h.isVisible("#own"));
    await pick("viewHidden");
    assert(await h.isHidden("#people"));
    await pick("viewTop");
    console.log("Cameras can be arranged and resized");

    // Over the film the cameras follow the pointer.
    await pick("viewOver");
    const grab = async (from, dx, dy) => {
      const start = await box("#dock"),
        spot = await box(from),
        [x, y] = [spot.left + 20, spot.top + spot.height / 2];
      await h.mouse.move(x, y);
      await h.mouse.down();
      // Pressing alone moves nothing.
      assert.deepEqual(await box("#dock"), start);
      for (const part of [0.25, 0.5, 1]) {
        await h.mouse.move(x + dx * part, y + dy * part);
        const now = await box("#dock");
        assert(
          Math.abs(now.left - start.left - dx * part) < 2 &&
            Math.abs(now.top - start.top - dy * part) < 2,
          "follows: " + JSON.stringify([start, now, dx * part, dy * part]),
        );
      }
      await h.mouse.up();
      await h.waitForTimeout(250);
      return [start, await box("#dock")];
    };
    const free = () =>
      h.evaluate(() => document.querySelector("#dock").matches("[data-free]"));
    assert.equal(await free(), false);
    let [, now] = await grab("#own", -450, 130);
    assert(await free());
    if (process.env.SHOTS)
      await h.screenshot({ path: process.env.SHOTS + "free.png" });
    // It stays there after a reload of the layout and at the same part of
    // another window size.
    const part = (b, s) => (b.left - s.left - 12) / (s.width - b.width - 24);
    const kept = part(now, await box("#stage"));
    await h.setViewportSize({ width: 1700, height: 900 });
    await h.waitForTimeout(200);
    assert(
      Math.abs(part(await box("#dock"), await box("#stage")) - kept) < 0.02,
    );
    await h.setViewportSize({ width: 1366, height: 768 });
    await h.waitForTimeout(200);
    assert.equal(
      await h.evaluate(
        () => JSON.parse(localStorage.getItem("tsuki-layout"))[2].length,
      ),
      2,
    );
    // Another arrangement has a fixed place; coming back finds this one.
    await pick("participants");
    const fixed = await box("#dock"),
      tile = await box("#own");
    await h.mouse.move(tile.left + 20, tile.top + 40);
    await h.mouse.down();
    await h.mouse.move(tile.left - 200, tile.top + 200, { steps: 3 });
    await h.mouse.up();
    assert.deepEqual(await box("#dock"), fixed);
    await pick("viewOver");
    const back = await box("#dock");
    assert(
      Math.abs(back.left - now.left) < 2 && Math.abs(back.top - now.top) < 2,
    );
    // Let go near the top left corner: it settles there.
    const stage = await box("#stage");
    await h.hover("#own");
    [, now] = await grab(
      "#moveTiles",
      stage.left + 60 - now.left,
      stage.top + 50 - now.top,
    );
    assert.equal(await free(), false);
    assert.equal(await h.getAttribute("#dock", "data-corner"), "1");
    assert(Math.abs(now.left - stage.left - 12) < 2, JSON.stringify(now));
    // A click on the handle is not a move, and the arrow keys are one.
    await h.click("#moveTiles");
    assert.equal(await h.getAttribute("#dock", "data-corner"), "1");
    await h.focus("#moveTiles");
    for (let i = 0; i < 8; i++) await h.keyboard.press("ArrowRight");
    assert((await box("#dock")).left > now.left + 150);
    await h.keyboard.press("Enter");
    assert.equal(await free(), false);
    console.log("Cameras can be dragged and snap to the corners");

    // A player's own full screen has no chat, so the room's takes over, also
    // when no camera is on.
    await c.bringToFront();
    await c.waitForFunction(() => film.videoWidth > 0);
    await c.evaluate(() => {
      document
        .querySelectorAll("#people video.show")
        .forEach((v) => v.classList.remove("show"));
      document.addEventListener("click", () => film.requestFullscreen(), {
        once: true,
      });
    });
    await c.click("#status");
    await c.waitForFunction(
      () =>
        document.fullscreenElement === document.querySelector("main") ||
        document.body.matches(".expanded"),
    );
    // The chat opens from the keyboard while the controls are hidden, and
    // the letter that opened it is not typed.
    await c.waitForSelector("main.idle", { timeout: 9000 });
    await c.keyboard.press("t");
    await c.waitForSelector("#overChat #chatText:focus");
    await c.keyboard.type("tatil");
    await c.keyboard.press("Enter");
    await c.waitForSelector("#overChat .mine:has-text('tatil')");
    if (process.env.SHOTS)
      await c.screenshot({ path: process.env.SHOTS + "fschat.png" });
    await c.click("#talk");
    assert(await c.isHidden("#overChat"));
    await c.click("#talk");
    assert(await c.isVisible("#overChat"));
    await c.click("#talk");
    // An embedded player gives the keyboard back once the pointer leaves it.
    await c.evaluate(() => {
      const f = document.createElement("iframe");
      f.id = "test";
      f.srcdoc = "<button>x</button>";
      f.style.cssText =
        "position:absolute;z-index:9;inset:100px auto auto 100px";
      document.querySelector("#stage").append(f);
    });
    await c.mouse.move(150, 160);
    await c.mouse.click(150, 160);
    await c.waitForFunction(() => document.activeElement.id === "test");
    await c.mouse.move(700, 500, { steps: 3 });
    await c.waitForFunction(() => document.activeElement === document.body);
    await c.keyboard.press("T");
    assert(await c.isVisible("#overChat"));
    await c.click("#talk");
    await c.evaluate(() => document.querySelector("#test").remove());
    await c.click("#wide");
    await h.bringToFront();
    console.log("The chat opens in full screen");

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
    // Also on an upright screen where nobody's camera is on.
    await h.setViewportSize({ width: 1080, height: 1920 });
    await h.click("#cam");
    await g.click("#cam");
    await h.waitForFunction(() => !document.querySelector(".tile video.show"));
    await h.waitForTimeout(150);
    assert((await box("#stage")).height < 500);
    assert((await tiles()).every((a) => a.height > 150));
    await h.click("#cam");
    await g.click("#cam");
    await h.setViewportSize({ width: 1366, height: 768 });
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
    // Five cameras stay equal and apart from each other over the film.
    for (const name of ["Dua", "Efe"])
      await (await open(url, name)).click("#cam");
    await c.click("#cam");
    await h.waitForFunction(
      () => document.querySelectorAll("#people video.show").length === 5,
    );
    await pick("viewOver");
    for (const [width, height] of [
      [1536, 730],
      [1366, 768],
      [1280, 600],
    ]) {
      await h.setViewportSize({ width, height });
      await h.waitForTimeout(300);
      const all = await tiles(),
        at = width + "x" + height + JSON.stringify(all);
      assert(
        all.every((a) => Math.abs(a.width - all[0].width) < 2),
        at,
      );
      for (const [i, a] of all.entries())
        assert(
          all.slice(i + 1).every((o) => apart(a, o)),
          at,
        );
    }
    // The row keeps off the film in upright full screen and in a narrow window.
    await pick("viewTop");
    await h.setViewportSize({ width: 1080, height: 1920 });
    await h.evaluate(() => document.body.classList.add("expanded"));
    await h.waitForTimeout(300);
    let film = await box("#stage");
    assert(
      (await tiles()).every((a) => a.height > 80 && apart(a, film)),
      "full screen",
    );
    await h.evaluate(() => document.body.classList.remove("expanded"));
    await h.setViewportSize({ width: 640, height: 720 });
    await h.waitForTimeout(300);
    film = await box("#stage");
    assert(
      (await tiles()).every((a) => a.height > 40 && apart(a, film)),
      "narrow",
    );
    assert.deepEqual(errors, []);
    console.log("The film fits in a small window");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
