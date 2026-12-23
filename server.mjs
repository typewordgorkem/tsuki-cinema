import { createHmac, randomUUID } from "node:crypto";
import express from "express";
import { ExpressPeerServer } from "peer";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
const app = express();
const root = fileURLToPath(new URL(".", import.meta.url));
const server = createServer(app);
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(self)",
    "X-Frame-Options": "DENY",
  });
  next();
});
app.get("/web/mode.mjs", (_, res) => {
  const { TURN_URL, TURN_SECRET, TURN_ONLY, MEDIA_URL } = process.env;
  let relay = null;
  if (TURN_URL && TURN_SECRET) {
    const username = Math.floor(Date.now() / 1000 + 21600) + ":" + randomUUID();
    const credential = createHmac("sha1", TURN_SECRET)
      .update(username)
      .digest("base64");
    relay = {
      iceServers: [{ urls: TURN_URL.split(","), username, credential }],
      iceTransportPolicy: TURN_ONLY === "1" ? "relay" : "all",
    };
  }
  res
    .set("Cache-Control", "no-store")
    .type("js")
    .send(
      "export const local=true; export const relay=" +
        JSON.stringify(relay) +
        "; export const live=" +
        !!MEDIA_URL +
        "; export const search=" +
        !!process.env.YOUTUBE_KEY +
        "; export const revision=" +
        JSON.stringify(process.env.TSUKI_BUILD || "dev"),
    );
});
// OBS publishes over WHIP and viewers play over WHEP through a MediaMTX
// relay, so the game is encoded once on the streamer's graphics chip.
if (process.env.MEDIA_URL) {
  const media = process.env.MEDIA_URL.replace(/\/$/, "");
  app.use(
    "/media",
    express.raw({ type: "*/*", limit: "256kb" }),
    async (req, res) => {
      // Only room-scoped stream paths and their WHIP/WHEP sessions pass.
      if (!/^\/live\/[0-9a-f]{32}\/wh[ie]p(\/[\w-]+)?$/.test(req.path))
        return res.sendStatus(404);
      if (!["POST", "PATCH", "DELETE", "OPTIONS"].includes(req.method))
        return res.sendStatus(405);
      try {
        const headers = {};
        for (const h of ["content-type", "authorization", "if-match"])
          if (req.headers[h]) headers[h] = req.headers[h];
        const r = await fetch(media + req.path, {
          method: req.method,
          headers,
          body: ["POST", "PATCH"].includes(req.method) ? req.body : undefined,
        });
        for (const h of ["content-type", "etag", "accept-patch", "link"])
          if (r.headers.has(h)) res.set(h, r.headers.get(h));
        const location = r.headers.get("location");
        if (location)
          res.set(
            "location",
            "/media" + new URL(location, media + req.path).pathname,
          );
        res.status(r.status).send(Buffer.from(await r.arrayBuffer()));
      } catch {
        res.sendStatus(502);
      }
    },
  );
}
// YouTube allows 100 searches a day for free, so answers are kept for a day.
if (process.env.YOUTUBE_KEY) {
  const found = new Map(),
    day = 86400000,
    api = process.env.YOUTUBE_API || "https://www.googleapis.com/youtube/v3";
  const plain = (s) =>
    s.replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, c) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[c],
    );
  // Under /web/ because proxies in front of Tsuki may pass only known folders.
  app.get("/web/youtube-search", async (req, res) => {
    const q =
      typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    if (!q) return res.sendStatus(400);
    // Other sites may not spend this room's searches.
    if (!["same-origin", undefined].includes(req.headers["sec-fetch-site"]))
      return res.sendStatus(403);
    const key = q.toLowerCase(),
      old = found.get(key);
    if (old && Date.now() - old.at < day) return res.json(old.list);
    try {
      const r = await fetch(
        api +
          "/search?" +
          new URLSearchParams({
            part: "snippet",
            type: "video",
            videoEmbeddable: "true",
            maxResults: "12",
            q,
          }),
        {
          headers: { "X-Goog-Api-Key": process.env.YOUTUBE_KEY },
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!r.ok) {
        const reason = (await r.json().catch(() => null))?.error?.errors?.[0]
          ?.reason;
        console.error("YouTube search", r.status, reason);
        const full = r.status === 429 || /quota|limit/i.test(reason);
        return res.sendStatus(full ? 429 : 502);
      }
      const list = (await r.json()).items
        .filter((v) => /^[\w-]{11}$/.test(v.id?.videoId))
        .map((v) => ({
          id: v.id.videoId,
          title: plain(v.snippet.title),
          channel: plain(v.snippet.channelTitle),
        }));
      found.set(key, { at: Date.now(), list });
      if (found.size > 300) found.delete(found.keys().next().value);
      res.json(list);
    } catch {
      res.sendStatus(502);
    }
  });
}
for (const dir of ["web", "vendor"])
  app.use("/" + dir, express.static(root + dir));
// The background blur's model is loaded only by people who turn it on.
app.use(
  "/vendor/segment",
  express.static(root + "node_modules/@mediapipe/selfie_segmentation"),
);
app.get("/", (_, res) => res.sendFile(root + "index.html"));
const signal = ExpressPeerServer(server, {
  path: "/",
  allow_discovery: false,
  concurrent_limit: 500,
});
// Without a listener, one broken message would stop the whole server.
signal.on("error", (e) => console.error("signal", e.message));
app.use("/signal", signal);
app.use((e, _req, res, _next) => res.sendStatus(e.status || 500));
// As a container's first process, Node ignores this signal by default.
process.on("SIGTERM", () => process.exit(0));
server.listen(
  Number(process.env.PORT || 8374),
  process.env.HOST || "127.0.0.1",
  () => console.log("Tsuki listening on", server.address().port),
);
