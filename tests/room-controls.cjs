// Exercise the actual room across browser profiles. Feed the same sample to
// a shared file and a direct URL, so the sender and receiver paths both run.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const movie = process.env.MOVIE || "tests/harbor.webm";
const url = "https://video.example/watch.webm";

async function reachable(page, selector) {
  const visible = await page.locator(selector).evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return (
      width > 0 &&
      height > 0 &&
      x >= -1 &&
      y >= -1 &&
      x + width <= innerWidth + 1 &&
      y + height <= innerHeight + 1 &&
      el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    );
  });
  assert(
    visible,
    selector + " clipped or covered at " + JSON.stringify(page.viewportSize()),
  );
}
async function fullscreen(page, on) {
  await page.bringToFront();
  await reachable(page, "#wide");
  await page.click("#wide");
  await page.waitForFunction(
    (on) =>
      on
        ? document.fullscreenElement === document.querySelector("main")
        : !document.fullscreenElement,
    on,
  );
}

async function levels(page) {
  return page.evaluate(() =>
    [".peer audio", "#film"].map(
      (selector) => document.querySelector(selector).volume,
    ),
  );
}
async function mix(page, voice, film) {
  await fullscreen(page, true);
  await page.waitForSelector(".peer video.show");
  await reachable(page, "#self");
  await reachable(page, ".peer");
  // Moving the tile slider must not seek the video or change the other track.
  await page.locator(".peer .volume").fill("25");
  await page.locator(".peer .volume").press("ArrowRight");
  assert.equal((await levels(page))[0], 0.26);
  await page.click("#mix");
  await reachable(page, "#mixer .voice");
  await reachable(page, "#shareVolume");
  assert.equal(await page.inputValue("#mixer .voice"), "26");
  await page.fill("#mixer .voice", String(voice));
  assert.equal(await page.inputValue(".peer .volume"), String(voice));
  await page.fill("#shareVolume", String(film - 1));
  await page.press("#shareVolume", "ArrowRight");
  assert.deepEqual(await levels(page), [voice / 100, film / 100]);
  await page.click("#mix");
  await page.waitForSelector("#mixer", { state: "hidden" });
  await page.keyboard.press("m");
  assert(await page.locator("#film").evaluate((v) => v.muted));
  assert(!(await page.locator(".peer audio").evaluate((v) => v.muted)));
  await page.keyboard.press("m");
  assert(!(await page.locator("#film").evaluate((v) => v.muted)));
  await page.keyboard.press("f");
  await page.waitForFunction(() => !document.fullscreenElement);
}

(async () => {
  const browser = await chromium.launch({
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const errors = [];
    async function join(name, link, fixedVolume = false) {
      const p = await browser.newPage({ locale: "en-US" });
      p.setDefaultTimeout(18000);
      p.on("pageerror", (error) => errors.push(error.message));
      await p.addInitScript(
        (name) =>
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          ),
        name,
      );
      await p.route(url, (route) =>
        route.fulfill({
          body: fs.readFileSync(movie),
          contentType: "video/webm",
        }),
      );
      // A stand-in for YouTube's player that keeps its own volume.
      await p.route("https://www.youtube.com/iframe_api", (route) =>
        route.fulfill({
          contentType: "text/javascript",
          body: `window.YT = { Player: class {
            constructor(el, { events }) {
              window.tube = this;
              Object.assign(this, { volume: 65, muted: false });
              setTimeout(() => events.onReady());
            }
            getCurrentTime() { return 0; } getPlayerState() { return 2; }
            getVolume() { return this.volume; } isMuted() { return this.muted; }
            setVolume(v) { this.volume = v; }
            mute() { this.muted = true; } unMute() { this.muted = false; }
            playVideo() {} pauseVideo() {} seekTo() {} destroy() {}
          } }; onYouTubeIframeAPIReady();`,
        }),
      );
      await p.addInitScript(() => {
        const connect = AudioNode.prototype.connect;
        window.gains = [];
        AudioNode.prototype.connect = function (to, ...args) {
          if (to instanceof GainNode) gains.push(to);
          return connect.call(this, to, ...args);
        };
      });
      if (fixedVolume) {
        await p.addInitScript(() => {
          // Simulate devices where assigning HTMLMediaElement.volume does nothing.
          Object.defineProperty(HTMLMediaElement.prototype, "volume", {
            get: () => 1,
            set() {},
          });
          // Observe the real Web Audio routes without replacing their processing.
          const connect = AudioNode.prototype.connect;
          window.paths = new Map();
          AudioNode.prototype.connect = function (to, ...args) {
            const result = connect.call(this, to, ...args);
            if (
              this instanceof MediaStreamAudioSourceNode &&
              to instanceof GainNode
            ) {
              paths.set(this.mediaStream.getAudioTracks()[0], to);
            }
            return result;
          };
        });
      }
      await p.goto(link);
      return p;
    }
    const host = await join(
      "Host",
      process.env.BASE || "http://127.0.0.1:8374/",
    );
    await host.click("#invite");
    const invite = await host.inputValue("#address");
    await host.click("#share .close");
    const guest = await join("Guest", invite);
    const pair = [host, guest];
    for (const p of pair) {
      await p.waitForSelector("body.online");
      await p.click("#cam");
      await p.click("#mic");
    }
    await host.click("#choose");
    await host.setInputFiles("#file", movie);
    await host.waitForFunction(() => {
      const film = document.querySelector("#film");
      return film.videoWidth > 0 && !film.paused;
    });
    for (const p of pair)
      await p.waitForFunction(
        () =>
          ["#film", ".peer video"].every(
            (s) => document.querySelector(s).videoWidth > 0,
          ) &&
          document
            .querySelector(".peer audio")
            .srcObject.getAudioTracks()
            .some((t) => !t.muted),
      );
    if (process.env.MOVIE)
      await guest.waitForFunction(() =>
        document
          .querySelector("#film")
          .srcObject.getAudioTracks()
          .some((t) => !t.muted),
      );
    await mix(guest, 15, 80);
    assert.deepEqual(await levels(host), [1, 1]);
    await mix(host, 10, 90);
    assert.deepEqual(await levels(guest), [0.15, 0.8]);
    console.log(
      "Independent file and voice levels passed in fullscreen in both profiles",
    );

    // The player's own full screen hands over to the one with cameras.
    await guest.bringToFront();
    await guest.evaluate(() =>
      document.addEventListener(
        "click",
        () => document.querySelector("#film").requestFullscreen(),
        { once: true },
      ),
    );
    await guest.click("#status");
    await guest.waitForFunction(
      () => document.fullscreenElement === document.querySelector("main"),
    );
    await reachable(guest, ".peer:has(video.show)");
    await guest.click("#wide");
    await guest.waitForFunction(() => !document.fullscreenElement);

    // Full screen clears the controls from a still room, never the cameras.
    await fullscreen(guest, true);
    await guest.click("#mic");
    await guest.click("#mic");
    const top = () =>
      guest.locator(".peer").evaluate((el) => el.getBoundingClientRect().top);
    const awake = await top();
    await guest.waitForSelector("main.idle", { timeout: 6000 });
    assert(Math.abs((await top()) - awake) < 3, "Cameras jumped");
    assert(await guest.locator("nav").isHidden());
    await reachable(guest, ".peer:has(video.show)");
    const { height } = guest.viewportSize();
    assert.equal(
      await guest.locator("#stage").evaluate((el) => el.offsetHeight),
      height,
    );
    await guest.mouse.move(300, 300, { steps: 3 });
    await guest.mouse.move(340, 330, { steps: 3 });
    await reachable(guest, "#mix");
    // Space belongs to the film, not to the button clicked last.
    const paused = () => host.locator("#film").evaluate((v) => v.paused);
    const before = await paused();
    await guest.click("#mic");
    await guest.click("#mic");
    await guest.keyboard.press("Space");
    await host.waitForFunction(
      (before) => document.querySelector("#film").paused !== before,
      before,
    );
    await guest.waitForTimeout(400);
    assert.equal(await guest.getAttribute("#mic", "aria-pressed"), "true");
    // Someone tabbing through the controls keeps them on screen.
    await guest.keyboard.press("Space");
    await guest.keyboard.press("Tab");
    await guest.waitForTimeout(3600);
    assert(await guest.locator("nav").isVisible());
    // Messages show up inside the full-screen element.
    await host.click("#talk");
    await host.fill("#chatText", "Hello");
    await host.press("#chatText", "Enter");
    await host.click("#chatClose");
    await guest.waitForSelector("#peek:has-text('Hello')");
    assert(
      await guest
        .locator("#peek")
        .evaluate((el) => document.fullscreenElement.contains(el)),
    );
    await fullscreen(guest, false);
    console.log("Full screen rests, wakes and keeps the keyboard on the film");

    // An upright phone keeps the open cameras next to the film.
    const size = guest.viewportSize();
    await guest.setViewportSize({ width: 390, height: 844 });
    await reachable(guest, ".peer:has(video.show)");
    await guest.setViewportSize(size);

    // A quiet file can go past 100% while a loud friend stays low.
    if (process.env.MOVIE) {
      await guest.click("#mix");
      assert.equal(await guest.getAttribute("#shareVolume", "max"), "200");
      await guest.fill("#shareVolume", "150");
      await guest.fill("#mixer .voice", "20");
      const boosted = () =>
        guest.waitForFunction(
          () =>
            gains.at(-1)?.gain.value === 1.5 &&
            document.querySelector("#film").muted &&
            Math.abs(document.querySelector(".peer audio").volume - 0.2) < 0.01,
        );
      await boosted();
      await guest.reload();
      await guest.waitForSelector("body.online");
      await guest.click("#own");
      await boosted();
      // The camera and microphone come back by themselves.
      for (const id of ["#cam", "#mic"])
        await guest.waitForSelector(id + '[aria-pressed="true"]');
      await host.waitForFunction(
        () => document.querySelector(".peer .volume").value === "10",
      );
      console.log("Boosted film and quiet voice survived a reload");
    }

    const phone = await join("Phone", invite, true);
    await phone.waitForSelector("body.online");
    await phone.waitForFunction(() =>
      document
        .querySelector(".peer audio")
        ?.srcObject?.getAudioTracks()
        ?.some((t) => !t.muted),
    );
    await phone.click("#mix");
    const first = phone.locator("#mixer .voice").first();
    await first.fill("30");
    const routed = (selector) =>
      phone.waitForFunction(
        ({ selector, target }) => {
          const el = document.querySelector(selector);
          const track = el.srcObject?.getAudioTracks()[0];
          const gain = paths.get(track);
          return (
            el.muted &&
            gain?.context.state === "running" &&
            Math.abs(gain.gain.value - target) < 0.001
          );
        },
        { selector, target: selector === "#film" ? 0.75 : 0.3 },
      );
    await routed(".peer audio");
    if (process.env.MOVIE) {
      await phone.waitForFunction(() =>
        document
          .querySelector("#film")
          .srcObject?.getAudioTracks()
          .some((t) => !t.muted),
      );
      assert(await phone.isEnabled("#shareVolume"));
      await phone.fill("#shareVolume", "75");
      await routed("#film");
      await routed(".peer audio");
      await first.fill("100");
      await phone.waitForFunction(
        () => !document.querySelector(".peer audio").muted,
      );
      await routed("#film");
    }
    await host.click("#change");
    await host.fill("#url", url);
    await host.click("#urlForm button");
    for (const p of pair)
      await p.waitForFunction((url) => {
        const film = document.querySelector("#film");
        return film.currentSrc === url && film.readyState >= 2;
      }, url);
    await phone.waitForFunction(
      (url) => document.querySelector("#film").currentSrc === url,
      url,
    );
    assert(await phone.isDisabled("#shareVolume"));
    assert(await phone.isVisible("#deviceHint"));
    await phone.click("#mixMute");
    assert(await phone.locator("#film").evaluate((v) => v.muted));
    await phone.click("#mixClose");
    await phone.click("#exit");
    for (const p of pair)
      await p.waitForFunction(
        () => document.querySelectorAll(".peer").length === 1,
      );
    console.log("Fixed-volume device fallback passed");
    await mix(host, 17, 84);
    await mix(guest, 0, 100);
    assert.deepEqual(await levels(host), [0.17, 0.84]);
    assert.deepEqual(await levels(guest), [0, 1]);
    console.log("Direct movie, mute and keyboard controls passed");

    // The same controls drive an embedded player.
    await host.click("#change");
    await host.fill("#url", "https://youtu.be/dQw4w9WgXcQ");
    await host.click("#urlForm button");
    await guest.waitForFunction(() => window.tube?.volume === 100);
    await guest.click("#mix");
    await guest.fill("#shareVolume", "40");
    assert.equal(await guest.evaluate(() => tube.volume), 40);
    await guest.click("#mixClose");
    await guest.keyboard.press("m");
    assert.equal(await guest.evaluate(() => tube.muted), true);
    await guest.keyboard.press("m");
    assert.equal(await guest.evaluate(() => tube.muted), false);
    // A change made inside the player shows here too.
    await guest.evaluate(() => (tube.volume = 25));
    await guest.waitForTimeout(900);
    await guest.click("#mix");
    assert.equal(await guest.inputValue("#shareVolume"), "25");
    await guest.click("#mixClose");
    console.log("Embedded player volume passed");

    const visitors = [];
    for (let n = 0; n < 3; n++) {
      const visitor = await join("Guest " + n, invite);
      await visitor.waitForSelector("body.online");
      await visitor.click("#cam");
      visitors.push(visitor);
    }
    await host.waitForFunction(
      () => document.querySelectorAll(".peer").length === 4,
    );
    for (const [width, height] of [
      [1280, 720],
      [320, 568],
      [390, 844],
      [844, 390],
      [568, 320],
    ]) {
      await host.setViewportSize({ width, height });
      await fullscreen(host, true);
      {
        await reachable(host, "#own");
        await reachable(host, ".peer:has(video.show) >> nth=0");
      }
      // All five fit without scrolling.
      if (width !== 320 && height !== 320) {
        await reachable(host, ".peer:has(video.show) >> nth=3");
        assert(
          await host.evaluate(() => {
            const box = document.querySelector("#people");
            return (
              box.scrollHeight <= box.clientHeight + 1 &&
              box.scrollWidth <= box.clientWidth + 1
            );
          }),
          "People cut off at " + width,
        );
        if (process.env.SHOTS)
          await host.screenshot({ path: process.env.SHOTS + width + ".png" });
      }
      await reachable(host, "#mix");
      await host.click("#mix");
      await host.waitForFunction(
        () => document.querySelectorAll("#mixer .voice").length === 4,
      );
      await host.locator("#mixer .voice").last().scrollIntoViewIfNeeded();
      await host.locator("#mixer .voice").last().fill("45");
      assert.deepEqual(
        await host
          .locator(".peer audio")
          .evaluateAll((vs) => vs.map((v) => v.volume)),
        [0.17, 1, 1, 0.45],
      );
      await host.click("#mixClose");
      await host.click("#more");
      await host.waitForSelector("#menu[style]");
      // Phones have one arrangement, so the switch is only on larger windows.
      const wide = width > 680 && height > 520;
      assert.equal(await host.isVisible("#participants"), wide);
      if (wide) {
        await reachable(host, "#participants");
        await host.click("#participants");
      }
      await host.keyboard.press("Escape");
      await host.waitForSelector(".peer video.show");
      await reachable(host, "#talk");
      await host.click("#talk");
      await reachable(host, "#chatText");
      await host.click("#talk");
      if (wide) {
        await host.click("#more");
        await host.waitForSelector("#menu[style]");
        await host.click("#participants");
      }
      await fullscreen(host, false);
    }
    await visitors.pop().close();
    await host.click("#mix");
    await host.waitForFunction(
      () => document.querySelectorAll("#mixer .voice").length === 3,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Five-seat layout, participant departure and chat in phone and desktop fullscreen passed",
    );
  } finally {
    await browser.close();
  }
})();
