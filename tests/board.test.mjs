import test from "node:test";
import assert from "node:assert/strict";
import { note } from "../web/board.mjs";
import { pace } from "../web/effects.mjs";
const id = "0123456789ab";
test("only plain notes are accepted", () => {
  assert.deepEqual(note({ id, color: 1, points: [0, 0, 1600, 900], by: "x" }), {
    id,
    color: 1,
    points: [0, 0, 1600, 900],
  });
  assert.deepEqual(note({ id, color: 0, text: " hi ", x: 3, y: 4 }), {
    id,
    color: 0,
    text: "hi",
    x: 3,
    y: 4,
  });
  assert.equal(
    note({ id, color: 0, text: "a".repeat(999), x: 0, y: 0 }).text.length,
    200,
  );
  for (const bad of [
    null,
    "x",
    {},
    { id: '"]<img>', color: 0, text: "a", x: 0, y: 0 },
    { id, color: 9, text: "a", x: 0, y: 0 },
    { id, color: 0, text: "  ", x: 0, y: 0 },
    { id, color: 0, text: "a", x: -1, y: 0 },
    { id, color: 0, points: [] },
    { id, color: 0, points: [1, 2, 3] },
    { id, color: 0, points: [1, 9999] },
    { id, color: 0, points: ["1", 2] },
    { id, color: 0, points: Array(802).fill(1) },
  ])
    assert.equal(note(bad), undefined, JSON.stringify(bad));
});
test("an effect is given up only when it stays slow", () => {
  const steady = pace(),
    hiccup = pace(),
    slow = pace();
  let gave = false;
  for (let i = 0; i < 200; i++) {
    assert.equal(steady(20), false);
    assert.equal(hiccup(i % 40 ? 20 : 300), false);
    gave ||= slow(90);
  }
  assert(gave);
});
