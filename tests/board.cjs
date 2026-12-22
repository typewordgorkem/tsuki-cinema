// Drawings and notes on the picture, shared or private.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const errors = [];
    const open = async (url, name, viewport) => {
      const p = await (
        await b.newContext({ locale: "tr-TR", viewport })
      ).newPage();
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
    const shot = (p, name) =>
      process.env.SHOTS &&
      p.screenshot({ path: process.env.SHOTS + name + ".png" });
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/", "Ay", {
        width: 1366,
        height: 768,
      }),
      url = await h.inputValue("#address"),
      g = await open(url, "Can", { width: 1080, height: 1920 });
    await h.waitForSelector('body.online[data-people="2"]');
    await h.click("#more");
    assert(await h.isHidden("#drawOpen"));
    await h.keyboard.press("Escape");
    await h.click("#choose");
    await h.fill("#url", "https://video.example/a.webm");
    await h.click("#urlForm button");
    for (const p of [h, g]) await p.waitForFunction(() => film.videoWidth > 0);
    const marks = (p, n) =>
      p.waitForFunction(
        (n) => document.querySelectorAll("#board [data-note]").length === n,
        n,
      );
    const start = async (p) => {
      await p.click("#more");
      await p.click("#drawOpen");
    };
    // Where a point of the board is on this person's screen.
    const spot = (p, x, y) =>
      p.evaluate(
        ([x, y]) => {
          const { x: a, y: b } = new DOMPoint(x, y).matrixTransform(
            document.querySelector("#board").getScreenCTM(),
          );
          return [a, b];
        },
        [x, y],
      );
    const line = async (p, points) => {
      await p.mouse.move(...(await spot(p, ...points[0])));
      await p.mouse.down();
      for (const to of points.slice(1))
        await p.mouse.move(...(await spot(p, ...to)), { steps: 3 });
      await p.mouse.up();
    };
    await start(h);
    // The film leaves an edge to write on.
    const room = await h.evaluate(() => {
      const [f, s] = ["#film", "#board"].map((q) =>
        document.querySelector(q).getBoundingClientRect(),
      );
      return [f.left - s.left, f.top - s.top, s.bottom - f.bottom];
    });
    assert(
      room.every((v) => v > 30),
      String(room),
    );
    await line(h, [
      [40, 60],
      [300, 200],
      [500, 120],
    ]);
    await marks(g, 1);
    await g.waitForSelector("#notice:has-text('Ay çizim yapıyor')");
    const points = await h.getAttribute("#board polyline", "points");
    assert.equal(await g.getAttribute("#board polyline", "points"), points);
    assert.match(points, /^(3[89]|4[012]) (59|6[01]) /);
    // On another shape of screen it is still at the same place of the film.
    const place = (p) =>
      p.evaluate(() => {
        const [l, f] = ["#board polyline", "#film"].map((q) =>
          document.querySelector(q).getBoundingClientRect(),
        );
        return (l.left - f.left) / f.width;
      });
    assert(Math.abs((await place(h)) - (await place(g))) < 0.01);

    // A guest's note, as text only.
    await start(g);
    await g.click("#drawText");
    await g.mouse.click(...(await spot(g, 1300, 300)));
    await g.keyboard.type("<b>şu</b> kapıya bak");
    await g.keyboard.press("Enter");
    await marks(h, 2);
    assert.equal(
      await h.innerText("#board foreignObject div"),
      "<b>şu</b> kapıya bak",
    );
    await shot(h, "board");
    await shot(g, "board-tall");
    // A private mark stays here.
    await g.uncheck("#drawShare");
    await g.click("#drawPen");
    await line(g, [
      [800, 850],
      [900, 860],
    ]);
    await marks(g, 3);
    // Someone who comes later sees what is shared.
    const c = await open(url, "Ece", { width: 390, height: 844 });
    await marks(c, 2);
    await marks(h, 2);
    await start(c);
    await shot(c, "board-phone");
    const bar = await c.evaluate(() => {
      const { left, right } = document
        .querySelector("#boardBar")
        .getBoundingClientRect();
      return left >= 0 && right <= innerWidth;
    });
    assert(bar);
    // Each guest clears only their own; the host clears everything.
    assert(await c.isDisabled("#drawMine"));
    assert(await c.isHidden("#drawAll"));
    await g.click("#drawUndo");
    await marks(g, 2);
    await g.click("#drawMine");
    for (const p of [h, g, c]) await marks(p, 1);
    // Marks of two people live side by side.
    await line(c, [
      [100, 700],
      [200, 700],
    ]);
    for (const p of [h, g]) await marks(p, 2);
    await h.click("#drawAll");
    for (const p of [h, g, c]) await marks(p, 0);
    await line(h, [
      [100, 100],
      [200, 200],
    ]);
    await marks(g, 1);
    await g.click("#drawClose");
    await g.click("#more");
    await g.click("#drawHide");
    assert(await g.isHidden("#board"));
    assert(
      await g.evaluate(
        () => film.clientWidth === document.querySelector("#stage").clientWidth,
      ),
    );
    // With the tools put away the film's own buttons work again.
    await h.click("#drawClose");
    assert.equal(
      await h.evaluate(
        () => getComputedStyle(document.querySelector("#board")).pointerEvents,
      ),
      "none",
    );
    assert.deepEqual(errors, []);
    console.log("Drawings and notes are shared, private or cleared");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
