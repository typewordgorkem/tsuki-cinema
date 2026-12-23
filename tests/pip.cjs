// The floating window shows both cameras and drives the room's mic button.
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
    const pages = [];
    for (let i = 0; i < 2; i++) {
      const ctx = await b.newContext({
        locale: "tr-TR",
        permissions: ["camera", "microphone"],
      });
      await ctx.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
      const p = await ctx.newPage();
      p.setDefaultTimeout(20000);
      pages.push(p);
    }
    const [h, g] = pages;
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await g.waitForSelector("body.online");
    await h.click("#cam");
    await g.click("#cam");
    await h.waitForSelector("#people .peer video.show");
    await h.click("#more");
    await h.click("#float");
    await h.waitForFunction(
      () =>
        [
          ...(documentPictureInPicture.window?.document.querySelectorAll(
            "#tiles video.show",
          ) || []),
        ].filter((v) => v.videoWidth > 0).length === 2,
      undefined,
      { polling: 250 },
    );
    assert.equal(
      await h.evaluate(
        () =>
          documentPictureInPicture.window.document.querySelector(".peer video")
            .muted,
      ),
      true,
    );
    await h.evaluate(() =>
      documentPictureInPicture.window.document.getElementById("mic").click(),
    );
    await h.waitForSelector("#mic[aria-pressed=true]");
    await h.waitForFunction(
      () =>
        documentPictureInPicture.window.document.querySelector(
          "#mic[aria-pressed=true]",
        ),
      undefined,
      { polling: 250 },
    );
    // A notice takes a line of its own while it lasts.
    await h.waitForFunction(
      () =>
        documentPictureInPicture.window.document.querySelector("#news").hidden,
    );
    // The pictures fill the window; the buttons sit in one row below them.
    const small = h.context().pages()[1];
    for (const [width, height] of [
      [300, 420],
      [420, 240],
    ]) {
      await small.setViewportSize({ width, height });
      await small.waitForTimeout(300);
      const [tiles, tools] = await small.evaluate(() =>
        ["#tiles", ".tools"].map((s) => {
          const r = document.querySelector(s).getBoundingClientRect();
          return [r.top, r.bottom, r.width];
        }),
      );
      assert(tiles[1] - tiles[0] > height * 0.7, "pictures shrank");
      assert(tools[0] >= tiles[1] && tools[1] <= height, "buttons moved");
    }
    // Each camera shows once: the room gives its place to the film meanwhile.
    assert(await h.isHidden("#people"));
    assert(
      await h.evaluate(() => !document.querySelector(".peer audio").paused),
    );
    // Volume in the small window moves the room's own slider.
    await h.evaluate(() => {
      const range =
        documentPictureInPicture.window.document.querySelector(".peer .volume");
      range.value = 35;
      range.dispatchEvent(new Event("input"));
    });
    assert.equal(await h.inputValue("#people .peer .volume"), "35");
    assert.equal(
      await h.evaluate(() => document.querySelector(".peer audio").volume),
      0.35,
    );
    await h.click("#more");
    await h.click("#float");
    await h.waitForFunction(() => !documentPictureInPicture.window, null, {
      polling: 250,
    });
    assert(await h.isVisible("#people .peer video.show"));
    console.log("Floating window shows both cameras and works the mic");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
