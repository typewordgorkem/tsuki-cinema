// Being together: who talks, what plays next, how fast, and the way back in.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  // The browser's own test tone is a short beep, so speak in syllables.
  const rate = 48000,
    n = rate * 4,
    wav = Buffer.alloc(44 + n * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = i / rate,
      pitch = 140 + 40 * Math.sin(s * 5);
    let v = 0;
    for (let k = 1; k < 12; k++) v += Math.sin(2 * Math.PI * pitch * k * s) / k;
    wav.writeInt16LE(
      Math.round(v * 9000 * Math.max(0, Math.sin(s * 14)) ** 0.5),
      44 + i * 2,
    );
  }
  const dir = fs.mkdtempSync(require("node:os").tmpdir() + "/tsuki-"),
    voice = dir + "/voice.wav";
  fs.writeFileSync(voice, wav);
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-device-for-media-stream",
      "--use-file-for-fake-audio-capture=" + voice,
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const movie = fs.readFileSync(process.env.MOVIE),
      base = process.env.BASE || "http://127.0.0.1:8374/";
    const open = async (url, name, size) => {
      const ctx = await b.newContext({ locale: "tr-TR", viewport: size });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => {
        throw e;
      });
      await p.addInitScript((name) => {
        if (name)
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          );
        navigator.share = async (data) => void (window.sent = data);
        const real = navigator.mediaDevices.getUserMedia.bind(
          navigator.mediaDevices,
        );
        window.opened = [];
        navigator.mediaDevices.getUserMedia = async (c) => {
          const s = await real(c);
          window.opened.push(...s.getTracks());
          return s;
        };
      }, name);
      await ctx.route("https://video.example/**", (r) => {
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
    const shot = async (p, name) =>
      process.env.SHOTS &&
      p.screenshot({ path: process.env.SHOTS + name + ".png" });
    const h = await open(base, "Ev", { width: 1280, height: 760 }),
      url = await h.inputValue("#address"),
      g = await open(url, "Ada", { width: 1280, height: 760 });
    const online = (p, n) =>
      p.waitForSelector(`body.online[data-people="${n}"]`);
    await Promise.all([h, g].map((p) => online(p, 2)));

    // Devices can be tried before anyone sees or hears them.
    const c = await open(url, "", { width: 390, height: 760 });
    await c.click("#tryDevices");
    await c.waitForFunction(
      () =>
        document.querySelector("#gearMic").length > 1 &&
        document.querySelector("#gearView").videoWidth > 0,
    );
    await c.waitForFunction(
      () => document.querySelector("#gearLevel").value > 0.1,
    );
    await shot(c, "gear");
    const second = await c.evaluate(
      () => document.querySelector("#gearMic").options[1].value,
    );
    await c.selectOption("#gearMic", second);
    await c.waitForFunction(() => opened.length === 3);
    await c.click("#gear .close");
    await c.waitForFunction(() =>
      opened.every((t) => t.readyState === "ended"),
    );
    assert.notEqual(await c.getAttribute("#mic", "aria-pressed"), "true");
    await shot(c, "join");
    await c.click("#joinMic");
    await c.fill("#nick", "Can");
    await c.click("#saveProfile");
    await c.waitForFunction(
      (id) =>
        opened.at(-1).readyState === "live" &&
        opened.at(-1).getSettings().deviceId === id,
      second,
    );
    await Promise.all([h, g, c].map((p) => online(p, 3)));
    // A voice is heard even when that person's camera was never on.
    for (const p of [h, g])
      await p.waitForFunction(() =>
        [...document.querySelectorAll(".peer")].some(
          (tile) =>
            tile.querySelector(".mic").hidden &&
            !tile.querySelector("video.show") &&
            [...tile.querySelectorAll("video, audio")].some(
              (el) =>
                el.srcObject?.getAudioTracks().some((t) => !t.muted) &&
                !el.muted &&
                el.readyState > 2 &&
                el.currentTime > 0.5,
            ),
        ),
      );

    // The talking person is marked, and the film gives way to their voice.
    const play = async (name) => {
      await h.click("#change");
      await h.fill("#url", "https://video.example/" + name + ".mp4");
      await h.click("#urlForm button");
      await h.waitForFunction(
        (n) => document.querySelector("#film").currentSrc.includes(n),
        name,
      );
    };
    await play("bir");
    await h.waitForSelector('.tile.speaking:has-text("Can")');
    await g.waitForFunction(() => document.querySelector("#film").volume < 0.6);
    await c.waitForSelector("#own.speaking", { state: "attached" });
    // It comes back gradually, never in a jump.
    await h.evaluate(() => {
      window.levels = [];
      film.addEventListener("volumechange", () => levels.push(film.volume));
    });
    await c.click("#mic");
    for (const p of [h, g])
      await p.waitForFunction(
        () =>
          document.querySelector("#film").volume === 1 &&
          !document.querySelector(".tile.speaking"),
      );
    const levels = await h.evaluate(() => window.levels);
    assert(levels.length >= 6, String(levels));
    levels.reduce((a, b) => (assert(b - a < 0.15, String(levels)), b));
    // The setting itself never moved, and it can be turned off.
    await g.click("#mix");
    assert.equal(await g.inputValue("#shareVolume"), "100");
    await g.uncheck("#duck");
    await shot(g, "mixer");
    await g.click("#mixClose");
    await c.click("#mic");
    await h.waitForFunction(() => document.querySelector("#film").volume < 0.6);
    assert.equal(await g.evaluate(() => film.volume), 1);
    await c.click("#mic");

    // One speed for everyone, for people who arrive later too.
    await h.evaluate(() => film.play());
    await g.click("#more");
    await g.selectOption("#speed", "1.5");
    const speeds = (v, pages) =>
      Promise.all(
        pages.map((p) =>
          p.waitForFunction(
            (v) =>
              Math.abs(document.querySelector("#film").playbackRate - v) < 0.3,
            v,
          ),
        ),
      );
    await speeds(1.5, [h, g, c]);
    assert.match(await h.innerText("#notice"), /Ada .*1\.5×/);
    const late = await open(url, "Ece", { width: 800, height: 600 });
    await online(late, 4);
    await speeds(1.5, [late]);
    assert.equal(await late.inputValue("#speed"), "1.5");
    // Whoever comes late catches up gently, so a slow computer needs a few
    // rounds of reports for it.
    let at;
    for (let i = 0; i < 12; i++) {
      await h.waitForTimeout(1000);
      const times = await Promise.all(
        [h, g, c, late].map((p) =>
          p.evaluate(() => [
            film.currentTime,
            performance.timeOrigin + performance.now(),
          ]),
        ),
      );
      at = times.map(([t, now]) => t - (now / 1000) * 1.5);
      if (Math.max(...at) - Math.min(...at) < 0.25) break;
    }
    assert(
      Math.max(...at) - Math.min(...at) < 0.25,
      "together at 1.5×: " + at.map((t) => (t - at[0]).toFixed(2)),
    );
    await late.close();
    await online(h, 3);

    // The queue: who added what, votes, order, and a pause before the next.
    const add = async (p, name) => {
      await p.click("#change");
      await p.fill("#url", "https://video.example/" + name + ".mp4");
      await p.click("#enqueue");
      await p.click("#picker .close");
    };
    await add(h, "iki");
    await add(g, "uc");
    await add(c, "dort");
    const order = (p) =>
      p.$$eval("#queue li b", (els) =>
        els.map((e) => e.textContent.match(/(\w+)\.mp4/)[1]).join(),
      );
    const until = async (p, want) => {
      for (let i = 0; (await order(p)) !== want; i++) {
        if (i > 60) assert.equal(await order(p), want);
        await p.waitForTimeout(100);
      }
    };
    await until(h, "iki,uc,dort");
    await h.click("#change");
    assert.match(await h.innerText("#queue li:nth-child(2)"), /Ada ekledi/);
    await g.click("#change");
    const row = (name) => `#queue li:has-text("${name}.mp4")`;
    assert.equal(await g.isVisible(row("uc") + ' [data-act="up"]'), false);
    await g.click(row("dort") + ' [data-act="vote"]');
    for (const p of [h, g, c]) await until(p, "dort,iki,uc");
    assert.equal(
      await g.getAttribute(row("dort") + ' [data-act="vote"]', "aria-pressed"),
      "true",
    );
    assert.equal(
      await h.getAttribute(row("dort") + ' [data-act="vote"]', "aria-pressed"),
      "false",
    );
    await h.click(row("uc") + ' [data-act="up"]');
    await until(g, "dort,uc,iki");
    assert.equal(
      await h.evaluate(() => document.activeElement.dataset.act),
      "up",
    );
    await shot(h, "queue");
    await shot(g, "queue-guest");
    await h.click("#picker .close");
    await g.click("#picker .close");
    const end = (p) =>
      p.evaluate(() => {
        film.currentTime = film.duration - 0.4;
        return film.play();
      });
    await end(h);
    for (const p of [h, g, c]) {
      await p.waitForSelector("#upNext:has-text('dort.mp4')");
      await p.waitForSelector("#nextIn:has-text('sn sonra')");
    }
    await shot(h, "next");
    await shot(c, "next-phone");
    // A guest holds it, and nothing starts by itself.
    await g.click("#nextWait");
    await h.waitForSelector("#nextWait", { state: "hidden" });
    await h.waitForTimeout(5500);
    assert(await h.isVisible("#upNext"));
    await g.click("#nextNow");
    const src = (name, pages = [h, g, c]) =>
      Promise.all(
        pages.map((p) =>
          p.waitForFunction((n) => {
            const f = document.querySelector("#film");
            return f.currentSrc.includes(n) && !f.paused;
          }, name),
        ),
      );
    await src("dort");
    assert.equal(await h.evaluate(() => film.playbackRate), 1);
    // With several in line there is a vote; it closes once everyone has voted.
    await end(h);
    await c.waitForSelector("#nextIn:has-text('Kazanan')");
    await shot(h, "ballot");
    await shot(c, "ballot-phone");
    const ballot = (p, name) =>
      p.click(`#ballot button:has-text("${name}.mp4")`);
    await ballot(h, "iki");
    await ballot(g, "iki");
    await h.waitForSelector("#nextName:has-text('iki.mp4')");
    await ballot(c, "uc");
    await src("iki");
    // Left alone, the last one starts after the count.
    await end(h);
    await h.waitForSelector("#nextIn:has-text('sn sonra')");
    const started = Date.now();
    await src("uc");
    assert(Date.now() - started > 2500, "waited before the next film");
    await add(h, "bes");
    // Playing the ended film again calls the next one off.
    await end(h);
    await h.waitForSelector("#nextIn:has-text('sn sonra')");
    await g.click("#again");
    await h.waitForSelector("#ended", { state: "hidden" });
    await h.waitForTimeout(5500);
    await src("uc");

    // In full screen the chat lies over the film, which keeps its size.
    await g.click("#wide");
    await g.waitForFunction(() => document.fullscreenElement);
    const width = () => g.evaluate(() => stage.clientWidth);
    const before = await width();
    await g.click("#talk");
    await g.fill("#chatText", "Merhaba");
    await g.keyboard.press("Enter");
    await h.waitForSelector("#unread:not([hidden])");
    assert.equal(await width(), before);
    assert(await g.isVisible("#overChat #messages li"));
    await g.fill("#chatText", "yarım");
    await shot(g, "over");
    await g.evaluate(() => document.exitFullscreen());
    await g.waitForSelector("#chat #messages li");
    assert.equal(await g.inputValue("#chat #chatText"), "yarım");
    assert(await g.isHidden("#overChat"));
    await g.click("#chatClose");

    // The invitation can go through the phone's own share menu.
    await h.click("#invite");
    await shot(h, "share");
    await h.click("#send");
    assert.equal(await h.evaluate(() => sent.url), url);
    assert.equal(await h.isVisible("#share"), false);

    // The room keeps its address, and guests find their way back.
    h.on("dialog", (d) => d.accept());
    await h.reload();
    assert.equal(await h.inputValue("#address"), url);
    // The guest is back without a click once the host's page has reloaded.
    await online(g, 3);
    assert(await g.isHidden("#end"));
    await online(h, 3);
    // A second tab gets a room of its own instead of a clash.
    const twin = await h.context().newPage();
    await twin.goto(base);
    await twin.waitForFunction(() => document.querySelector("#address").value);
    assert.notEqual(await twin.inputValue("#address"), url);
    assert.equal(await twin.isHidden("#renew"), true);
    await twin.close();
    // Changing the link closes the old way in.
    await h.click("#invite");
    await h.click("#renew");
    await h.click("#kickYes");
    await g.waitForSelector("#end[open]:has-text('bağlantısını değiştirdi')");
    assert(await g.isHidden("#rejoin"));
    await shot(g, "closed");
    await h.waitForFunction((old) => {
      const now = document.querySelector("#address")?.value;
      return now && now !== old;
    }, url);
    console.log(
      "Together: devices, voices, speed, queue, chat and link passed",
    );
  } finally {
    await b.close();
    fs.rmSync(dir, { recursive: true });
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
