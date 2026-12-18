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
app.get("/web/mode.mjs", (_, res) =>
  res.type("js").send("export const local = true"),
);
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
