import { joiner } from "../web/room.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  token,
  valid,
  sign,
  source,
  correct,
  cues,
  profile,
  faces,
  speech,
} from "../web/core.mjs";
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
  for (const [query, start] of [
    ["?t=90", 90],
    ["?si=x&t=1h2m3s", 3723],
    ["?start=5", 5],
    ["?t=0", undefined],
    ["?t=abc", undefined],
  ])
    assert.equal(source("https://youtu.be/abcdefghijk" + query).start, start);
  assert.equal(source("https://example.org/movie.mp4?a=1").kind, "video");
  assert.equal(source("https://vimeo.com/76979871").id, "76979871");
  assert.equal(
    source("https://vimeo.com/76979871/abc123ef").id,
    "76979871/abc123ef",
  );
  assert.equal(
    source("https://player.vimeo.com/video/76979871?h=abc123ef").id,
    "76979871/abc123ef",
  );
  assert.equal(
    source("https://www.twitch.tv/videos/2200000000").id,
    "v2200000000",
  );
  assert.equal(source("https://m.twitch.tv/SomeChannel").id, "somechannel");
  assert.equal(source("https://www.twitch.tv/some/video/22").id, "v22");
  for (const link of [
    "https://www.twitch.tv/some/clip/Abc-1",
    "https://clips.twitch.tv/Abc",
    "https://vimeo.com/showcase/1234567",
    "https://www.youtube.com/playlist?list=PL1",
  ])
    assert.throws(() => source(link), link);
  for (const link of [
    "javascript:alert(1)",
    "https://youtube.com.evil/watch?v=abcdefghijk",
    "https://netflix.com",
    "http://test.org/a.mp4",
    "https://www.twitch.tv/subscriptions",
    "https://www.twitch.tv/",
    "https://vimeo.com/channels/staffpicks",
  ])
    assert.throws(() => source(link));
});
test("subtitles from SRT and WebVTT", () => {
  const srt =
    "1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>Merhaba</i>\r\n\r\n2\r\n01:02:03,000 --> 01:02:04,250\r\nİki\r\nsatır\r\n";
  assert.deepEqual(cues(srt), [
    { s: 1.5, e: 3, text: "Merhaba" },
    { s: 3723, e: 3724.25, text: "İki\nsatır" },
  ]);
  const vtt =
    "WEBVTT\n\nintro\n00:05.000 --> 00:06.000 align:start\n{\\an8}Hi\n\nbroken --> line\nx\n";
  assert.deepEqual(cues(vtt), [{ s: 5, e: 6, text: "Hi" }]);
  assert.deepEqual(
    cues(
      "1\r00:01,000 --> 00:02,000\r<i>3 < 5</i> &amp; 7 > 2\r2\r00:03,000 --> 00:04,000\rB",
    ),
    [
      { s: 1, e: 2, text: "3 < 5 & 7 > 2" },
      { s: 3, e: 4, text: "B" },
    ],
  );
});
test("do not constantly resync tiny delays", () => {
  assert.equal(correct(2, 2.5, true), 0.5);
  assert.ok(Math.abs(correct(2, 1.7, true) + 0.3) < 1e-9);
  assert.equal(correct(2, 2.05, true), 0);
  assert.equal(correct(2, 2.5, false), "seek");
  assert.equal(correct(2, 2.03, false), 0);
  assert.equal(correct(0, 4, true), "seek");
});
import { platform } from "../web/platform.mjs";
test("keep platform playback in the provider tab and strip tracking tokens", () => {
  assert.equal(
    platform("https://www.netflix.com/watch/12345?track=private#secret").raw,
    "https://www.netflix.com/watch/12345",
  );
  assert.equal(
    platform("https://www.primevideo.com/detail/abc?ref=test").label,
    "Prime Video",
  );
  assert.equal(
    platform("https://www.netflix.com/account").raw,
    "https://www.netflix.com/login",
  );
  // Real title pages from each catalog service open as they are.
  for (const link of [
    "https://www.netflix.com/tr/title/80057281",
    "https://www.primevideo.com/-/tr/detail/0ABCDEF/ref=atv_dp",
    "https://www.disneyplus.com/tr-tr/browse/entity-8e1f6f7c-1234",
    "https://www.hbomax.com/tr/tr/shows/the-last-of-us/abc-123",
    "https://tv.apple.com/tr/show/foundation/umc.cmc.5983fipzqbicvrve6jdfep4x3",
    "https://mubi.com/tr/tr/films/perfect-days",
    "https://www.gain.tv/dizi/ayak-isleri",
    "https://www.exxen.com/tr/detail/leyla-ile-mecnun",
    "https://www.tabii.com/tr/detail/433523/cirak",
    "https://www.todtv.com.tr/dizi/sahsiyet",
    "https://www.crunchyroll.com/watch/GEVUZ0DGN/ryomen-sukuna",
    "https://www.paramountplus.com/shows/yellowstone/",
    "https://www.hulu.com/series/shogun-abc",
    "https://www.peacocktv.com/watch/asset/tv/the-office/123",
    "https://www.twitch.tv/videos/2200000000",
    "https://www.twitch.tv/somechannel",
    "https://vimeo.com/76979871",
    "https://puhutv.com/kardes-cocuklari-1-bolum-izle",
    "https://www.beinconnect.com.tr/canli-tv/bein-sports-1",
    "https://watch.plex.tv/movie/the-gold-rush-1925",
  ])
    assert.equal(platform(link + "?ref=x&utm_source=y#t").raw, link);
  for (const link of [
    "https://www.disneyplus.com/identity/sign-up?pref=disney_basic",
    "https://www.primevideo.com/-/tr/settings/payment",
    "https://www.hbomax.com/tr/tr/account",
    "https://www.twitch.tv/subscriptions",
    "https://www.exxen.com/tr/profile/123",
    "https://mubi.com/tr/tr/user/42",
  ]) {
    const { raw } = platform(link);
    assert.equal(new URL(raw).search, "");
    assert.match(new URL(raw).pathname, /^\/(tr)?$/);
  }
  assert.match(platform("https://www.peacocktv.com/").note, /Türkiye/);
  assert.equal(platform("https://www.netflix.com/").note, undefined);
  assert.equal(platform("https://netflix.com.example.org/"), undefined);
  assert.equal(platform("https://username@netflix.com/"), undefined);
});
test("profiles from other participants are sanitized", () => {
  assert.deepEqual(profile({ name: " Ay‮\n ", avatar: 3 }), {
    name: "Ay",
    avatar: 3,
  });
  assert.equal(profile({ name: "x".repeat(40) }).name.length, 24);
  assert.equal(profile({ name: "🌙".repeat(30) }).name, "🌙".repeat(24));
  assert.equal(profile({ name: "👨‍👩‍👧 🏳️‍🌈" }).name, "👨‍👩‍👧 🏳️‍🌈");
  assert.equal(profile({ name: "A‍y‍" }).name, "Ay");
  assert.equal(profile({ name: "ㅤ" }, "Davetli").name, "Davetli");
  assert.deepEqual(profile(null, "Ev sahibi"), {
    name: "Ev sahibi",
    avatar: 0,
  });
  for (const avatar of [
    faces.length,
    -1,
    1.5,
    "javascript:alert(1)",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/jpeg;base64," + "A".repeat(30000),
  ])
    assert.equal(profile({ name: "a", avatar }).avatar, 0);
  const jpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
  assert.equal(profile({ avatar: jpeg }).avatar, jpeg);
});
test("the extension download matches the extension sources", async () => {
  const { execFileSync } = await import("node:child_process");
  const { readdirSync, readFileSync } = await import("node:fs");
  const list = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? list(dir + "/" + e.name) : [dir + "/" + e.name],
    );
  const unzip = (...args) =>
    execFileSync("unzip", [...args], { encoding: "utf8" });
  const files = list("extension")
    .map((f) => f.slice("extension/".length))
    .sort();
  assert.deepEqual(
    unzip("-Z1", "web/tsuki-sync.zip").trim().split("\n").sort(),
    files,
  );
  for (const f of files)
    assert.equal(
      unzip("-p", "web/tsuki-sync.zip", f),
      readFileSync("extension/" + f, "utf8"),
      f,
    );
});

import { videoBudget, connectionStats } from "../web/network.mjs";
test("video backs off on queue growth, recovers gradually and respects the room limit", () => {
  const budget = videoBudget();
  const ceiling = 16000000;
  const initial = budget(ceiling, 35);
  assert.equal(budget(ceiling, 37), initial);
  assert(budget(ceiling, 40) > initial);
  const reduced = budget(ceiling, 310, 700000);
  assert(reduced < 700000);
  assert.equal(budget(ceiling, 36), reduced);
  assert.equal(budget(ceiling, 38), reduced);
  assert(budget(ceiling, 40) > reduced);
  assert.equal(budget(80000, 500), 80000);
});
test("selected relay and recent audio buffer time exclude historical samples", () => {
  const previous = new Map([
    ["audio", { jitterBufferDelay: 19, jitterBufferEmittedCount: 100 }],
  ]);
  const current = new Map([
    ["transport", { type: "transport", selectedCandidatePairId: "pair" }],
    ["pair", { remoteCandidateId: "peer", currentRoundTripTime: 0.037 }],
    ["peer", { candidateType: "relay" }],
    [
      "audio",
      {
        id: "audio",
        type: "inbound-rtp",
        kind: "audio",
        jitterBufferDelay: 19.5,
        jitterBufferEmittedCount: 110,
      },
    ],
  ]);
  const info = connectionStats(current, previous);
  assert.equal(info.relay, true);
  assert.equal(info.audio, 50);
  assert.equal(info.rtt, 37);
  assert.equal(connectionStats(current, current).audio, undefined);
});

test("a fast route does not undo emergency backoff in one sample", () => {
  const limited = videoBudget(210000);
  assert.equal(limited(16000000, 3), 210000);
  assert.equal(limited(16000000, 4), 210000);
  assert(limited(16000000, 4) < 320000);
});

test("long messages are joined and cannot shed their sender", () => {
  const read = joiner();
  assert.deepEqual(read({ chat: "x" }), { chat: "x" });
  assert.equal(read({ part: 0, of: 2, text: '{"subs"' }), undefined);
  assert.deepEqual(read({ part: 1, of: 2, text: ':"a"}' }), { subs: "a" });
  assert.equal(
    read({ part: 0, of: 1, text: '{"part":0,"of":1,"text":"{}"}' }),
    undefined,
  );
});
test("a voice counts, a knock does not", () => {
  const talks = speech(0.03);
  assert.equal(talks(0.4, 1000), false);
  assert.equal(talks(0.4, 1500), false, "beeps far apart");
  assert.equal(talks(0.2, 1600), true);
  assert.equal(talks(0, 2400), true, "a pause between words");
  assert.equal(talks(0, 2600), false);
});
