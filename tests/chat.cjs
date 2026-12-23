// Chat: links, emoji, people's own emotes, avatars and the preview.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const dot = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
(async () => {
  const browser = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
    ],
  });
  try {
    const errors = [];
    const open = async (url, name, avatar) => {
      const ctx = await browser.newContext({
        locale: "tr-TR",
        viewport: { width: 1280, height: 760 },
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(
        (me) => localStorage.setItem("tsuki-profile", me),
        JSON.stringify({ name, avatar }),
      );
      await p.goto(url);
      return p;
    };
    const h = await open(process.env.BASE || "http://127.0.0.1:8374/", "Ay", 0),
      g = await open(await h.inputValue("#address"), "Tilki", 1);
    await h.waitForSelector("body.online");
    await g.waitForSelector("body.online");
    const say = async (p, text) => {
      await p.fill("#chatText", text);
      await p.press("#chatText", "Enter");
    };
    const last = (p, part) => p.locator("#messages li").last().locator(part);

    // The preview names the sender, shows the start and opens the chat.
    await g.click("#talk");
    await say(g, "Selam " + "uzun ".repeat(60));
    await h.waitForSelector("#peek:not([hidden])");
    assert.equal(await h.innerText("#peek strong"), "Tilki");
    assert.equal(await h.innerText("#peek .avatar"), "🦊");
    const line = await h.locator("#peek span").textContent();
    assert(line.startsWith("Selam") && line.length <= 120);
    await h.click("#peek");
    assert(await h.isVisible("#chat"));
    assert(await h.isHidden("#peek"));
    assert.equal(await h.evaluate(() => document.activeElement.id), "chatText");

    // Reading older messages, a new one waits behind a button.
    for (let i = 0; i < 12; i++) await say(h, "eski " + "satır ".repeat(60));
    const top = () => h.locator("#messages").evaluate((l) => l.scrollTop);
    await h.locator("#messages").evaluate((l) => (l.scrollTop = 0));
    await h.waitForTimeout(100);
    await say(g, "yeni");
    await h.waitForSelector("#chatNew:not([hidden])");
    await h.evaluate(() => document.body.classList.remove("none"));
    assert.equal(await top(), 0);
    await h.click("#chatNew");
    assert((await top()) > 100);
    assert(await h.isHidden("#chatNew"));
    for (const p of [h, g])
      await p.evaluate(() => {
        const list = [...document.querySelectorAll("#messages li")];
        list.slice(1).forEach((li) => li.remove());
      });

    // Sender, picture and text are separate; an address is a safe link.
    await say(g, "<img src=x onerror=alert(1)> https://example.org/a?b=1.");
    const a = last(h, ".body a");
    await a.waitFor();
    assert.equal(await last(h, ".sender strong").innerText(), "Tilki");
    assert.equal(await last(h, ".avatar").innerText(), "🦊");
    assert.equal(await a.getAttribute("href"), "https://example.org/a?b=1");
    assert.equal(await a.getAttribute("target"), "_blank");
    assert.equal(await a.getAttribute("rel"), "noopener noreferrer");
    assert.equal(await last(h, ".body img").count(), 0);
    await say(g, "javascript:alert(1) data:text/html,x");
    await h.waitForFunction(
      () => document.querySelectorAll("#messages li").length === 3,
    );
    assert.equal(await last(h, ".body a").count(), 0);

    // Emoji from the panel, by name, and from the suggestions.
    await g.click("#emojiOpen");
    await g.click("#emojiList [aria-label=popcorn]");
    assert.equal(await g.inputValue("#chatText"), "🍿");
    await g.press("#chatText", "Escape");
    assert(await g.isHidden("#emojiBox"));
    assert(await g.isVisible("#chat"));
    await g.fill("#chatText", "");
    await g.locator("#chatText").pressSequentially("iyi :roc");
    await g.waitForSelector("#emojiHints button");
    await g.press("#chatText", "Enter");
    assert.equal(await g.inputValue("#chatText"), "iyi 🚀 ");
    await g.locator("#chatText").pressSequentially(":fire:");
    await g.press("#chatText", "Enter");
    await h.waitForFunction(
      () => document.querySelectorAll("#messages li").length === 4,
    );
    assert.equal(await last(h, ".body").innerText(), "iyi 🚀 🔥");

    // A person's own emote reaches everyone, latecomers too, and is kept.
    await g.click("#emojiOpen");
    await g.fill("#emoteName", "fire");
    await g.setInputFiles("#emoteFile", {
      name: "a.png",
      mimeType: "image/png",
      buffer: dot,
    });
    await g.waitForSelector("#emoteNote:not(:empty)");
    await g.fill("#emoteName", "nokta");
    await g.setInputFiles("#emoteFile", {
      name: "a.png",
      mimeType: "image/png",
      buffer: dot,
    });
    await g.click("#ownEmotes [aria-label=nokta]");
    await g.press("#chatText", "Enter");
    await last(h, ".body img.emote").waitFor();
    assert.equal(await last(h, ".body img").getAttribute("alt"), ":nokta:");
    const late = await open(await h.inputValue("#address"), "Geç", 2);
    await late.waitForSelector('body.online[data-people="3"]');
    await late.click("#talk");
    await late.click("#emojiOpen");
    await late.waitForSelector("#ownEmotes [aria-label=nokta]");
    assert.equal(await late.locator("#ownEmotes .drop").count(), 0);
    if (process.env.SHOTS)
      (await h.screenshot({ path: process.env.SHOTS + "chat.png" }),
        await g.click("#emojiOpen"),
        await g.screenshot({ path: process.env.SHOTS + "emoji.png" }));
    await g.reload();
    await g.waitForSelector("body.online");
    await g.click("#talk");
    await g.click("#emojiOpen");
    await g.hover("#ownEmotes span");
    await g.click("#ownEmotes .drop");
    await g.click("#ownEmotes .drop:text('Sil?')");
    await late.waitForFunction(
      () => !document.querySelector("#ownEmotes [aria-label=nokta]"),
    );
    assert.deepEqual(errors, []);
    console.log("Links, emoji, emotes, avatars and the preview work");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
