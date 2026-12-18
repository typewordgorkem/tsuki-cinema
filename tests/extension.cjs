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
      await film.route("**/sample", (r) =>
        r.fulfill({
          contentType: "text/html",
          body: '<video src="/test.webm" controls></video>',
        }),
      );
      await film.route("**/test.webm", (r) =>
        r.fulfill({ contentType: "video/webm", path: process.env.MOVIE }),
      );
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
    for (const p of [a, b]) {
      await p.room.waitForSelector("#platformPanel");
      await p.worker.evaluate(async () => {
        const all = await chrome.tabs.query({});
        await bind(all.find((t) => t.title === "Tsuki Cinema"));
        await bind(all.find((t) => t.url?.endsWith("/sample")));
      });
    }
    await a.room.waitForFunction(() =>
      document.querySelector("#pair").innerText.includes("2 oynatıcı bağlı"),
    );
    await a.film.locator("video").evaluate((v) => v.play());
    await b.film.waitForFunction(
      () => document.querySelector("video").currentTime > 0.9,
    );
    await b.film.locator("video").evaluate((v) => v.pause());
    await a.film.waitForFunction(
      () =>
        document.querySelector("video").paused &&
        document.querySelector("video").currentTime < 5,
    );
    assert.equal(await a.room.locator("#film").isVisible(), false);
    console.log(
      "Two separate extension profiles synchronized play and pause without video capture",
    );
  } finally {
    await Promise.all(ctxs.map((c) => c.close()));
    fs.rmSync(temp, { recursive: true, force: true });
  }
})();
