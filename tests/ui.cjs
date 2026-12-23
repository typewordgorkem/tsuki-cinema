const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch(
    process.env.WEBKIT
      ? {}
      : {
          args: [
            "--allow-loopback-in-peer-connection",
            "--disable-features=WebRtcHideLocalIpsWithMdns",
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
          ],
        },
  );
  try {
    const options = process.env.WEBKIT
        ? { permissions: ["camera", "microphone"], locale: "tr-TR" }
        : { locale: "tr-TR" },
      h = await (await browser.newContext(options)).newPage(),
      g = await (await browser.newContext(options)).newPage();
    await h.addInitScript(() =>
      localStorage.setItem("tsuki-profile", '{"name":"Ay","avatar":0}'),
    );
    const errors = [];
    for (const p of [h, g]) {
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(45000);
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 150));
      });
    }
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    await g.goto(url);
    // First visit asks for a nickname before anything else.
    await g.waitForSelector("#profile[open]");
    await h.waitForSelector("body.online");
    await h.waitForTimeout(600);
    assert.equal(await h.innerText(".peer .name"), "Davetli");
    assert(!(await h.innerText("#notice")).includes("katıldı"));
    await g.fill("#nick", "  Yıldız\u202e  ");
    await g.click("#faces [data-face='5']");
    await g.click("#saveProfile");
    assert.equal(await g.innerText("#ownName"), "Yıldız · sen");
    await h.waitForFunction(
      () => document.querySelector("#notice").innerText === "Yıldız katıldı",
    );
    if (process.env.WEBKIT) {
      for (const p of [h, g]) {
        console.log(
          "WebKit RTC",
          await p.evaluate(() => [
            typeof RTCPeerConnection,
            document.querySelector("#status").innerText,
          ]),
        );
        await p.click("#mic");
        await p.waitForTimeout(300);
        console.log(
          "Media",
          await p.locator("#mic").getAttribute("aria-pressed"),
          await p.locator("#notice").textContent(),
        );
      }
    }
    try {
      await Promise.all([h, g].map((p) => p.waitForSelector("body.online")));
    } catch (e) {
      for (const p of [h, g])
        console.log("Room status", await p.innerText("#status"));
      console.log(errors);
      throw e;
    }
    await h.waitForFunction(
      () => document.querySelector(".peer .name")?.innerText === "Yıldız",
    );
    assert.equal(await h.innerText(".peer .avatar"), "🦄");
    assert.equal(await h.innerText("#ownName"), "Ay · sen");
    await h.click("#ownEdit");
    await h.fill("#nick", "Ay ışığı");
    await h.setInputFiles("#photoFile", {
      name: "ay.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
      ),
    });
    await h.waitForSelector("#preview img");
    await h.click("#saveProfile");
    await g.waitForFunction(
      () =>
        document.querySelector(".peer .name")?.innerText === "Ay ışığı" &&
        document
          .querySelector(".peer .avatar img")
          ?.src.startsWith("data:image/jpeg;base64,"),
    );
    await g.click("#react");
    await g.click("#reactions button:nth-child(2)");
    await h.waitForFunction(() =>
      [...document.querySelectorAll(".float")].some(
        (f) => f.innerText.includes("😂") && f.innerText.includes("Yıldız"),
      ),
    );
    assert.match(await g.innerText(".float"), /Sen/);
    if (process.env.SHOTS)
      await h.screenshot({ path: process.env.SHOTS + "emote.png" });
    for (let i = 0; i < 40; i++)
      await g.click("#reactions button:nth-child(1)", { noWaitAfter: true });
    assert(
      (await h.locator(".float").count()) <= 24,
      "floating reactions stay bounded",
    );
    await g.keyboard.press("Escape");
    await h.waitForFunction(() => !document.querySelector(".float"), null, {
      timeout: 8000,
    });
    // Count chimes the host plays for incoming messages.
    await h.evaluate(() => {
      window.chimes = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...a) {
        window.chimes++;
        return start.apply(this, a);
      };
    });
    await g.click("#talk");
    await g.fill("#chatText", "<b>merhaba</b> 🍿");
    await g.press("#chatText", "Enter");
    await h.waitForSelector("#unread:not([hidden])");
    assert.equal(await h.innerText("#unread"), "1");
    assert.equal(await h.evaluate(() => window.chimes), 2);
    assert(await h.locator("#talk.ping").count());
    await h.click("#talk");
    assert.equal(await h.innerText("#messages .sender strong"), "Yıldız");
    assert.equal(await h.innerText("#messages .body"), "<b>merhaba</b> 🍿");
    assert.equal(await h.locator("#messages b").count(), 0);
    assert(await h.locator("#unread").isHidden());
    if (process.env.SHOTS)
      await h.screenshot({ path: process.env.SHOTS + "chat.png" });
    await h.click("#chatClose");
    await g.click("#chatClose");
    // The language switch relabels static text and is remembered.
    assert.equal(await h.innerText("#lang"), "EN");
    assert.equal(await h.innerText("#change"), "Film seç");
    await h.click("#lang");
    assert.equal(await h.innerText("#change"), "Choose a film");
    assert.equal(await h.innerText("#lang"), "TR");
    assert.equal(await h.evaluate(() => localStorage["tsuki-lang"]), "en");
    assert.equal(await h.evaluate(() => document.documentElement.lang), "en");
    await h.click("#lang");
    assert.equal(await h.innerText("#change"), "Film seç");
    assert.equal(await h.evaluate(() => localStorage["tsuki-lang"]), "tr");
    // The theme switch flips the palette and is remembered.
    const light = () =>
      h.evaluate(() => document.documentElement.classList.contains("light"));
    const before = await light();
    await h.click("#theme");
    assert.equal(await light(), !before);
    assert.equal(
      await h.evaluate(() => localStorage["tsuki-theme"]),
      before ? "dark" : "light",
    );
    await h.click("#theme");
    // Without a choice the page follows the system, also while it is open.
    await g.emulateMedia({ colorScheme: "light" });
    await g.waitForSelector("html.light");
    await g.emulateMedia({ colorScheme: "dark" });
    await g.waitForSelector("html:not(.light)");
    for (const [width, height] of [
      [1350, 820],
      [320, 668],
      [390, 844],
      [600, 900],
      [844, 390],
    ]) {
      await h.setViewportSize({ width, height });
      assert(await h.evaluate(() => document.body.scrollWidth <= innerWidth));
      assert(
        await h.evaluate(() => {
          const nav = document.querySelector("nav");
          return nav.scrollWidth <= nav.clientWidth;
        }),
        "Controls clipped at " + width,
      );
      if (process.env.SHOTS)
        await h.screenshot({ path: process.env.SHOTS + width + ".png" });
    }
    if (!process.env.WEBKIT) {
      for (const p of [h, g]) {
        await p.click("#cam");
        await p.click("#mic");
      }
      for (const p of [h, g])
        await p.waitForFunction(
          () => document.querySelector(".peer video").videoWidth > 0,
        );
      // An open device stays marked in both themes, also under the pointer.
      for (let i = 0; i < 2; i++) {
        await h.click("#theme");
        await h.hover("#mic");
        await h.waitForTimeout(250);
        assert.equal(
          await h.evaluate(
            () =>
              getComputedStyle(document.querySelector("#mic")).backgroundColor,
          ),
          "rgb(255, 224, 216)",
        );
      }
      // White-on-dark controls over the film stay readable in light theme.
      await h.evaluate(() => document.documentElement.classList.add("light"));
      for (const id of ["later", "addSound", "deny"])
        assert.equal(
          await h.evaluate(
            (id) =>
              getComputedStyle(document.getElementById(id)).backgroundColor,
            id,
          ),
          "rgb(47, 48, 61)",
          id,
        );
      await g.click("#cam");
      await h.waitForSelector(".peer video.show", { state: "detached" });
      // A picture the browser stopped meanwhile runs again with the camera.
      await h.evaluate(() => document.querySelector(".peer video").pause());
      await g.click("#cam");
      await h.waitForSelector(".peer video.show");
      await h.waitForFunction(
        () => !document.querySelector(".peer video").paused,
        null,
        { timeout: 5000 },
      );
    }
    await g.click("#exit");
    await h.waitForSelector("body.online", { state: "detached" });
    assert.deepEqual(errors, []);
    console.log("Invite, responsive layout and exit passed");
  } finally {
    await browser.close();
  }
})();
