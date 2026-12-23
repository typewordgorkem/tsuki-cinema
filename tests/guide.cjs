const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=user-gesture-required",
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
    // Two failures at once are both named and both tried again.
    await g.click("#mic");
    const refuse = (name, message) =>
      g.evaluate(
        ([name, message]) =>
          (navigator.mediaDevices.getUserMedia = async () => {
            throw new DOMException(message, name);
          }),
        [name, message],
      );
    await refuse("NotAllowedError", "Denied");
    await g.click("#mic");
    await g.click("#cam");
    await g.waitForSelector("#explain:has-text('Mikrofon ve kamera')");
    assert.match(await g.innerText("#instruction"), /Mikrofon.*Kamera/s);
    // Nothing is blocked after a passing error or an unanswered question.
    await refuse("AbortError", "x");
    await g.click("#guideAction");
    await g.waitForSelector("#explain:has-text('başlatılamadı')");
    await refuse("NotAllowedError", "Permission dismissed");
    await g.click("#guideAction");
    await g.waitForSelector("#explain:has-text('penceresi kapandı')");
    // A chosen device that is busy elsewhere gives way to the usual one.
    await g.evaluate(() => {
      delete navigator.mediaDevices.getUserMedia;
      const real = navigator.mediaDevices.getUserMedia.bind(
        navigator.mediaDevices,
      );
      navigator.mediaDevices.getUserMedia = async (c) => {
        if (c.audio?.deviceId)
          throw new DOMException("Busy", "NotReadableError");
        const stream = await real(c);
        if (c.audio) window.opened = stream.getTracks()[0];
        return stream;
      };
    });
    await g.click("#guideAction");
    for (const id of ["mic", "cam"])
      await g.waitForSelector(`#${id}[aria-pressed=true]`);
    await g.click("#more");
    await g.click("#openGear");
    await g.waitForFunction(
      () => document.querySelector("#gearMic").length > 1,
    );
    await g.evaluate(() => {
      gearMic.selectedIndex = (gearMic.selectedIndex + 1) % gearMic.length;
      gearMic.dispatchEvent(new Event("change"));
    });
    await g.waitForSelector("#gearMicNote:has-text('kullanılıyor')");
    await g.waitForSelector("#mic[aria-pressed=true]");
    await g.click("#gear .close");
    // When the microphone goes away, the usual one takes over.
    await g.evaluate(() => opened.dispatchEvent(new Event("ended")));
    await g.waitForSelector("#notice:has-text('ile devam ediyorsun')");
    // Another camera could show something unexpected, so that one stays off.
    if ((await g.getAttribute("#cam", "aria-pressed")) !== "true")
      await g.click("#cam");
    await g.waitForSelector("#cam[aria-pressed=true]");
    await g.evaluate(() =>
      document
        .querySelector("#self")
        .srcObject.getVideoTracks()[0]
        .dispatchEvent(new Event("ended")),
    );
    await g.waitForSelector("#notice:has-text('Kameranın bağlantısı')");
    await g.waitForSelector("#cam[aria-pressed=false]");
    assert.equal(await g.getAttribute("#mic", "aria-pressed"), "true");
    // A browser that keeps voices quiet at first offers one clear button.
    const q = await (await b.newContext({ locale: "tr-TR" })).newPage();
    await q.addInitScript(() =>
      localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
    );
    await q.goto(link + ").");
    // Looking at the page from here would count as touching it.
    await new Promise((r) => setTimeout(r, 7000));
    assert(await q.isVisible("#hear"));
    await q.click("#hear");
    assert(await q.isHidden("#hear"));
    await q.waitForFunction(() =>
      [...document.querySelectorAll(".peer audio")].every((a) => !a.paused),
    );
    // The same room in a second tab takes over the seat of the first.
    const twin = await q.context().newPage();
    await twin.goto(link);
    await q.waitForSelector("#end[open]:has-text('başka bir sekmede')");
    await twin.waitForSelector("body.online");
    // Leaving by mistake has a way back.
    await twin.click("#exit");
    await twin.click("#rejoin");
    await twin.waitForSelector("body.online");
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
