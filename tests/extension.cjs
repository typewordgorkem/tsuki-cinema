const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "tsuki-sync-"));
  const ext = path.join(temp, "extension");
  fs.cpSync("extension", ext, { recursive: true });
  // Automate toolbar gestures only on the isolated local test page.
  const manifest = JSON.parse(fs.readFileSync(path.join(ext, "manifest.json")));
  manifest.host_permissions = ["http://127.0.0.1/*"];
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify(manifest));
  const ctxs = [];
  try {
    async function setup() {
      const ctx = await chromium.launchPersistentContext("", {
        channel: "chromium",
        locale: "tr-TR",
        headless: true,
        args: [
          "--autoplay-policy=no-user-gesture-required",
          "--allow-loopback-in-peer-connection",
          "--disable-features=WebRtcHideLocalIpsWithMdns",
          "--disable-extensions-except=" + ext,
          "--load-extension=" + ext,
        ],
      });
      ctxs.push(ctx);
      await ctx.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
      const worker =
        ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
      const room = ctx.pages()[0],
        film = await ctx.newPage();
      const shadow =
        '<tsuki-player></tsuki-player><script>customElements.define("tsuki-player", class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: "open" }).innerHTML = \'<video src="/test.webm" controls></video>\'; } });</script>';
      const html = (body) => (r) =>
        r.fulfill({ contentType: "text/html", body });
      // The second profile embeds its player in a frame and hides it in a
      // shadow root, next to a foreign frame the extension cannot enter.
      await film.route(
        "**/sample",
        html(
          ctxs.length === 1
            ? '<video src="/test.webm" controls></video>'
            : '<video width="60" height="40" src="/test.webm"></video><iframe src="http://localhost:8374/ad"></iframe><iframe src="/inner" width="640" height="360"></iframe>',
        ),
      );
      await film.route("**/inner", html(shadow));
      await film.route("**/ad", html("<p>ad</p>"));
      await film.route("**/test.webm", (r) => {
        // Range replies keep the sample seekable, as streaming sites are.
        const data = fs.readFileSync(process.env.MOVIE),
          start = Number(r.request().headers().range?.match(/\d+/)?.[0] || 0);
        return r.fulfill({
          status: 206,
          contentType: "video/webm",
          headers: {
            "accept-ranges": "bytes",
            "content-range": `bytes ${start}-${data.length - 1}/${data.length}`,
          },
          body: data.subarray(start),
        });
      });
      await film.goto("http://127.0.0.1:8374/sample");
      return { room, film, worker };
    }
    const a = await setup(),
      b = await setup();
    await a.room.goto("http://127.0.0.1:8374/");
    await a.room.click("#invite");
    await b.room.goto(await a.room.inputValue("#address"));
    await a.room.click("#share .close");
    await a.room.waitForSelector("body.online");
    await a.room.click("#choose");
    await a.room.click("#anySite");
    await a.film.locator("video").evaluate((v) => (v.currentTime = 2));
    for (const p of [a, b]) {
      await p.room.waitForSelector("#platformPanel");
      await p.worker.evaluate(async () => {
        const all = await chrome.tabs.query({});
        await bind(all.find((t) => t.title === "Tsuki"));
        await bind(all.find((t) => t.url?.endsWith("/sample")));
      });
    }
    await a.room.waitForFunction(() =>
      document.querySelector("#pair").innerText.includes("2 kişi bağlı"),
    );
    const player = (side) =>
      side.film.frames().find((f) => f.url().endsWith("/inner")) ||
      side.film.mainFrame();
    const state = (side) =>
      player(side)
        .locator("video")
        .evaluate((v) => ({ t: v.currentTime, paused: v.paused }));
    const until = async (side, ok) => {
      for (let i = 0; i < 100 && !ok(await state(side)); i++)
        await side.film.waitForTimeout(100);
      assert.ok(ok(await state(side)), JSON.stringify(await state(side)));
    };
    await until(b, (s) => s.paused && Math.abs(s.t - 2) < 0.3);
    await player(a)
      .locator("video")
      .evaluate((v) => v.play());
    await until(b, (s) => !s.paused && s.t > 2.1);
    assert(
      await b.film.locator("video").evaluate((v) => v.paused),
      "preview must stay paused",
    );
    await player(b)
      .locator("video")
      .evaluate((v) => v.pause());
    await until(a, (s) => s.paused && s.t < 5);
    await player(b)
      .locator("video")
      .evaluate((v) => (v.currentTime = 6));
    await until(a, (s) => s.paused && Math.abs(s.t - 6) < 0.3);
    assert.equal(await a.room.locator("#film").isVisible(), false);
    // A larger ad that plays beside the paused film moves nobody.
    await a.film.evaluate(async () => {
      const ad = document.createElement("video");
      ad.src = "/test.webm";
      ad.muted = true;
      ad.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh";
      document.body.append(ad);
      await ad.play();
    });
    await a.film.waitForTimeout(6500);
    await until(b, (s) => s.paused && Math.abs(s.t - 6) < 0.3);
    // Losing the film tab is said out loud, to both.
    await b.film.close();
    await b.room.waitForSelector("#notice:has-text('bağlantısı koptu')");
    await a.room.waitForSelector("#notice:has-text('kaybetti')");
    console.log(
      "Two extension profiles, one with a framed shadow DOM player, synchronized play, pause and seek",
    );
  } finally {
    await Promise.all(ctxs.map((c) => c.close()));
    fs.rmSync(temp, { recursive: true, force: true });
  }
})();
