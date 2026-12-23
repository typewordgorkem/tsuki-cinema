// The room's password, the vote on a new video, and chat commands.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { readFileSync } = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const movie = readFileSync(process.env.MOVIE),
      errors = [];
    const open = async (url, name) => {
      const p = await (await browser.newContext({ locale: "tr-TR" })).newPage();
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(
        (name) =>
          localStorage.setItem(
            "tsuki-profile",
            JSON.stringify({ name, avatar: 1 }),
          ),
        name,
      );
      await p.route(/youtube\.com|ytimg\.com/, (r) => r.abort());
      await p.route("https://video.example/**", (r) =>
        r.fulfill({ body: movie, contentType: "video/webm" }),
      );
      await p.goto(url);
      return p;
    };
    const people = (p, n) =>
      p.waitForSelector(`body.online[data-people="${n}"]`);
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/", "Ay"),
      url = await h.inputValue("#address"),
      a = await open(url, "Ada");
    await people(a, 2);

    // Whoever is here stays; newcomers need the password.
    await h.click("#invite");
    await h.fill("#lockText", "çay & kek");
    await h.click("#lockSet");
    await h.waitForSelector("#lockOff:not([hidden])");
    if (process.env.SHOTS)
      await h.screenshot({ path: process.env.SHOTS + "lock.png" });
    assert(
      !(await h.evaluate(() => JSON.stringify(localStorage))).includes("kek"),
    );
    await h.click("#share .close");
    const b = await open(url, "Can");
    await b.waitForSelector("#locked[open]");
    for (let i = 0; i < 3; i++) await b.keyboard.press("Escape");
    assert(await b.isVisible("#locked"));
    await b.fill("#unlockText", "yanlış");
    await b.press("#unlockText", "Enter");
    await b.waitForSelector("#locked[open] #lockedNote:has-text('yanlış')");
    await h.waitForTimeout(500);
    assert.equal(await h.getAttribute("body", "data-people"), "2");
    assert.equal(await b.locator("#people .peer").count(), 0);
    if (process.env.SHOTS)
      await b.screenshot({ path: process.env.SHOTS + "locked.png" });
    await b.fill("#unlockText", "çay & kek");
    await b.press("#unlockText", "Enter");
    for (const p of [h, a, b]) await people(p, 3);
    // A reload does not ask again.
    await b.reload();
    await people(b, 3);
    await people(h, 3);
    assert(await b.isHidden("#locked"));
    console.log("Password keeps strangers out and lets friends back in");

    // Commands: help, mistakes, permission, and a video for the room.
    const type = async (p, text) => {
      await p.fill("#chatText", text);
      await p.press("#chatText", "Enter");
    };
    const said = (p, text) =>
      p.waitForSelector(`#messages .system:has-text("${text}")`);
    for (const p of [h, a, b]) await p.click("#talk");
    await type(a, "!yardım");
    await said(a, "!oynat <bağlantı>");
    await type(a, "!nedir bu");
    await said(a, "!nedir");
    assert.equal(await a.inputValue("#chatText"), "!nedir bu");
    await type(a, "!geç");
    await said(a, "yalnızca ev sahibi");
    await type(a, "!youtube https://video.example/x.webm");
    await said(a, "YouTube bağlantısı değil");
    await type(a, "!youtube");
    await said(a, "Şöyle yaz");
    await type(h, "!çıkar Yok");
    await said(h, "bu adda biri yok");
    await type(a, "!!!");
    await h.waitForSelector("#messages .body:has-text('!!!')");
    assert.equal(await h.locator("#messages .body").count(), 1);
    await type(a, "!oynat video.example/bir.webm");
    const plays = (name, pages = [h, a, b]) =>
      Promise.all(
        pages.map((p) =>
          p.waitForFunction(
            (name) => document.querySelector("#film").currentSrc.includes(name),
            name,
          ),
        ),
      );
    await plays("bir");
    await type(a, "!sıra https://video.example/iki.webm");
    await h.waitForFunction(
      () => document.querySelectorAll("#queue li").length,
    );
    await type(h, "!geç");
    await plays("iki");
    console.log("Chat commands work and explain what went wrong");

    // Something is on: the others decide, by more than half.
    await type(a, "!oynat https://video.example/uc.webm");
    for (const p of [h, b]) {
      await p.waitForSelector("#approval:not([hidden]) #accept");
      assert.match(await p.innerText("#approval"), /Ada/);
      assert.match(await p.innerText("#tally"), /Evet 1 · Hayır 0 · 2/);
    }
    await a.waitForSelector("#approval:not([hidden])");
    assert(await a.isHidden("#accept"));
    if (process.env.SHOTS)
      await b.screenshot({ path: process.env.SHOTS + "vote.png" });
    await h.click("#deny");
    await b.waitForSelector("#tally:has-text('Hayır 1')");
    await b.click("#accept");
    await plays("uc");
    for (const p of [h, a, b]) assert(await p.isHidden("#approval"));
    // Two against: the film stays.
    await type(a, "!oynat https://video.example/dort.webm");
    await h.click("#deny");
    await b.click("#deny");
    await a.waitForSelector("#notice:has-text('kabul edilmedi')");
    for (const p of [h, a, b])
      await p.waitForSelector("#approval", { state: "hidden" });
    await plays("uc");
    // Someone leaves in the middle of a vote: the rest are enough.
    await type(b, "!oynat https://video.example/bes.webm");
    await h.waitForSelector("#approval:not([hidden])");
    await h.click("#deny");
    await a.click("#exit");
    await b.waitForSelector("#approval", { state: "hidden" });
    await people(b, 2);
    await plays("uc", [h, b]);
    // Without the password again the link is enough, also for those already
    // looking at the question.
    const c = await open(url, "Ece");
    await c.waitForSelector("#locked[open]");
    await h.click("#invite");
    await h.click("#lockOff");
    await h.click("#share .close");
    await people(c, 3);
    assert(await c.isHidden("#locked"));
    assert.deepEqual(errors, []);
    console.log("The room votes on replacing the video");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
