const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    args: [
      "--autoplay-policy=no-user-gesture-required",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
    ],
  });
  try {
    const h = await b.newPage({ locale: "tr-TR" }),
      g = await b.newPage({ locale: "tr-TR" });
    for (const p of [h, g])
      await p.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
    await h.addInitScript(() => {
      navigator.mediaDevices.getDisplayMedia = async () => {
        const c = document.createElement("canvas");
        c.height =
          Number(new URLSearchParams(location.search).get("height")) || 1080;
        c.width = (c.height * 16) / 9;
        const ctx = c.getContext("2d", { alpha: false });
        const stream = c.captureStream(60);
        function frame(t) {
          ctx.fillStyle = "#222";
          ctx.fillRect(0, 0, 1920, 1080);
          ctx.fillStyle = "#ffbbaa";
          ctx.fillRect(t % 1800, 100, 120, 880);
          if (stream.active) requestAnimationFrame(frame);
        }
        frame(0);
        return stream;
      };
    });
    await h.goto(
      (process.env.BASE || "http://127.0.0.1:8374/") +
        "?height=" +
        (process.env.HEIGHT || 1080),
    );
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await h.waitForSelector("body.online");
    await h.click("#cast");
    await h.locator("#castOptions").evaluate((d) => (d.open = true));
    if (process.env.HEIGHT)
      await h.selectOption("#quality", process.env.HEIGHT + "-60");
    await h.selectOption("#sound", "none");
    await h.click("#display");
    await g.waitForFunction(
      () => document.getElementById("film").videoWidth > 0,
    );
    await g.waitForTimeout(3200);
    console.log(
      await g.evaluate(async () => {
        const v = document.getElementById("film");
        const frames = () => v.getVideoPlaybackQuality().totalVideoFrames;
        const t = performance.now(),
          n = frames();
        await new Promise((r) => setTimeout(r, 6000));
        return {
          width: v.videoWidth,
          height: v.videoHeight,
          receivedFPS:
            Math.round(((frames() - n) * 10000) / (performance.now() - t)) / 10,
        };
      }),
    );
    const dimensions = await g
      .locator("#film")
      .evaluate((v) => [v.videoWidth, v.videoHeight]);
    const height = Number(process.env.HEIGHT || 1080);
    require("node:assert/strict").deepEqual(dimensions, [
      (height * 16) / 9,
      height,
    ]);
    console.log(await h.innerText("#stats"));
  } finally {
    await b.close();
  }
})();
