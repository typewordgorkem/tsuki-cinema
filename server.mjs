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
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(self)",
    "X-Frame-Options": "DENY",
  });
  next();
});
app.get("/web/mode.mjs", (_, res) => {
  const { TURN_URL, TURN_SECRET, TURN_ONLY } = process.env;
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
      "export const local=true; export const relay=" + JSON.stringify(relay),
    );
});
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
  () => console.log("Tsuki Cinema listening on", server.address().port),
);
