import test from "node:test";
import assert from "node:assert/strict";
import { commands, parse } from "../web/commands.mjs";
test("only an exclamation mark with a word is a command", () => {
  assert.deepEqual(parse("!YouTube  https://a.b "), {
    name: "youtube",
    typed: "YouTube",
    rest: "https://a.b",
  });
  assert.equal(parse("!SIRA x").name, "sira");
  assert.equal(parse("!Çıkar x").name, "cikar");
  for (const text of ["!!!", "selam !youtube x", "! a", "!", "!1"])
    assert.equal(parse(text), null, text);
});
test("commands check who asks and what is asked", async () => {
  const did = [];
  const player = {
    open: (raw) => did.push(raw),
    enqueue: () => false,
    skip: () => false,
    stop() {},
  };
  const make = (host) =>
    commands({ host, player, clear() {}, kick: () => false });
  const guest = make(false),
    host = make(true);
  assert.equal(guest("merhaba"), undefined);
  assert((await guest("!youtube youtu.be/dQw4w9WgXcQ")).ok);
  assert.deepEqual(did, ["youtu.be/dQw4w9WgXcQ"]);
  for (const text of [
    "!youtube",
    "!youtube https://evil.example/?youtube.com",
    "!youtube javascript:alert(1)",
    "!queue https://a.org/a.mp4",
    "!skip",
    "!stop",
    "!kick x",
    "!bilinmeyen",
  ])
    assert.equal((await guest(text)).ok, false, text);
  assert((await host("!stop")).ok);
  assert.equal((await host("!skip")).ok, false);
  assert.equal(did.length, 1);
});
