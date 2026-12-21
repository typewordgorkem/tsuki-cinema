const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  express = require("express");
(async () => {
  const server = express().use(express.static("_site")).listen(0, "127.0.0.1");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ colorScheme: "dark" });
    page.setDefaultTimeout(6000);
    const base =
      process.env.DEMO || "http://127.0.0.1:" + server.address().port + "/";
    const failures = [];
    page.on("request", (r) => {
      if (
        !r.url().startsWith(base) ||
        /signal|peerjs|app\.mjs|mode\.mjs/.test(r.url())
      )
        failures.push(r.resourceType());
    });
    page.on("pageerror", (e) => failures.push(e.message));
    await page.addInitScript(() => {
      window.calls = 0;
      navigator.mediaDevices.getUserMedia =
        navigator.mediaDevices.getDisplayMedia =
        window.RTCPeerConnection =
        window.WebSocket =
          function () {
            window.calls++;
            throw Error("live API");
          };
    });
    await page.goto(base + "#sample");
    await page.waitForSelector("body.online");
    for (const id of ["invite", "mic", "cam", "cast"])
      assert(!(await page.isVisible("#" + id)));
    for (const scene of ["day.svg", "harbor.svg"]) {
      await page.click("#theme");
      const background = await page
        .locator("#welcome")
        .evaluate((el) => getComputedStyle(el).backgroundImage);
      assert(background.includes(scene), background);
      await page.evaluate(async (name) => {
        const image = new Image();
        image.src = "web/" + name;
        await image.decode();
      }, scene);
    }
    await page.click("#choose");
    await page.click(".demoRow:nth-of-type(2) button:last-child");
    await page.click(".demoRow button");
    await page.waitForFunction(
      () => document.querySelector("#film").currentTime > 0,
    );
    const width = async () =>
      (await page.locator("#stage").boundingBox()).width;
    const full = await width();
    await page.focus("#moveTiles");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#dock").getAttribute("data-corner"), "1");
    await page.fill("#tileSize", "240");
    assert.equal((await page.locator("#dock").boundingBox()).width, 240);
    await page.click("#more");
    await page.click("#participants");
    assert((await width()) < full);
    await page.click("#more");
    await page.click("#participants");
    assert.equal(await width(), full);
    await page.click("#talk");
    assert((await width()) < full);
    await page.fill("#chatText", "sample");
    await page.press("#chatText", "Enter");
    await page.waitForSelector("#messages li");
    assert.equal(await page.evaluate(() => window.calls), 0);
    assert.deepEqual(failures, []);
    console.log("Isolated demo playback, queue and chat passed");
  } finally {
    await browser.close();
    server.close();
  }
})();
