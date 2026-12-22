// The room fills the window at every size: no idle margins, nothing cut off.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const sizes = [
  [3840, 2160],
  [3440, 1440],
  [2560, 1300],
  [1920, 940],
  [1366, 768],
  [1024, 768],
  [1080, 1920],
  [820, 1180],
  [844, 390],
  [390, 844],
  [320, 568],
];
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
    const open = async (url, name) => {
      const p = await (await b.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(15000);
      await p.addInitScript(
        (name) =>
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          ),
        name,
      );
      await p.goto(url);
      return p;
    };
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/", "Ay");
    const check = async (state) => {
      for (const [width, height] of sizes) {
        await h.setViewportSize({ width, height });
        await h.waitForTimeout(120);
        const r = await h.evaluate(() => {
          const box = (s) => document.querySelector(s).getBoundingClientRect(),
            page = document.documentElement,
            nav = box("nav"),
            stage = box("#stage"),
            dock = box("#dock");
          return {
            margins: Math.max(stage.left, innerWidth - nav.right),
            below: innerHeight - nav.bottom,
            scrolls:
              page.scrollWidth > innerWidth || page.scrollHeight > innerHeight,
            bar: Math.abs(nav.left - stage.left),
            hole: nav.top - Math.max(stage.bottom, dock.bottom),
            dock: dock.width,
            outside: [...document.querySelectorAll("button, h1, .tile label")]
              .filter((e) => e.checkVisibility())
              .filter((e) => {
                const { left, right } = e.getBoundingClientRect();
                return left < -1 || right > innerWidth + 1;
              })
              .map((e) => e.id || e.className || e.tagName),
          };
        });
        const at = state + " " + width + "x" + height + " " + JSON.stringify(r);
        assert(r.margins <= 41, "empty margins: " + at);
        assert(r.below >= 0 && r.below <= 24, "toolbar place: " + at);
        assert(!r.scrolls, "page scrolls: " + at);
        assert(r.bar < 2 && r.hole <= 16, "gap around the film: " + at);
        assert(r.dock === 0 || r.dock >= 190, "narrow people: " + at);
        assert.deepEqual(r.outside, [], at);
      }
      await h.setViewportSize({ width: 1366, height: 768 });
    };
    await h.waitForFunction(() => document.querySelector("#friends"));
    await check("empty");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    const g = await open(url, "Yıldız");
    await h.waitForSelector("body.online");
    await h.click("#cam");
    await g.click("#cam");
    await h.waitForSelector(".peer video.show");
    await check("cameras");
    await h.click("#talk");
    await check("chat");
    await h.click("#talk");
    await h.click("#change");
    await h
      .locator("dialog[open] input[type=file]")
      .first()
      .setInputFiles({
        name: "film.webm",
        mimeType: "video/webm",
        buffer: fs.readFileSync(process.env.MOVIE),
      });
    await h.waitForSelector("#welcome", { state: "hidden" });
    await check("film");
    await h.click("#talk");
    await check("film and chat");
    await h.click("#talk");
    await h.click("#more");
    await h.click("#participants");
    await check("people beside the film");
    console.log("The room fills every window size");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
