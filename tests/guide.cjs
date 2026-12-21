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
    await h.waitForSelector("#guideAction");
    assert.match(await h.innerText("#progress"), /Ev sahibi/);
    assert.equal(await h.innerText("#instruction"), "Odan hazır");
    await h.click("#guideAction");
    const link = await h.inputValue("#address");
    await h.click("#share .close");
    await g.goto(link);
    await g.waitForSelector("body.online");
    // Once someone joined, the host is asked about the microphone next.
    await h.waitForFunction(
      () =>
        document.getElementById("instruction").textContent ===
        "Konuşmak ister misin?",
    );
    // A guest starts with the microphone, not with platform setup.
    assert.match(await g.innerText("#progress"), /Davetli/);
    assert.equal(await g.innerText("#instruction"), "Konuşmak ister misin?");
    await g.evaluate(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("Denied", "NotAllowedError");
      };
    });
    await g.click("#guideAction");
    await g.waitForFunction(() =>
      document.getElementById("explain").textContent.includes("Site ayarları"),
    );
    await g.evaluate(() => {
      delete navigator.mediaDevices.getUserMedia;
    });
    await g.click("#guideAction");
    await g.waitForFunction(
      () =>
        document.getElementById("mic").getAttribute("aria-pressed") === "true",
    );
    // The microphone is on, so the camera comes next; skipping it sticks.
    await g.waitForFunction(
      () =>
        document.getElementById("instruction").textContent ===
        "Kameranı ayarla",
    );
    await g.click("#mic");
    assert.equal(await g.innerText("#instruction"), "Kameranı ayarla");
    await g.click("#forward");
    await g.waitForFunction(
      () =>
        document.getElementById("instruction").textContent === "Odaya katıldın",
    );
    await g.click("#skip");
    assert(await g.isHidden("#guide"));
    // Help is one click away and can bring the guide back.
    await g.click("#info");
    assert(await g.isVisible("#helpBox"));
    await g.click("#restartGuide");
    assert(await g.isVisible("#guide"));
    // A browser that already allows both devices is never asked again.
    const c = await b.newContext({
      locale: "tr-TR",
      permissions: ["microphone", "camera"],
    });
    await c.addInitScript(() =>
      localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
    );
    const k = await c.newPage();
    await k.goto(link);
    await k.waitForSelector("body.online");
    await k.waitForFunction(
      () =>
        document.getElementById("instruction").textContent === "Odaya katıldın",
    );
    console.log(
      "Live guide, permissions, denied microphone, help and retry passed",
    );
  } finally {
    await b.close();
  }
})();
