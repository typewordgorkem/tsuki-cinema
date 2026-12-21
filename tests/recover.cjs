// Interruptions that must not cost the room its people or its film.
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
    const errors = [];
    const open = async (name, url) => {
      const ctx = await b.newContext({ locale: "en-US" });
      const p = await ctx.newPage();
      p.setDefaultTimeout(25000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript((name) => {
        localStorage.setItem(
          "tsuki-profile",
          JSON.stringify({ name, avatar: 1 }),
        );
        window.pcs = [];
        window.sockets = [];
        window.RTCPeerConnection = class extends RTCPeerConnection {
          constructor(config) {
            super(config);
            pcs.push(this);
          }
        };
        const Real = WebSocket;
        window.WebSocket = class extends Real {
          constructor(url) {
            super(window.down ? "ws://127.0.0.1:1/" : url);
            sockets.push(this);
          }
        };
        const devices = navigator.mediaDevices;
        devices.getDisplayMedia = () =>
          devices.getUserMedia({
            video: { width: window.shareWidth || 640 },
            audio: true,
          });
      }, name);
      await p.goto(url);
      return p;
    };
    const people = (p, n) =>
      p.waitForFunction(
        (n) => document.querySelectorAll(".peer").length === n,
        n,
      );
    const film = (p, width) =>
      p.waitForFunction((width) => {
        const v = document.querySelector("#film");
        return !v.hidden && v.videoWidth === width && v.currentTime > 0;
      }, width);
    const h = await open("Host", process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    const url = await h.inputValue("#address");
    await h.click("#share .close");
    const g = await open("Ada", url);
    await people(g, 1);

    // The guest's network goes away while the host still lists the old seat.
    await g.evaluate(() => {
      window.down = true;
      sockets.forEach((s) => s.close());
    });
    await h.evaluate(() => pcs.forEach((pc) => pc.close()));
    await people(g, 0);
    await g.waitForSelector("#notice:has-text('Lost the connection')");
    await g.waitForTimeout(8000);
    assert.equal(await g.innerText("#status"), "Reconnecting…");
    assert.equal(await g.locator(".peer").count(), 0);
    await g.evaluate(() => (window.down = false));
    await people(g, 1);
    await people(h, 1);
    await g.waitForTimeout(1000);
    assert.equal(await g.locator(".peer").count(), 1, "Guest sees a ghost");
    assert.equal(await h.innerText("#status"), "2 people in the room");
    console.log("Guest returned after losing the network");

    // Only signaling drops; the people keep talking.
    await h.evaluate(() => {
      window.down = true;
      sockets.forEach((s) => s.close());
    });
    await h.waitForTimeout(5000);
    await h.evaluate(() => (window.down = false));
    await h.waitForFunction(() => sockets.at(-1).readyState === 1);
    await h.waitForFunction(
      () =>
        document.querySelector("#status").innerText === "2 people in the room",
    );
    console.log("Status recovered after a signaling outage");

    // The only guest reloads during the host's share.
    await h.click("#cast");
    await h.click("#display");
    await film(g, 640);
    await g.reload();
    await people(g, 1);
    await film(g, 640);
    assert(await h.locator("#film").isVisible());
    await h.click("#stop");
    await g.waitForSelector("#welcome");
    console.log("Share survived a guest reload");

    // A guest shares, then switches to another window. The host captured a
    // file before, which once left every later share black.
    if (process.env.MOVIE) {
      await h.setInputFiles("#file", process.env.MOVIE);
      await film(g, 240);
      // Space after a click on the picture must not toggle twice.
      const paused = () => h.locator("#film").evaluate((v) => v.paused);
      await h.locator("#film").click({ position: { x: 200, y: 150 } });
      const before = await paused();
      await h.keyboard.press("Space");
      await h.waitForTimeout(400);
      assert.equal(await paused(), !before);
      await h.click("#stop");
      await g.waitForSelector("#welcome");
    }
    await g.click("#cast");
    await g.click("#display");
    await film(h, 640);
    await g.evaluate(() => (window.shareWidth = 320));
    // The request reaches a host who has a dialog open.
    await h.click("#change");
    await g.click("#cast");
    await h.click("#accept");
    await h.click("#picker .close");
    await g.click("#display");
    await film(h, 320);
    assert.equal(
      await g.evaluate(async () => {
        const senders = pcs
          .flatMap((pc) => pc.getSenders())
          .filter((s) => s.track?.kind === "video");
        return Math.max(
          ...senders.map((s) => s.getParameters().encodings[0].maxFramerate),
        );
      }),
      60,
    );
    console.log("Guest switched the shared window");

    // Reloading the host closes the room, so the browser asks first.
    let asked = 0;
    h.on("dialog", (d) => {
      asked++;
      d.dismiss().catch(() => {});
    });
    await h.click("#talk");
    await h.evaluate(() => setTimeout(() => location.reload()));
    await h.waitForTimeout(1500);
    assert.equal(asked, 1);
    await people(h, 1);
    assert.deepEqual(errors, []);
    console.log("Reload warning passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
