// Measures glass-to-glass delay of a screen share: the host paints the clock
// into every frame as a barcode and the guest reads it back from the video.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const height = Number(process.env.HEIGHT || 1080);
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
    const ctx = await b.newContext({ locale: "tr-TR" });
    await ctx.addInitScript(() =>
      localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
    );
    await ctx.addInitScript(() => {
      navigator.mediaDevices.getDisplayMedia = async () => {
        const c = document.createElement("canvas");
        c.width = 1920;
        c.height = 1080;
        const g = c.getContext("2d");
        let n = 0;
        (function paint() {
          // Moving detail keeps the encoder busy like a game would.
          n++;
          for (let i = 0; i < 24; i++) {
            g.fillStyle = `hsl(${(n * 3 + i * 15) % 360} 70% 50%)`;
            g.fillRect((n * 9 + i * 80) % 1920, 200 + i * 35, 300, 35);
          }
          const t = Date.now() & 0xffffff;
          for (let i = 0; i < 24; i++) {
            g.fillStyle = (t >> i) & 1 ? "#fff" : "#000";
            g.fillRect(i * 80, 0, 80, 120);
          }
          requestAnimationFrame(paint);
        })();
        return c.captureStream(60);
      };
    });
    const open = async (url) => {
      const p = await ctx.newPage();
      p.setDefaultTimeout(30000);
      await p.goto(url);
      return p;
    };
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    const g = await open(url);
    await g.waitForSelector("body.online");
    await h.click("#cast");
    await h.locator("#castOptions").evaluate((d) => (d.open = true));
    await h.selectOption("#quality", height + "-60");
    if (process.env.CODEC) {
      await h.selectOption("#codec", process.env.CODEC);
    }
    await h.click("#display");
    await g.waitForFunction(
      () => document.querySelector("#film").videoWidth > 0,
    );
    await g.waitForTimeout(4000);
    const result = await g.evaluate(
      () =>
        new Promise((done) => {
          const v = document.querySelector("#film"),
            c = new OffscreenCanvas(24, 1),
            x = c.getContext("2d", { willReadFrequently: true });
          const delays = [];
          const end = performance.now() + 6000;
          (function frame() {
            x.drawImage(
              v,
              0,
              0,
              v.videoWidth,
              v.videoHeight * (60 / 1080),
              0,
              0,
              24,
              1,
            );
            const px = x.getImageData(0, 0, 24, 1).data;
            let t = 0;
            for (let i = 0; i < 24; i++) if (px[i * 4] > 127) t |= 1 << i;
            const d = ((Date.now() & 0xffffff) - t + 0x1000000) % 0x1000000;
            if (d < 5000) delays.push(d);
            // Slow virtual GPUs can need a longer window for the same sample size.
            if (
              performance.now() < end ||
              (delays.length <= 30 && performance.now() < end + 9000)
            )
              v.requestVideoFrameCallback(frame);
            else {
              delays.sort((a, b) => a - b);
              done({
                frames: delays.length,
                median: delays[delays.length >> 1],
                p95: delays[Math.floor(delays.length * 0.95)],
              });
            }
          })();
        }),
    );
    await h.waitForFunction(() =>
      /FPS · /.test(document.querySelector("#stats").title),
    );
    const codec = await h.getAttribute("#stats", "title");
    console.log(
      `${height}p60 ${process.env.CODEC || "auto"} ${codec}: median ${result.median} ms, p95 ${result.p95} ms over ${result.frames} frames`,
    );
    assert.ok(result.frames > 30, "too few frames");
    assert.ok(
      result.median < Number(process.env.LIMIT || 250),
      "delay too high",
    );
  } finally {
    await b.close();
  }
})();
