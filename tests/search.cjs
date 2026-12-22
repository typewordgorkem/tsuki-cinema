// YouTube search, the queue at the end of a film, pasted links, the home
// button and the reaction tray. A stand-in answers for YouTube's API.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  http = require("node:http"),
  { spawn } = require("node:child_process"),
  { readFileSync } = require("node:fs");
const PORT = 8391;
let asked = 0;
const api = http.createServer((req, res) => {
  asked++;
  assert.equal(req.headers["x-goog-api-key"], "test-key");
  assert(!req.url.includes("test-key"));
  const q = new URL(req.url, "http://x").searchParams.get("q");
  res.setHeader("content-type", "application/json");
  if (q === "dolu") {
    res.statusCode = 403;
    return res.end('{"error":{"errors":[{"reason":"quotaExceeded"}]}}');
  }
  res.end(
    JSON.stringify({
      items:
        q === "yok"
          ? []
          : ["aqz-KE-bpKQ", "M7lc1UVf-VE"].map((videoId, i) => ({
              id: { videoId },
              snippet: {
                title: "Tom &amp; Jerry <b>" + i,
                channelTitle: "Kanal",
              },
            })),
    }),
  );
});
(async () => {
  await new Promise((r) => api.listen(PORT + 1, r));
  const server = spawn("node", ["server.mjs"], {
    env: {
      ...process.env,
      PORT,
      MEDIA_URL: "",
      YOUTUBE_KEY: "test-key",
      YOUTUBE_API: "http://127.0.0.1:" + (PORT + 1),
    },
    stdio: ["ignore", "pipe", "ignore"],
  });
  await new Promise((r) => server.stdout.once("data", r));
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
    const movie = readFileSync(process.env.MOVIE);
    const [h, g] = await Promise.all(
      [0, 1].map(async () => {
        const p = await (await b.newContext({ locale: "tr-TR" })).newPage();
        p.setDefaultTimeout(8000);
        p.on("pageerror", (e) => {
          throw e;
        });
        await p.addInitScript(() =>
          localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
        );
        await p.route(/youtube\.com|ytimg\.com/, (r) =>
          r.request().url().includes("oembed")
            ? r.fulfill({ json: { title: "Kuyruktaki film" } })
            : r.abort(),
        );
        await p.route("https://video.example/**", (r) =>
          r.fulfill({ body: movie, contentType: "video/webm" }),
        );
        return p;
      }),
    );
    await h.goto("http://127.0.0.1:" + PORT);
    // Alone on the welcome screen, the logo has nowhere to go.
    await h.click("#home");
    assert.equal(await h.isVisible("#kickAsk"), false);
    const address = await h.inputValue("#address");
    await g.goto(address);
    await g.waitForSelector("body.online");

    await h.click("#choose");
    const search = async (q) => {
      await h.fill("#url", q);
      await h.press("#url", "Enter");
    };
    await search("tom ve jerry");
    await h.waitForSelector("#results li");
    assert.equal(
      await h.locator("#results li button span").first().innerText(),
      "Tom & Jerry <b>0\nKanal",
    );
    await search("TOM ve Jerry ");
    await h.waitForFunction(
      () => !document.querySelector("#warning").innerText,
    );
    assert.equal(asked, 1, "the same search is answered from memory");
    await search("dolu");
    await h.waitForSelector("#warning:has-text('Bugünkü arama hakkı')");
    await search("yok");
    await h.waitForSelector("#warning:has-text('Sonuç bulunamadı')");
    assert.equal(await h.isVisible("#results"), false);
    await h.click("#picker .close");

    // A pasted link opens the picker ready to play.
    const paste = (p, text) =>
      p.evaluate((text) => {
        const clipboardData = new DataTransfer();
        clipboardData.setData("text", text);
        document.body.dispatchEvent(
          new ClipboardEvent("paste", { clipboardData, bubbles: true }),
        );
      }, text);
    await paste(h, "yalnızca yazı");
    assert.equal(await h.isVisible("#picker"), false);
    await paste(h, "https://video.example/a.webm");
    await h.waitForSelector("#picker[open]");
    await h.keyboard.press("Enter");
    for (const p of [h, g])
      await p.waitForFunction(
        () => document.querySelector("#film").videoWidth > 0,
      );

    // A guest adds a found video while the film is on.
    await g.click("#change");
    await g.fill("#url", "tom ve jerry");
    await g.press("#url", "Enter");
    await g.click("#results .add");
    await h.click("#change");
    await h.waitForSelector("#queue:has-text('Tom & Jerry')");
    await h.click('#queue [data-i18n="queue.remove"]');
    await h.fill("#url", "youtu.be/dQw4w9WgXcQ");
    await h.click("#enqueue");
    await h.waitForSelector("#queue:has-text('Kuyruktaki film')");
    if (process.env.SHOT) await h.screenshot({ path: process.env.SHOT });
    await h.click('#queue [data-i18n="queue.remove"]');
    await h.click("#picker .close");
    await g.click("#picker .close");

    // The reaction tray leaves the film's controls free.
    await h.click("#react");
    const gap = await h.evaluate(
      () =>
        document.querySelector("#stage").getBoundingClientRect().bottom -
        document.querySelector("#reactions").getBoundingClientRect().bottom,
    );
    assert(gap >= 60, "tray covers the controls: " + gap);
    await h.keyboard.press("Escape");

    // At the end anyone can choose; a queued video starts by itself.
    await h.evaluate(() => {
      const film = document.querySelector("#film");
      film.dispatchEvent(new Event("ended"));
    });
    await h.waitForSelector("#ended:not([hidden])");
    await h.click("#next");
    await h.fill("#url", "https://video.example/b.webm");
    assert.equal(await h.innerText("#enqueue"), "Oylamaya ekle");
    await h.click("#enqueue");
    // With company there is a vote first; anyone may end it.
    await g.waitForSelector("#ballot button:has-text('b.webm')");
    await g.click("#nextNow");
    await g.waitForFunction(() =>
      document.querySelector("#film").src.endsWith("b.webm"),
    );
    assert.equal(await h.isVisible("#ended"), false);
    await h.click("#picker .close");

    // The logo closes the film for all but keeps the room.
    await h.click("#home");
    await h.click("#kickNo");
    assert.equal(await h.isVisible("#welcome"), false);
    await h.click("#home");
    await h.click("#kickYes");
    for (const p of [h, g]) await p.waitForSelector("#welcome:not([hidden])");
    assert.equal(await h.inputValue("#address"), address);
    assert.equal(await g.locator("body.online").count(), 1);
    // A guest goes to a room of their own.
    await g.click("#home");
    await g.click("#kickYes");
    await g.waitForURL((u) => !u.hash);
    await g.waitForSelector("#welcome:not([hidden])");
    console.log("Search, paste, queue, reactions and the home button passed");
  } finally {
    await b.close();
    server.kill();
    api.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
