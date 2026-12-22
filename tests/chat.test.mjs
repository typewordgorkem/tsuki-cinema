import test from "node:test";
import assert from "node:assert/strict";
import { pieces, spell, pictures, plain, emoji } from "../web/emoji.mjs";
const links = (text) => pieces(text).filter((p) => p.url);
test("addresses in a message become links, everything else stays text", () => {
  assert.deepEqual(pieces("bak https://a.org/x?y=1, sonra www.b.org."), [
    { text: "bak " },
    { text: "https://a.org/x?y=1", url: "https://a.org/x?y=1" },
    { text: ", sonra " },
    { text: "www.b.org", url: "https://www.b.org/" },
    { text: "." },
  ]);
  assert.equal(
    links("(https://en.wikipedia.org/wiki/Moon_(film))")[0].url,
    "https://en.wikipedia.org/wiki/Moon_(film)",
  );
  for (const bad of [
    "javascript:alert(1)",
    "data:text/html,<b>x</b>",
    "https://google.com@evil.example/",
    "http://",
    "a.b",
  ])
    assert.equal(links(bad).length, 0, bad);
  const tag = pieces('<img src=x onerror="https://a.org">');
  assert.equal(
    tag.map((p) => p.text).join(""),
    '<img src=x onerror="https://a.org">',
  );
  assert.equal(tag.find((p) => p.url).url, "https://a.org/");
});
test("names between colons become emoji and pictures", () => {
  assert.equal(spell("iyi :fire: :nope: 10:30:15"), "iyi 🔥 :nope: 10:30:15");
  assert.equal(spell("https://a.org/:fire:/x"), "https://a.org/:fire:/x");
  const find = (name) => (name === "kedi" ? "data:x" : undefined);
  assert.equal(spell(":kedi: :cat:", find), ":kedi: 🐱");
  assert.deepEqual(pieces("a :kedi:!", find), [
    { text: "a " },
    { emote: "kedi", src: "data:x" },
    { text: "!" },
  ]);
  for (const [name, face] of emoji)
    assert(/^[a-z0-9_]{2,24}$/.test(name) && face);
});
test("only small pictures under plain names are accepted", () => {
  const good = "data:image/webp;base64,AAAA";
  assert.deepEqual(
    [
      ...pictures({
        kedi: good,
        "Bad Name": good,
        svg: "data:image/svg+xml;base64,AAAA",
        far: "https://a.org/x.png",
        big: good + "A".repeat(24000),
      }).keys(),
    ],
    ["kedi"],
  );
  assert.equal(pictures(null).size, 0);
  assert.equal(
    pictures(
      Object.fromEntries(
        Array.from({ length: 50 }, (_, i) => ["e" + i + "x", good]),
      ),
    ).size,
    20,
  );
  assert.equal(plain("Mutlu Kedi (1).png"), "mutlu_kedi_1");
  assert.equal(plain("Şaşkın.gif"), "saskin");
});
