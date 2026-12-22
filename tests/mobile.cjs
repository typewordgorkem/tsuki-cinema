// The room on phone-sized screens, in both languages and themes.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const page = await browser.newPage({
      locale: "tr-TR",
      isMobile: true,
      hasTouch: true,
      colorScheme: "dark",
    });
    page.setDefaultTimeout(15000);
    await page.addInitScript(() =>
      localStorage.setItem(
        "tsuki-profile",
        JSON.stringify({ name: "Ay", avatar: 1 }),
      ),
    );
    await page.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await page.waitForSelector("#friends:not([hidden])");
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
          const boxes = [...document.querySelectorAll("nav button")]
            .map((b) => b.getBoundingClientRect())
            .filter((b) => b.width);
          return {
            language: document.documentElement.lang,
            fits:
              document.documentElement.scrollWidth <= innerWidth &&
              document.querySelector("nav").getBoundingClientRect().bottom <=
                innerHeight + 1,
            enough: boxes.length >= 9,
            reachable: boxes.every(
              (b) =>
                b.width >= 34 &&
                b.height >= 34 &&
                b.left >= 0 &&
                b.right <= innerWidth,
            ),
            apart: boxes.every((a, i) =>
              boxes
                .slice(i + 1)
                .every(
                  (b) =>
                    a.right <= b.left + 1 ||
                    b.right <= a.left + 1 ||
                    a.bottom <= b.top + 1 ||
                    b.bottom <= a.top + 1,
                ),
            ),
          };
        });
        assert.deepEqual(
          result,
          {
            language: lang,
            fits: true,
            enough: true,
            reachable: true,
            apart: true,
          },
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
    console.log("Phone room passed in both languages and themes");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
