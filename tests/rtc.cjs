const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    args: [
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const page = await browser.newPage({ locale: "tr-TR" });
    page.on("console", (m) => console.log(m.text().slice(0, 120)));
    await page.goto("http://127.0.0.1:8374/web/core.mjs");
    if (!(await page.evaluate(() => !!window.Peer)))
      await page.addScriptTag({ url: "/vendor/peerjs.min.js" });
    console.log(
      await page.evaluate(async () => {
        const { connect, media } = await import("/web/room.mjs");
        const { token } = await import("/web/core.mjs");
        const secret = token();
        return new Promise(async (resolve, reject) => {
          setTimeout(() => reject(Error("No connection")), 22000);
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: true,
          });
          let count = 0;
          async function open(host) {
            let rtc;
            const conn = await connect(secret, host, {
              ready() {
                if (host) open(false);
              },
              join(id, initiator, ice) {
                console.log("online", host);
                rtc = media(
                  initiator,
                  (m) => conn.send({ ...m, to: id }),
                  (i, s) => {
                    if (i) return;
                    for (const t of s.getTracks())
                      t.onunmute = () => {
                        console.log(t.kind, host);
                        if (++count === 4) resolve("camera and audio OK");
                      };
                  },
                  reject,
                  ice,
                );
                rtc.update(0, stream.getVideoTracks()[0]);
                rtc.update(1, stream.getAudioTracks()[0]);
              },
              leave() {},
              message: (m) => rtc.handle(m),
              offline() {},
              busy() {},
              error: console.log,
            });
          }
          open(true);
        });
      }),
    );
  } finally {
    await browser.close();
  }
})();
