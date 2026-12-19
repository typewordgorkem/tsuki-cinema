const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const h = await b.newPage({ locale: "tr-TR" }),
      g = await b.newPage({ locale: "tr-TR" });
    for (const p of [h, g])
      await p.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
    for (const p of [h, g]) {
      p.on("pageerror", (e) => {
        throw e;
      });
      p.setDefaultTimeout(15000);
      await p.route("https://video.example/movie.webm", (route) => {
        const data = require("fs").readFileSync(process.env.MOVIE),
          offset = Number(
            route
              .request()
              .headers()
              .range?.match(/bytes=(\d+)/)?.[1] || 0,
          );
        return route.fulfill({
          status: 206,
          headers: {
            "accept-ranges": "bytes",
            "content-range":
              "bytes " + offset + "-" + (data.length - 1) + "/" + data.length,
          },
          body: data.subarray(offset),
          contentType: "video/webm",
        });
      });
    }
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await h.waitForSelector("body.online");
    await h.click("#choose");
    await h.fill("#url", "https://video.example/movie.webm");
    await h.click("#urlForm button");
    await g.waitForFunction(
      () => document.getElementById("film").readyState >= 2,
    );
    await h.locator("#film").evaluate((v) => v.play());
    await g.waitForFunction(
      () => document.querySelector("#film").currentTime > 0.6,
    );
    await g.locator("#film").evaluate((v) => {
      v.pause();
      v.currentTime = 5;
    });
    await h.waitForFunction(() => {
      const v = document.querySelector("#film");
      return v.paused && Math.abs(v.currentTime - 5) < 0.3;
    });
    console.log("Play, guest pause and seek passed");
    await h.click("#change");
    await h.setInputFiles("#file", process.env.MOVIE);
    await h.locator("#film").evaluate((v) => v.play());
    await g.waitForFunction(() => {
      const v = document.querySelector("#film");
      return v.srcObject && v.videoWidth > 0 && v.currentTime > 0.1;
    });
    console.log("File stream passed");
  } finally {
    await b.close();
  }
})();
