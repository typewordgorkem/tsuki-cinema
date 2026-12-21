// OBS streams through the MediaMTX relay: ffmpeg stands in for OBS and
// publishes over WHIP; host and guest play it over WHEP. Needs the server
// started with MEDIA_URL, a running MediaMTX and ffmpeg.
const { chromium } = require("playwright"),
  { spawn } = require("node:child_process"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  let ff, obs;
  try {
    const pages = [];
    for (let i = 0; i < 2; i++) {
      const ctx = await b.newContext({ locale: "tr-TR" });
      await ctx.addInitScript(() =>
        localStorage.setItem("tsuki-profile", '{"name":"Test","avatar":1}'),
      );
      // Keep a handle on peer connections to read playout stats.
      await ctx.addInitScript(() => {
        const Native = RTCPeerConnection;
        window.tsukiPeers = new Set();
        window.RTCPeerConnection = class extends Native {
          constructor(...a) {
            super(...a);
            window.tsukiPeers.add(this);
          }
        };
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(30000);
      pages.push(p);
    }
    const [h, g] = pages;
    await h.goto(process.env.BASE || "http://127.0.0.1:8374/");
    await h.click("#invite");
    await g.goto(await h.inputValue("#address"));
    await h.click("#share .close");
    await g.waitForSelector("body.online");
    await h.click("#cast");
    await h.click("#studioBox summary");
    const whip = await h.inputValue("#whip");
    assert.match(whip, /\/media\/live\/[0-9a-f]{32}\/whip$/);
    // The path is kept per browser, so OBS keeps working in the next room.
    assert.equal(
      await h.evaluate(() => localStorage.getItem("tsuki-obs")),
      whip.split("/").at(-2),
    );
    await h.click("#studioStart");
    await g.waitForSelector("#stats:has-text('OBS yayını bekleniyor')");
    if (process.env.ENCODER) {
      // ffmpeg 8 can publish like OBS; ENCODER=nvenc uses the NVIDIA chip.
      ff = spawn("ffmpeg", [
        ...["-hide_banner", "-loglevel", "error", "-re"],
        ...["-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30"],
        ...["-f", "lavfi", "-i", "sine=frequency=440"],
        ...(process.env.ENCODER === "nvenc"
          ? ["-c:v", "h264_nvenc", "-preset", "p1", "-tune", "ull"]
          : [
              "-c:v",
              "libx264",
              "-preset",
              "ultrafast",
              "-tune",
              "zerolatency",
            ]),
        ...["-profile:v", "baseline", "-bf", "0", "-g", "60", "-b:v", "4M"],
        ...["-c:a", "libopus", "-ar", "48000", "-ac", "2", "-f", "whip", whip],
      ]);
      ff.stderr.pipe(process.stderr);
    } else {
      // Otherwise a third browser publishes H.264 over WHIP as OBS would.
      obs = await (await b.newContext({ locale: "tr-TR" })).newPage();
      await obs.goto(process.env.BASE || "http://127.0.0.1:8374/");
      await obs.evaluate(async (whip) => {
        const canvas = Object.assign(document.createElement("canvas"), {
          width: 1280,
          height: 720,
        });
        const g2 = canvas.getContext("2d");
        setInterval(() => {
          g2.fillStyle =
            "#" +
            ((Math.random() * 0xffffff) | 0).toString(16).padStart(6, "0");
          g2.fillRect(0, 0, 1280, 720);
        }, 33);
        const ear = new AudioContext(),
          tone = ear.createOscillator(),
          out = ear.createMediaStreamDestination();
        tone.connect(out);
        tone.start();
        const stream = canvas.captureStream(30);
        stream.addTrack(out.stream.getAudioTracks()[0]);
        const pc = new RTCPeerConnection();
        for (const t of stream.getTracks()) {
          const tr = pc.addTransceiver(t, { direction: "sendonly" });
          if (t.kind === "video")
            tr.setCodecPreferences(
              RTCRtpSender.getCapabilities("video").codecs.filter(
                (c) => c.mimeType === "video/H264",
              ),
            );
        }
        await pc.setLocalDescription();
        await new Promise((r) => {
          pc.onicegatheringstatechange = () =>
            pc.iceGatheringState === "complete" && r();
          setTimeout(r, 1500);
        });
        const r = await fetch(whip, {
          method: "POST",
          headers: { "content-type": "application/sdp" },
          body: pc.localDescription.sdp,
        });
        if (!r.ok) throw new Error("WHIP " + r.status);
        await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
      }, whip);
    }
    for (const p of pages)
      await p.waitForFunction(
        () => {
          const v = document.querySelector("#film");
          return v.videoWidth === 1280 && !v.paused && v.currentTime > 1;
        },
        null,
        { timeout: 40000 },
      );
    assert.equal(
      await h.evaluate(() => document.querySelector("#film").muted),
      true,
    );
    assert.equal(
      await g.evaluate(() => document.querySelector("#film").muted),
      false,
    );
    await g.waitForSelector("#stats:has-text('720p')");
    // Time a frame waits in the guest's playout buffer, a floor for delay.
    const buffer = await g.evaluate(async () => {
      for (const pc of window.tsukiPeers)
        for (const r of (await pc.getStats()).values())
          if (
            r.type === "inbound-rtp" &&
            r.kind === "video" &&
            r.frameHeight === 720
          )
            return Math.round(
              (r.jitterBufferDelay / r.jitterBufferEmittedCount) * 1000,
            );
    });
    console.log(
      "Guest sees",
      await g.innerText("#stats"),
      "· buffer",
      buffer,
      "ms",
    );
    await h.click("#stop");
    await g.waitForSelector("#welcome:not([hidden])");
    console.log("OBS stream relayed to the room and stopped");
  } finally {
    ff?.kill();
    await b.close();
  }
})();
