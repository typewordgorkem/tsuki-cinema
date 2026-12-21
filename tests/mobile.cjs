// Test the published preview layout, including narrow iOS-style viewports.
const { chromium, webkit } = require("playwright");
const express = require("express");
const assert = require("node:assert/strict");

(async () => {
  const server = express().use(express.static("_site")).listen(0, "127.0.0.1");
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const page = await browser.newPage({
      locale: "tr-TR",
      isMobile: true,
      hasTouch: true,
      colorScheme: "dark",
    });
    const base =
      process.env.DEMO || "http://127.0.0.1:" + server.address().port + "/";
    await page.goto(base);
    await page.waitForSelector("body.online");
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [394, 675],
      [430, 820],
      [568, 320],
      [852, 393],
    ]) {
      await page.setViewportSize({ width, height });
      for (const lang of ["tr", "en"]) {
        const scene = await page
          .locator("#welcome")
          .evaluate((el) => getComputedStyle(el).backgroundImage);
        assert(scene.includes(lang === "tr" ? "harbor.svg" : "day.svg"), scene);
        const result = await page.evaluate(() => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect();
          const buttons = [...document.querySelectorAll("nav button")]
            .map((b) => b.getBoundingClientRect())
            .filter((b) => b.width);
          const people = rect("#people");
          return {
            language: document.documentElement.lang,
            fits:
              document.documentElement.scrollWidth <= innerWidth &&
              rect("nav").bottom <= innerHeight + 1,
            row:
              buttons.length === 5 &&
              buttons.every(
                (b, i) =>
                  b.width >= 39 &&
                  b.height >= 39 &&
                  Math.abs(b.y - buttons[0].y) < 3 &&
                  b.right <= innerWidth &&
                  (!i || b.left >= buttons[i - 1].right),
              ),
            aligned:
              Math.abs(rect("#waiting").right - people.right) < 2 &&
              Math.abs(rect("#own").left - people.left) < 2,
            note:
              !matchMedia("(orientation:portrait)").matches ||
              rect("#mode").height > 0,
          };
        });
        assert.deepEqual(
          result,
          { language: lang, fits: true, row: true, aligned: true, note: true },
          JSON.stringify({ width, height, result }),
        );
        await page.click("#lang");
        await page.click("#theme");
      }
    }
    await page.setViewportSize({ width: 394, height: 675 });
    await page.tap("#talk");
    await page.waitForSelector("#chatText");
    await page.tap("#chatClose");
    await page.tap("#change");
    await page.waitForSelector("#picker[open]");
    console.log("Phone preview passed in both languages and themes");
  } finally {
    await browser.close();
    server.close();
  }
})();
