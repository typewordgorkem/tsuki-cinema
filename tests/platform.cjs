const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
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
      p.setDefaultTimeout(20000);
    }
    for (const p of [h, g])
      await p
        .context()
        .route("https://www.netflix.com/**", (r) =>
          r.fulfill({ contentType: "text/html", body: "Test player" }),
        );
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await h.waitForSelector("body.online");
    assert.equal(await g.innerText("#follow"), "Film sekmesi hazırla");
    const first = g.waitForEvent("popup");
    await g.click("#follow");
    const spare = await first;
    assert.equal(await g.innerText("#follow"), "✓ Film sekmesi hazır");
    // Pressing again closes the prepared tab.
    const closed = spare.waitForEvent("close");
    await g.click("#follow");
    await closed;
    assert.equal(await g.innerText("#follow"), "Film sekmesi hazırla");
    const wait = g.waitForEvent("popup");
    await g.click("#follow");
    const follower = await wait;
    await h.click("#choose");
    const opened = h.waitForEvent("popup");
    await h.getByRole("button", { name: "Netflix", exact: true }).click();
    const owner = await opened;
    for (const p of [owner, follower])
      await p.waitForURL("https://www.netflix.com/login");
    await h.click("#change");
    await h.fill("#url", "https://www.netflix.com/watch/1234?track=secret");
    await h.click("#urlForm button");
    for (const p of [h, g]) {
      await p.waitForSelector("#platformPanel");
      assert.equal(
        await p.getAttribute("#serviceLink", "href"),
        "https://www.netflix.com/watch/1234",
      );
      assert(await p.isHidden("#film"));
      assert(await p.isHidden("#youtube"));
    }
    await g.click("#count");
    await h.waitForFunction(
      () => document.getElementById("count").textContent === "3",
    );
    await h.click("#change");
    await h.click("#anySite");
    await h.waitForSelector("#serviceLink", { state: "hidden" });
    console.log("Platform handoff, countdown and universal fallback passed");
  } finally {
    await b.close();
  }
})();
