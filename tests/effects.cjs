// Filters and the blurred background of the camera.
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
    const open = async (url, name, stub) => {
      const p = await (await b.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(20000);
      p.on("pageerror", (e) => console.error("page:", e.message));
      await p.addInitScript(
        (name) =>
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          ),
        name,
      );
      if (stub)
        await p.route("**/selfie_segmentation.js", (r) =>
          r.fulfill({ body: stub, contentType: "text/javascript" }),
        );
      await p.goto(url);
      return p;
    };
    // How colorful a picture is, and how sharp each half of it is.
    const measure = (p, selector) =>
      p.evaluate((selector) => {
        const v = document.querySelector(selector),
          c = document.createElement("canvas");
        c.width = 160;
        c.height = 120;
        const x = c.getContext("2d");
        x.drawImage(v, 0, 0, 160, 120);
        const d = x.getImageData(0, 0, 160, 120).data;
        let color = 0;
        const sharp = [0, 0];
        // The clock along the top edge.
        let top = 0;
        for (let i = 0; i < d.length - 4; i += 4) {
          const col = (i / 4) % 160;
          color = Math.max(color, Math.abs(d[i] - d[i + 1]));
          if (col === 79 || col === 159) continue;
          const half = col < 80 ? 0 : 1;
          if (i < 160 * 24 * 4)
            top = Math.max(top, Math.abs(d[i + 1] - d[i + 5]));
          sharp[half] = Math.max(sharp[half], Math.abs(d[i + 1] - d[i + 5]));
        }
        return { color, sharp, top };
      }, selector);
    const until = async (p, selector, ok) => {
      let m;
      for (let i = 0; i < 100; i++) {
        m = await measure(p, selector);
        if (ok(m)) return m;
        await p.waitForTimeout(100);
      }
      throw Error("never: " + ok + " " + JSON.stringify(m));
    };
    const base = process.env.BASE || "http://127.0.0.1:8374/",
      h = await open(base, "Ay"),
      url = await h.inputValue("#address"),
      g = await open(url, "Can");
    await h.waitForSelector("body.online");
    const look = async (p, value) => {
      await p.click("#more");
      await p.click("#openGear");
      await p.waitForFunction(
        () => document.querySelector("#gearView").srcObject,
      );
      await p.selectOption("#gearLook", value);
      await p.waitForTimeout(300);
      await p.click("#gear .close");
    };
    await h.click("#cam");
    await g.waitForSelector(".peer video.show");
    const plain = await until(g, ".peer video", (m) => m.color > 100);
    assert(plain.sharp[0] > 60 && plain.sharp[1] > 60 && plain.top > 60);
    // Friends see the filter, and the choice is remembered.
    await look(h, "mono");
    await until(g, ".peer video", (m) => m.color < 25 && m.sharp[0] > 40);
    await h.click("#cam");
    await h.click("#cam");
    await until(g, ".peer video", (m) => m.color < 25 && m.sharp[0] > 40);
    await look(h, "none");
    await until(g, ".peer video", (m) => m.color > 100);
    // The last of several quick choices counts.
    await h.click("#more");
    await h.click("#openGear");
    await h.evaluate(() => {
      const s = document.querySelector("#gearLook");
      for (const [i, v] of ["vivid", "none", "warm", "mono"].entries())
        setTimeout(() => {
          s.value = v;
          s.dispatchEvent(new Event("change"));
        }, i * 60);
    });
    await h.waitForTimeout(400);
    await h.click("#gear .close");
    await until(g, ".peer video", (m) => m.color < 25 && m.sharp[0] > 40);

    // The real model takes the disc in the test picture for a person; the
    // clock above it is background.
    await look(h, "blur");
    await until(g, ".peer video", (m) => m.top < 40);
    await h.waitForFunction(() => window.SelfieSegmentation);
    await h.waitForTimeout(2500);
    // A slow test machine may give up on it, but it must have started.
    assert.doesNotMatch(await h.textContent("#notice"), /açılamadı/);
    await h.close();

    // With a stand-in that finds a person on the left: sharp there only.
    const stand = (wait) => `window.SelfieSegmentation = class {
      setOptions() {} async initialize() {} async close() {}
      onResults(f) { this.f = f; }
      async send({ image }) {
        const until = performance.now() + ${wait};
        while (performance.now() < until);
        const m = document.createElement("canvas");
        m.width = 480; m.height = 360;
        m.getContext("2d").fillRect(0, 0, 240, 360);
        this.f({ segmentationMask: m, image });
      }
    };`;
    const s = await open(base, "Su", stand(0));
    await look(s, "blur");
    await s.click("#cam");
    const half = await until(
      s,
      "#self",
      (m) => m.sharp[0] > 60 && m.sharp[1] < 40,
    );
    assert(half);
    await s.close();

    // Too slow: the camera closes instead of showing the room.
    const l = await open(base, "Ot", stand(90));
    await l.evaluate(() => localStorage.setItem("tsuki-look", "blur"));
    await l.reload();
    await l.click("#cam");
    await l.waitForSelector("#notice:has-text('yetişemedi')");
    assert.equal(await l.getAttribute("#cam", "aria-pressed"), "false");
    assert.equal(await l.evaluate(() => localStorage["tsuki-look"]), "none");
    await l.click("#cam");
    await until(l, "#self", (m) => m.color > 100 && m.sharp[1] > 60);
    await l.close();

    // The model cannot be loaded: the same.
    const f = await open(base, "Al", "throw 1");
    await f.evaluate(() => localStorage.setItem("tsuki-look", "blur"));
    await f.reload();
    await f.click("#cam");
    await f.waitForSelector("#notice:has-text('açılamadı')");
    assert.equal(await f.getAttribute("#cam", "aria-pressed"), "false");
    console.log("Camera effects reach friends and never uncover the room");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
