import test from "node:test";
import assert from "node:assert/strict";
import { token, valid, sign, source, drift } from "../web/core.mjs";
test("private invitation and unique challenge", async () => {
  const key = token();
  assert(valid(key));
  assert(!valid(key + "x"));
  assert.notEqual(await sign(key, "room"), await sign(key, "guest"));
  assert.notEqual(await sign(key, "room"), await sign(token(), "room"));
});
test("movie sources", () => {
  for (const link of [
    "youtu.be/abcdefghijk",
    "www.youtube.com/watch?v=abcdefghijk&t=3",
    "youtube.com/shorts/abcdefghijk",
  ])
    assert.equal(source("https://" + link).id, "abcdefghijk");
  assert.equal(source("https://example.org/movie.mp4?a=1").kind, "video");
  for (const link of [
    "javascript:alert(1)",
    "https://youtube.com.evil/watch?v=abcdefghijk",
    "https://netflix.com",
    "http://test.org/a.mp4",
  ])
    assert.throws(() => source(link));
});
test("do not constantly resync tiny delays", () => {
  assert(!drift(2, 2.5, true));
  assert(drift(2, 2.5, false));
  assert(drift(0, 4, true));
});
