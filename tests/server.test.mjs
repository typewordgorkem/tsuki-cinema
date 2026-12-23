import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const start = async (env) => {
  const run = spawn("node", ["server.mjs"], {
    env: { ...process.env, PORT: 0, ...env },
  });
  const [line] = await once(run.stdout, "data");
  return {
    run,
    at:
      "127.0.0.1:" +
      String(line)
        .match(/\d+\s*$/)[0]
        .trim(),
  };
};
test("broken signaling messages do not stop the server", async () => {
  const { run, at } = await start();
  try {
    for (const [i, text] of ["{", "null", "5", "[]", '{"type":1}'].entries()) {
      const ws = new WebSocket(
        `ws://${at}/signal/peerjs?key=peerjs&id=bad${i}&token=t`,
      );
      await once(ws, "message");
      ws.send(text);
      await new Promise((r) => setTimeout(r, 80));
      ws.close();
      assert.equal(run.exitCode, null, "server stopped after " + text);
    }
    assert((await fetch(`http://${at}/`)).ok);
  } finally {
    run.kill();
  }
});
test("only the browser that opened a room can host it", async () => {
  const { run, at } = await start();
  const opens = (id, token) =>
    new Promise((resolve) => {
      const ws = new WebSocket(
        `ws://${at}/signal/peerjs?key=peerjs&id=${id}&token=${token}`,
      );
      ws.onmessage = () => ws.close();
      ws.onclose = (e) => resolve(e.code !== 1006);
    });
  try {
    // A page from an older version opens its room but reserves nothing.
    assert(await opens("tsuki-room", "old"));
    assert(await opens("tsuki-room", "mine.1"));
    assert(!(await opens("tsuki-room", "old")));
    assert(!(await opens("tsuki-room", "other.1")));
    assert(await opens("tsuki-room", "mine.2"));
    assert(await opens("guest", "a"));
    assert(await opens("guest", "b"));
  } finally {
    run.kill();
  }
});
test("errors do not show the server's folders", async () => {
  const { run, at } = await start({ MEDIA_URL: "http://127.0.0.1:9" });
  try {
    const r = await fetch(`http://${at}/media/live/${"a".repeat(32)}/whip`, {
      method: "POST",
      headers: { "content-type": "application/sdp" },
      body: "x".repeat(400000),
    });
    assert.equal(r.status, 413);
    assert(!(await r.text()).includes("node_modules"));
  } finally {
    run.kill();
  }
});
test("the server stops promptly when asked", async () => {
  const { run } = await start();
  run.kill("SIGTERM");
  assert.deepEqual(await once(run, "exit"), [0, null]);
});
