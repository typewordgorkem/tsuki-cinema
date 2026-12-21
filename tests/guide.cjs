const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
    ],
  });
  try {
    const h = await b.newPage({ locale: "tr-TR" }),
      g = await b.newPage({ locale: "tr-TR" });
    for (const p of [h, g])
      await p.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
    for (const p of [h, g]) {
      p.on("pageerror", (e) => {
        throw e;
      });
      p.setDefaultTimeout(15000);
    }
    const base = process.env.BASE || "http://127.0.0.1:8374/";
    await h.goto(base);
    // Alone, the host is told to invite; with company, to pick a film.
    await h.waitForSelector("#friends.accent");
    assert.match(await h.innerText("#lead"), /davet bağlantısını/);
    await h.click("#friends");
    const link = await h.inputValue("#address");
    await h.click("#share .close");
    // A newcomer chooses the microphone before joining, and it stays off
    // until they press Join.
    const c = await b.newContext({ locale: "tr-TR" });
    const k = await c.newPage();
    await k.goto(link);
    await k.click("#joinMic");
    assert.equal(await k.innerText("#joinMic"), "Mikrofon açık");
    assert.equal(await k.getAttribute("#mic", "aria-pressed"), null);
    await k.click("#saveProfile");
    await k.waitForSelector("#mic[aria-pressed=true]");
    assert.notEqual(await k.getAttribute("#cam", "aria-pressed"), "true");
    await k.waitForSelector("body.online");
    // Reloading keeps the microphone on and explains the empty chat.
    await k.reload();
    await k.waitForSelector("#mic[aria-pressed=true]");
    await k.waitForSelector("#notice:has-text('yeniden açıldı')");
    await k.click("#talk");
    assert.match(await k.innerText("#chatEmpty"), /yenilendiği/);
    await h.waitForSelector("#choose.accent");
    assert(await h.isHidden("#friends"));
    await g.goto(link);
    await g.waitForSelector("body.online");
    assert(await g.isHidden("#guide"));
    // A blocked microphone is explained, and Try again works.
    await g.evaluate(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("Denied", "NotAllowedError");
      };
    });
    await g.click("#mic");
    await g.waitForFunction(() =>
      document.getElementById("explain").textContent.includes("Site ayarları"),
    );
    await g.evaluate(() => {
      delete navigator.mediaDevices.getUserMedia;
    });
    await g.click("#guideAction");
    await g.waitForSelector("#mic[aria-pressed=true]");
    assert(await g.isHidden("#guide"));
    await g.click("#more");
    await g.click("#helpGuide");
    assert(await g.isVisible("#helpBox"));
    console.log(
      "Next step, join choices, reload, denied microphone and help passed",
    );
  } finally {
    await b.close();
  }
})();
