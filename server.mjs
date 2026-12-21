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
for (const dir of ["web", "vendor"])
  app.use("/" + dir, express.static(root + dir));
app.get("/", (_, res) => res.sendFile(root + "index.html"));
app.use(
  "/signal",
  ExpressPeerServer(server, {
    path: "/",
    allow_discovery: false,
    concurrent_limit: 64,
  }),
);
server.listen(
  Number(process.env.PORT || 8374),
  process.env.HOST || "127.0.0.1",
  () => console.log("Tsuki listening on", server.address().port),
);
