// Things that go wrong on an ordinary evening: long subtitles, quick typing,
// a film that ends for everyone, files that cannot play, a host who leaves.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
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
    const movie = fs.readFileSync(process.env.MOVIE),
      base = process.env.BASE || "http://127.0.0.1:8374/";
    const open = async (url, name) => {
      const p = await (await b.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(9000);
      p.on("pageerror", (e) => {
        if (e.message !== "Invalid invitation") throw e;
      });
      if (name)
        await p.addInitScript(
          (name) =>
            localStorage.setItem(
              "tsuki-profile",
              JSON.stringify({ name, avatar: 1 }),
            ),
          name,
        );
      await p.route("https://video.example/**", (r) => {
        const from = Number(
          r
            .request()
            .headers()
            .range?.match(/bytes=(\d+)/)?.[1] || 0,
        );
        return r.fulfill({
          status: 206,
          headers: {
            "accept-ranges": "bytes",
            "content-range": `bytes ${from}-${movie.length - 1}/${movie.length}`,
          },
          body: movie.subarray(from),
          contentType: "video/webm",
        });
      });
      await p.goto(url);
      return p;
    };
    const h = await open(base, "Ev"),
      url = await h.inputValue("#address");
    const g = await open(url, "Ada"),
      late = await open(url);
    const online = (p, n) =>
      p.waitForSelector(`body.online[data-people="${n}"]`);
    for (const p of [h, g, late]) await online(p, 3);

    // The invitation is not left where embedded players can read it.
    assert(
      !(await g.evaluate(() => location.href + document.URL)).includes("#"),
    );
    await g.reload();
    await online(g, 3);

    // Dismissing the join dialog drops its microphone and camera choices.
    await late.click("#joinMic");
    await late.click("#joinCam");
    await late.keyboard.press("Escape");
    await late.click("#more");
    await late.click("#editProfile");
    await late.fill("#nick", "Can");
    await late.click("#saveProfile");
    await late.waitForTimeout(700);
    assert.notEqual(await late.getAttribute("#mic", "aria-pressed"), "true");
    assert.notEqual(await late.getAttribute("#cam", "aria-pressed"), "true");
    console.log("Invitation hidden, dismissed choices stay off");

    // Messages typed quickly all arrive and the newest is in view.
    await h.click("#talk");
    for (let i = 0; i < 9; i++) {
      await h.fill("#chatText", "mesaj " + i + " " + "uzun ".repeat(20));
      await h.press("#chatText", "Enter");
    }
    await g.waitForSelector("#unread:has-text('9')");
    await g.click("#talk");
    await g.waitForTimeout(200);
    assert.equal(await g.locator("#messages li").count(), 9);
    assert(
      await g.evaluate(() => {
        const m = document.querySelector("#messages");
        return m.scrollHeight - m.scrollTop - m.clientHeight < 4;
      }),
    );
    await g.click("#chatText");
    await g.click("#chatForm .accent");
    assert.equal(await g.evaluate(() => document.activeElement.id), "chatText");
    await g.click("#chat h2");
    await g.keyboard.press("Escape");
    assert.equal(await g.isVisible("#chat"), false);
    await h.click("#chatClose");
    console.log("Quick messages arrive");

    // A file that cannot play leaves the film alone.
    await h.setInputFiles("#file", process.env.MOVIE);
    for (const p of [g, late])
      await p.waitForFunction(() => document.querySelector("#film").videoWidth);
    await h.setInputFiles("#file", {
      name: "film.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("not a film"),
    });
    await h.waitForSelector("#notice:has-text('Video açılamadı')");
    assert(await h.evaluate(() => document.querySelector("#film").videoWidth));

    // Subtitles larger than one network message, in the old Turkish encoding.
    const line = "Çağrı, şu ışığı söndür",
      old = { Ç: 199, ç: 231, ğ: 240, ı: 253, ş: 254, ö: 246, ü: 252 };
    let srt = "";
    for (let i = 0; i < 1500; i++)
      srt += `${i + 1}\n00:${String((i / 60) | 0).padStart(2, "0")}:${String(i % 60).padStart(2, "0")},000 --> 00:59:00,000\n${line}\n\n`;
    await h.setInputFiles("#subsFile", {
      name: "film.srt",
      mimeType: "text/plain",
      buffer: Buffer.from([...srt].map((c) => old[c] ?? c.charCodeAt(0))),
    });
    for (const p of [h, g, late])
      await p.waitForSelector(`#caption:has-text("${line}")`);
    await online(h, 3);
    console.log("Long subtitles reach everyone");

    // The end screen comes up for everyone and any of them can restart.
    await h.evaluate(() => (document.querySelector("#film").currentTime = 1e3));
    for (const p of [h, g, late])
      await p.waitForSelector("#ended:not([hidden])");
    await g.click("#again");
    for (const p of [h, g, late])
      await p.waitForSelector("#ended", { state: "hidden" });
    await h.waitForFunction(() => {
      const film = document.querySelector("#film");
      return !film.paused && film.currentTime < 10;
    });
    // The host can end a guest's share.
    await h.click("#stop");
    await g.setInputFiles("#file", process.env.MOVIE);
    await h.waitForFunction(() => document.querySelector("#film").videoWidth);
    await h.click("#stop");
    for (const p of [h, g, late])
      await p.waitForSelector("#welcome:not([hidden])");
    console.log("End screen, restart and the host's stop button");

    // The next film starts by itself, whoever reaches the end first.
    for (let i = 0; i < 4; i++) {
      await h.click("#change");
      await h.fill("#url", `https://video.example/a${i}.webm`);
      await h.press("#url", "Enter");
      await g.waitForFunction(() => document.querySelector("#film").videoWidth);
      await h.click("#change");
      await h.fill("#url", `https://video.example/b${i}.webm`);
      await h.click("#enqueue");
      await h.click("#picker .close");
      await (i % 2 ? g : h).evaluate(async () => {
        const film = document.querySelector("#film");
        film.currentTime = film.duration - 2;
        await film.play();
      });
      for (const p of [h, g, late])
        await p.waitForFunction(
          (i) => document.querySelector("#film").src.endsWith(`b${i}.webm`),
          i,
        );
    }
    console.log("Queue moved on four times");

    // Leaving asks the host first, then tells the guests.
    await h.click("#exit");
    assert.equal(await h.evaluate(() => document.activeElement.id), "kickNo");
    await h.click("#kickNo");
    await online(h, 3);
    await h.click("#exit");
    await h.click("#kickYes");
    for (const p of [g, late])
      await p.waitForSelector("#end[open]:has-text('Ev sahibi odayı kapattı')");
    // A broken link says so and offers a way on.
    await g.goto(base + "?x#abc");
    await g.click("#restart");
    // An invitation pasted into an open tab opens that room.
    const next = await open(base, "Yeni");
    const address = await next.inputValue("#address");
    await g.waitForSelector("#welcome:not([hidden])");
    await g.evaluate((hash) => (location.hash = hash), address.split("#")[1]);
    await online(next, 2);
    console.log("Closed room, broken link and pasted invitation passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
