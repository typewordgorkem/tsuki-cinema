// Exercise capture races and codec decisions independently of the CI machine's GPU.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ locale: "en-US" });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/web/app.mjs", (r) =>
      r.fulfill({ body: "", contentType: "text/javascript" }),
    );
    await p.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await p.evaluate(async () => {
      const { broadcast } = await import("./web/broadcast.mjs");
      window.test = { calls: 0, limits: [], probes: [], notices: [] };
      const d = navigator.mediaDevices;
      d.enumerateDevices = async () => [
        { deviceId: "a", kind: "audioinput", label: "Game" },
        { deviceId: "v", kind: "videoinput", label: "OBS Virtual Camera" },
      ];
      d.getUserMedia = async () => {
        test.calls++;
        throw new DOMException("", "NotAllowedError");
      };
      d.getDisplayMedia = async (opts) => {
        test.opts = opts;
        if (test.cancel) throw new DOMException("", "AbortError");
        return (test.display = document
          .createElement("canvas")
          .captureStream());
      };
      RTCRtpSender.getCapabilities = () => ({
        codecs: ["AV1", "H264", "VP8"].map((name) => ({
          mimeType: "video/" + name,
        })),
      });
      navigator.mediaCapabilities.encodingInfo = async ({ video }) => {
        test.probes.push(video);
        if (test.stall) return new Promise(() => {});
        if (test.throws) throw Error("probe unavailable");
        return {
          supported: true,
          powerEfficient:
            (test.codec || "").includes(video.contentType.slice(6)) ||
            test.slow,
          smooth: !(test.slow && video.contentType === "video/AV1"),
        };
      };
      const picker = document.getElementById("broadcast");
      test.player = {
        requestScreen: () => picker.showModal(),
        cancelScreen() {},
        screen(stream) {
          this.stream = stream;
          test.limits.push(stream.limits);
        },
      };
      broadcast({
        player: test.player,
        link: () => null,
        toast: (m) => test.notices.push(m),
      });
    });
    await p.click("#cast");
    await p.locator("#castOptions").evaluate((d) => (d.open = true));
    await p.click("#devices");
    await p.waitForSelector("#obsStart");
    await p.selectOption("#sound", "a");
    await p.click("#devices");
    await p.waitForSelector("#display:enabled");
    assert.equal(await p.inputValue("#sound"), "a");
    assert.equal(await p.evaluate(() => test.calls), 0);
    await p.click("#display");
    await p.waitForFunction(
      () => test.display?.getVideoTracks()[0].readyState === "ended",
    );
    assert.equal(await p.evaluate(() => test.limits.length), 0);
    assert.equal(await p.evaluate(() => test.opts.audio), false);
    await p.selectOption("#sound", "auto");
    await p.evaluate(() => (test.cancel = true));
    await p.click("#display");
    await p.waitForSelector('#help[data-i18n="cast.cancelled"]');
    await p.evaluate(() => Object.assign(test, { cancel: false, stall: true }));
    await p.click("#display");
    await p.waitForFunction(() => test.probes.length > 0);
    await p.keyboard.press("Escape");
    await p.waitForFunction(
      () => test.display.getVideoTracks()[0].readyState === "ended",
    );
    await p.click("#cast");
    await p.locator("#castOptions").evaluate((d) => (d.open = true));
    await p.selectOption("#quality", "360-15");

    for (const [flags, preferred, expected] of [
      [{ stall: true }, "", ""],
      [{ throws: true }, "", ""],
      [{ codec: "AV1" }, "", "AV1"],
      // Guests without AV1 get H264, so both stay in the list.
      [{ codec: "AV1 H264" }, "", "AV1,H264"],
      [{ slow: true }, "", "H264,VP8"],
      [{ codec: "H264" }, "VP9", "H264"],
      [{ codec: "" }, "", ""],
      [{ codec: "AV1" }, "VP8", "VP8"],
    ]) {
      await p.evaluate(
        (flags) =>
          Object.assign(
            test,
            { stall: false, throws: false, slow: false, probes: [] },
            flags,
          ),
        flags,
      );
      await p.selectOption("#codec", preferred);
      const count = await p.evaluate(() => test.limits.length);
      await p.click("#display");
      await p.waitForFunction(() => !document.querySelector("#broadcast").open);
      const result = await p.evaluate(() => {
        const { player, limits, opts, probes } = test;
        player.stream.getTracks().forEach((t) => t.stop());
        player.stream = null;
        return { limits, opts, probes };
      });
      assert.equal(result.limits.length, count + 1);
      assert.equal(result.limits.at(-1).codecs.join(), expected);
      assert.equal(result.opts.systemAudio, "include");
      assert(
        result.probes.every(
          (v) => v.height === 360 && v.framerate === 15 && v.bitrate === 320000,
        ),
      );
      await p.click("#cast");
      await p.locator("#castOptions").evaluate((d) => (d.open = true));
    }
    assert.deepEqual(errors, []);
    console.log(
      "Device reuse, cancellation, denied audio, codec fallback and slow probes passed",
    );
  } finally {
    await b.close();
  }
})();
