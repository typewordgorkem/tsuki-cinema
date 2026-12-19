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
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.waitForSelector("#guideAction");
    assert.match(await h.innerText("#progress"), /Ev sahibi/);
    await h.click("#guideAction");
    const link = await h.inputValue("#address");
    await h.click("#share .close");
    await g.goto(link);
    await g.waitForSelector("body.online");
    assert.match(await g.innerText("#progress"), /Davetli/);
    await g.click("#forward");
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
    await g.click("#skip");
    assert(await g.isHidden("#guide"));
    await g.click("#helpGuide");
    assert(await g.isVisible("#guide"));
    console.log(
      "Host and guest onboarding, denied microphone and retry passed",
    );
  } finally {
    await b.close();
  }
})();
