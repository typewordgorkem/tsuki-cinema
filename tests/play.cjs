const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    const h = await b.newPage({ locale: "tr-TR" }),
      g = await b.newPage({ locale: "tr-TR" });
    const late = await b.newPage({ locale: "tr-TR" });
    for (const p of [h, g, late])
      await p.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
    for (const p of [h, g, late]) {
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
    await g.addInitScript(() => {
      navigator.mediaDevices.getDisplayMedia = () =>
        navigator.mediaDevices.getUserMedia({ video: true });
    });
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
    // A link that does not play leaves the running film alone.
    await h.route("https://video.example/broken.webm", (r) =>
      r.fulfill({ status: 404, body: "" }),
    );
    await h.click("#change");
    await h.fill("#url", "https://video.example/broken.webm");
    await h.click("#urlForm button");
    await h.waitForSelector("#warning:not(:empty)");
    await h.click("#picker .close");
    for (const p of [h, g])
      assert.match(
        await p.evaluate(() => document.getElementById("film").src),
        /movie/,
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
    await h.fill("#url", "https://www.netflix.com/watch/123");
    await h.click("#enqueue");
    assert(await h.isVisible("#warning"));
    await h.click("#picker .close");
    await g.click("#change");
    await g.fill("#url", "https://video.example/movie.webm#second");
    await g.click("#enqueue");
    await h.waitForFunction(
      () => document.querySelector("#queue").children.length === 1,
    );
    await g.fill("#url", "https://video.example/movie.webm#replacement");
    await g.click("#urlForm button");
    await h.click("#deny");
    await g.waitForFunction(() =>
      document.body.innerText.includes("İsteğin kabul edilmedi"),
    );
    await h.setInputFiles("#subsFile", {
      name: "film.srt",
      mimeType: "text/plain",
      buffer: Buffer.from("1\n00:00:00,000 --> 00:01:00,000\nTest caption\n"),
    });
    for (const cancel of [true, false]) {
      await g.click("#cast");
      await h.waitForSelector("#approval");
      assert(!(await g.isVisible("#broadcast")));
      await h.click("#accept");
      if (cancel) {
        await g.click("#broadcast .close");
      } else {
        await g.click("#display");
        await h.waitForFunction(
          () =>
            document.querySelector("#film").srcObject?.videoWidth ||
            (document.querySelector("#film").srcObject &&
              document.querySelector("#film").videoWidth),
        );
        await late.goto(await h.inputValue("#address"));
        await late.waitForFunction(
          () => document.querySelector("#film").srcObject,
        );
        await g.click("#stop");
      }
      for (const p of cancel ? [h, g] : [h, g, late]) {
        await p.waitForFunction(() => {
          const v = document.querySelector("#film");
          return (
            v.paused &&
            Math.abs(v.currentTime - 5) < 0.3 &&
            document.querySelector("#caption").innerText === "Test caption"
          );
        });
        assert.equal(await p.locator("#queue li").count(), 1);
      }
    }
    console.log(
      "Guest queue, denial, cancellation and paused return with subtitles passed",
    );
    await h.locator("#film").evaluate((v) => {
      v.currentTime = v.duration - 0.3;
      return v.play();
    });
    for (const page of [h, g])
      await page.waitForFunction(() => {
        const v = document.querySelector("#film");
        return v.src.endsWith("#second") && v.currentTime > 0 && !v.paused;
      });
    await h.click("#change");
    await h.setInputFiles("#file", process.env.MOVIE);
    await h.locator("#film").evaluate((v) => v.play());
    await g.waitForFunction(() => {
      const v = document.querySelector("#film");
      return v.srcObject && v.videoWidth > 0 && v.currentTime > 0.1;
    });
    await g.click("#toggleFile");
    await h.waitForFunction(() => document.querySelector("#film").paused);
    await g.waitForSelector("#toggleFile:has-text('Oynat')");
    await g.click("#skipFile");
    await h.waitForFunction(
      () => document.querySelector("#film").currentTime >= 10,
    );
    await g.click("#rewind");
    await h.waitForFunction(
      () => document.querySelector("#film").currentTime < 10,
    );
    // The guest sees where the film is and may jump anywhere.
    await g.waitForFunction(() =>
      /^0:0\d \/ \d+:\d\d$/.test(document.querySelector("#fileTime").value),
    );
    await g.locator("#fileSeek").evaluate((r) => {
      r.value = 12;
      r.dispatchEvent(new Event("change"));
    });
    await h.waitForFunction(
      () => document.querySelector("#film").currentTime === 12,
    );
    await g.waitForFunction(() =>
      document.querySelector("#fileTime").value.startsWith("0:12"),
    );
    await g.focus("#fileSeek");
    await g.keyboard.press("Home");
    await h.waitForFunction(
      () => document.querySelector("#film").currentTime < 1,
    );
    await g.click("#toggleFile");
    await h.waitForFunction(() => !document.querySelector("#film").paused);
    console.log("File stream and guest controls passed");
    // Subtitles reach the guest and follow the sender's time.
    await h.click("#subs", { trial: true });
    // Anyone may add them; the sender passes them on.
    await g.setInputFiles("#subsFile", {
      name: "film.srt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "1\n00:00:00,000 --> 00:01:00,000\nMerhaba <b>dünya</b>\n",
      ),
    });
    for (const p of [h, g])
      await p.waitForFunction(
        () =>
          document.getElementById("caption").textContent === "Merhaba dünya",
      );
    await g.click("#later");
    assert.equal(await g.innerText("#delay"), "+0.5 sn");
    assert.equal(await h.innerText("#delay"), "0 sn");
    await g.click("#captions");
    assert(await g.isHidden("#caption"));
    assert(await h.isVisible("#caption"));
    await g.keyboard.press("c");
    await g.waitForSelector("#caption");
    // The k key pauses the sender's film.
    await h.keyboard.press("k");
    await h.waitForFunction(() => document.querySelector("#film").paused);
    console.log("Subtitles and keys passed");
    await g.click("#cast");
    await h.waitForSelector("#approval");
    await late.click("#cast");
    await late.waitForFunction(() =>
      document
        .querySelector("#notice")
        .innerText.includes("Önce açık olan istek"),
    );
    await h.click("#accept");
    await g.click("#display");
    await h.waitForFunction(() => document.querySelector("#film").srcObject);
    await g.click("#exit");
    await h.waitForFunction(() => {
      const v = document.querySelector("#film");
      return v.src.startsWith("blob:") && v.paused && v.readyState >= 2;
    });
    await late.waitForSelector("#fileControls");
    console.log(
      "Concurrent request rejected and local file restored after guest left",
    );
    // A film somebody queued stays when that person is gone.
    await late.click("#change");
    await late.fill("#url", "https://video.example/movie.webm");
    await late.click("#enqueue");
    await late.click("#picker .close");
    await h.waitForFunction(
      () => document.querySelector("#queue").children.length === 1,
    );
    await h.click("#change");
    await h.click('#queue [data-i18n="queue.play"]');
    const watching = (p) =>
      p.waitForFunction(() => {
        const v = document.querySelector("#film");
        return v.src.endsWith("movie.webm") && v.readyState >= 2 && !v.hidden;
      });
    await watching(h);
    await late.close();
    await h.waitForSelector('body[data-people="1"]');
    await h.waitForTimeout(500);
    await watching(h);
    // It also comes back when the host reloads while sharing over it.
    await h.locator("#film").evaluate((v) => {
      v.pause();
      v.currentTime = 7;
    });
    await h.evaluate(() => {
      navigator.mediaDevices.getDisplayMedia = () =>
        navigator.mediaDevices.getUserMedia({ video: true });
    });
    await h.click("#cast");
    await h.click("#display");
    await h.waitForFunction(() => document.querySelector("#film").srcObject);
    h.on("dialog", (d) => d.accept());
    await h.reload();
    await watching(h);
    await h.waitForFunction(
      () => Math.abs(document.querySelector("#film").currentTime - 7) < 1,
    );
    console.log("A queued film outlives its owner and a reload");
  } finally {
    await b.close();
  }
})();
