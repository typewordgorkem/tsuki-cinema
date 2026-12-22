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
      p.setDefaultTimeout(16000);
    }
    await h.addInitScript(() => {
      const devices = navigator.mediaDevices;
      devices.getDisplayMedia = async (o) => {
        window.requested = o;
        return (window.display = await devices.getUserMedia({
          video: { width: 640, height: 360 },
          audio: true,
        }));
      };
    });
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await h.waitForSelector("body.online");
    await h.click("#mic");
    await h.click("#cam");
    await h.click("#cast");
    await h.locator("#castOptions").evaluate((d) => (d.open = true));
    await h.click("#display");
    await g.waitForFunction(() =>
      [".peer video", "#film"].every((id) => {
        const v = document.querySelector(id);
        return (
          v.videoWidth > 0 &&
          v.currentTime > 0 &&
          (id === "#film" ? v : document.querySelector(".peer audio")).srcObject
            .getAudioTracks()
            .some((t) => !t.muted)
        );
      }),
    );
    assert(
      await h.evaluate(
        () =>
          window.requested.video.width.ideal === 1920 &&
          window.requested.video.height.ideal === 1080 &&
          window.requested.video.frameRate.ideal === 60 &&
          window.requested.audio,
      ),
    );
    await h.waitForFunction(() =>
      document.getElementById("stats").title.includes("FPS"),
    );
    console.log(await h.innerText("#stats"));
    await h.click("#stop");
    await g.waitForSelector("#welcome");
    assert(
      await h.evaluate(() =>
        window.display.getTracks().every((t) => t.readyState === "ended"),
      ),
    );
    await h.click("#cast");
    await h.locator("#castOptions").evaluate((d) => (d.open = true));
    await h.evaluate(() => {
      navigator.mediaDevices.getDisplayMedia = () =>
        navigator.mediaDevices.getUserMedia({ video: true });
    });
    await h.click("#display");
    await h.click("#addSound");
    await h.click("#inputs");
    await h.selectOption("#soundInput", { index: 1 });
    await h.click("#attachSound");
    await g.waitForFunction(() =>
      document
        .querySelector("#film")
        .srcObject?.getAudioTracks()
        .some((t) => !t.muted),
    );
    await h.waitForFunction(() =>
      document.querySelector("#stats").innerText.includes("Ses açık"),
    );
    await h.click("#stop");
    await g.waitForSelector("#welcome");
    await h.click("#cast");
    await h.locator("#castOptions").evaluate((d) => (d.open = true));
    await h.click("#devices");
    await h.waitForSelector("#obsStart");
    await h.selectOption("#sound", { index: 2 });
    await h.click("#obsStart");
    await g.waitForFunction(() => {
      const v = document.getElementById("film");
      return v.videoWidth > 0 && v.currentTime > 0;
    });
    // The share waits for a guest who left or is reloading the page.
    await g.click("#exit");
    await h.waitForSelector("body:not(.online)");
    await h.waitForTimeout(500);
    assert(await h.locator("#welcome").isHidden());
    console.log(
      "Dual video and audio, capture release, alternate input and disconnect passed",
    );
  } finally {
    await b.close();
  }
})();
