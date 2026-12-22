// Two local browsers share a clock. Identify each synthetic microphone tone by
// frequency so dropped packets can't shift every following measurement.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
(async () => {
  const browser = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
    ],
  });
  try {
    const ctx = await browser.newContext({ locale: "en-US" });
    await ctx.addInitScript((relay) => {
      localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}');
      window.pcs = [];
      window.RTCPeerConnection = class extends RTCPeerConnection {
        constructor(config) {
          super(
            relay && (relay === "both" || location.hash)
              ? { ...config, iceTransportPolicy: "relay" }
              : config,
          );
          pcs.push(this);
        }
      };
    }, process.env.RELAY);
    const h = await ctx.newPage(),
      g = await ctx.newPage();
    for (const p of [h, g]) {
      p.on("pageerror", (e) => console.log(e.message));
      p.setDefaultTimeout(13000);
    }
    await h.addInitScript(() => {
      const d = navigator.mediaDevices,
        capture = d.getUserMedia.bind(d);
      d.getUserMedia = async (opts) => {
        if (!opts.audio || opts.video) return capture(opts);
        const ctx = new AudioContext(),
          dest = ctx.createMediaStreamDestination();
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        gain.gain.value = 0.2;
        osc.frequency.value = 300;
        osc.connect(gain).connect(dest);
        osc.start();
        window.beep = (i) =>
          osc.frequency.setValueAtTime(500 + i * 150, ctx.currentTime);
        return dest.stream;
      };
      d.getDisplayMedia = async ({ video }) => {
        const c = document.createElement("canvas");
        c.width = video.width.ideal;
        c.height = video.height.ideal;
        const x = c.getContext("2d"),
          stream = c.captureStream(video.frameRate.ideal);
        x.scale(c.width / 1920, c.height / 1080);
        function paint() {
          for (let i = 0; i < 360; i++) {
            x.fillStyle =
              "hsl(" + Math.floor(Math.random() * 360) + " 60% 50%)";
            x.fillRect((i % 24) * 80, Math.floor(i / 24) * 72, 80, 72);
          }
          if (stream.active) requestAnimationFrame(paint);
        }
        paint();
        return stream;
      };
    });
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await g.waitForSelector("body.online");
    await h.click("#mic");
    await h.waitForFunction(() => window.beep !== undefined);
    await g.waitForFunction(() =>
      document
        .querySelector(".peer audio")
        ?.srcObject?.getAudioTracks()
        .some((t) => !t.muted),
    );
    await g.evaluate(() => {
      const ctx = new AudioContext(),
        src = ctx.createMediaStreamSource(
          document.querySelector(".peer audio").srcObject,
        ),
        an = ctx.createAnalyser();
      an.fftSize = 1024;
      an.smoothingTimeConstant = 0;
      src.connect(an);
      window.audio = {};
      window.chat = {};
      const bins = new Uint8Array(an.frequencyBinCount);
      setInterval(() => {
        an.getByteFrequencyData(bins);
        const peak = Math.max(...bins);
        if (peak < 150) return;
        const hz = (bins.indexOf(peak) * ctx.sampleRate) / an.fftSize;
        const id = Math.round((hz - 500) / 150);
        if (Math.abs(hz - 500 - id * 150) < 40) audio[id] ??= Date.now();
      }, 8);
      new MutationObserver((records) => {
        for (const r of records)
          for (const n of r.addedNodes)
            chat[n.lastChild.textContent] = Date.now();
      }).observe(document.querySelector("#messages"), { childList: true });
    });
    const probe = async (start, n) => {
      const times = await h.evaluate(
        async ({ start, n }) => {
          const out = {};
          for (let i = start; i < start + n; i++) {
            out[i] = Date.now();
            beep(i);
            document.querySelector("#chatText").value = String(i);
            document.querySelector("#chatForm").requestSubmit();
            await new Promise((r) => setTimeout(r, 700));
          }
          return out;
        },
        { start, n },
      );
      return times;
    };
    const report = async (times) => {
      const result = await g.evaluate(async (times) => {
        const paths = [];
        for (const pc of pcs) {
          const stats = await pc.getStats();
          for (const s of stats.values())
            if (s.type === "transport" && s.selectedCandidatePairId) {
              const pair = stats.get(s.selectedCandidatePairId),
                c = stats.get(pair.localCandidateId),
                r = stats.get(pair.remoteCandidateId);
              paths.push([
                c.candidateType,
                r.candidateType,
                c.relayProtocol || c.protocol,
                Math.round(pair.currentRoundTripTime * 1000),
              ]);
            }
        }
        return {
          paths,
          ...Object.fromEntries(
            ["audio", "chat"].map((key) => [
              key,
              Object.entries(times).map(([i, t]) => window[key][i] - t),
            ]),
          ),
        };
      }, times);
      console.log(JSON.stringify(result));
      return result;
    };
    await h.waitForTimeout(1200);
    const first = await probe(0, 5);
    await h.waitForTimeout(1300);
    const baseline = await report(first);
    assert(
      baseline.audio.filter(Number.isFinite).length >= 4 &&
        baseline.chat.filter(Number.isFinite).length >= 4,
    );
    await h.click("#cam");
    await h.click("#cast");
    await h.locator("#castOptions").evaluate((d) => (d.open = true));
    if (process.env.QUALITY)
      await h.selectOption("#quality", process.env.QUALITY);
    await h.click("#display");
    await g.waitForFunction(
      () => document.querySelector("#film").videoWidth > 0,
    );
    await h.waitForTimeout(Number(process.env.WARMUP || 3500));
    if (process.env.TSUKI_NETNS === "1") {
      assert(process.env.ORIGINAL_NETNS);
      assert.notEqual(
        require("node:fs").readlinkSync("/proc/self/ns/net"),
        process.env.ORIGINAL_NETNS,
      );
      execFileSync("tc", [
        "qdisc",
        "replace",
        "dev",
        "lo",
        "root",
        "netem",
        "limit",
        "700",
        "delay",
        "18ms",
        "rate",
        process.env.RATE || "2mbit",
      ]);
    }
    const times = await probe(5, 22);
    console.log(await h.innerText("#stats"));
    await h.waitForTimeout(4500);
    const result = await report(times);
    if (process.env.CHECK_UI) {
      await g.click("#info");
      await g.waitForFunction(() =>
        document.getElementById("paths").innerText.includes("Delay"),
      );
      console.log(await g.innerText("#paths"));
    }
    for (const key of ["audio", "chat"]) {
      const received = result[key].filter(Number.isFinite);
      assert(received.length >= 11, "Too few " + key + " samples");
      if (process.env.LIMIT) {
        assert.equal(received.length, 22, "Missing " + key + " samples");
        assert(
          Math.max(...received) < Number(process.env.LIMIT),
          key + " deadline exceeded",
        );
      }
    }
  } finally {
    await browser.close();
  }
})();
