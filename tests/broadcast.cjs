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
    // A whole screen may only carry sound without the voices of the call.
    const share = async (surface, restricted, input) => {
      await p.evaluate(
        ([surface, restricted, input]) => {
          const d = navigator.mediaDevices,
            context = (test.context ??= new AudioContext()),
            sound = () =>
              context.createMediaStreamDestination().stream.getAudioTracks()[0];
          test.notices.length = 0;
          d.enumerateDevices = async () =>
            input
              ? [{ deviceId: "g", kind: "audioinput", label: input }]
              : [{ deviceId: "", kind: "audioinput", label: "" }];
          d.getUserMedia = async () =>
            new MediaStream([(test.input = sound())]);
          d.getDisplayMedia = async (opts) => {
            test.opts = opts;
            const stream = document.createElement("canvas").captureStream();
            stream.getVideoTracks()[0].getSettings = () => ({
              displaySurface: surface,
            });
            test.own = null;
            if (opts.systemAudio === "include" || surface === "browser") {
              test.own = sound();
              test.own.getSettings = () => ({ restrictOwnAudio: restricted });
              stream.addTrack(test.own);
            }
            return stream;
          };
        },
        [surface, restricted, input],
      );
      await p.click("#display");
      await p.waitForFunction(() => !document.querySelector("#broadcast").open);
      const result = await p.evaluate(() => {
        const [track] = test.player.stream.getAudioTracks(),
          from = !track ? "none" : track === test.own ? "own" : "input",
          ended = test.own?.readyState === "ended";
        test.player.stream.getTracks().forEach((t) => t.stop());
        test.player.stream = null;
        return { from, ended, notices: test.notices.join() };
      });
      await p.click("#cast");
      return result;
    };
    // Recent Windows and macOS, then everything else.
    assert.equal((await share("monitor", true)).from, "own");
    for (const answer of [false, undefined]) {
      const refused = await share("monitor", answer);
      assert.equal(refused.from, "none");
      assert(refused.ended);
      assert.match(refused.notices, /avoid an echo/);
    }
    assert.equal((await share("browser", false)).from, "own");
    // The plain helper input carries the call, so it is never added unasked.
    assert.equal(
      (await share("monitor", false, "Tsuki_Game_Audio")).from,
      "none",
    );
    const clean = await share("monitor", false, "Tsuki_Game_Audio_Clean");
    assert.deepEqual([clean.from, clean.notices], ["input", ""]);
    assert.equal(
      (await share("browser", false, "Tsuki_Game_Audio_Clean")).from,
      "own",
    );
    assert.equal(
      (await share("window", false, "Tsuki_Game_Audio_Clean")).from,
      "none",
    );
    assert.deepEqual(errors, []);
    console.log(
      "Device reuse, cancellation, denied audio, echo-free sound, codec fallback and slow probes passed",
    );
  } finally {
    await b.close();
  }
})();
