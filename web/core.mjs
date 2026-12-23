import { t } from "./i18n.mjs";
export const token = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
export const valid = (value) => /^[0-9a-f]{48}$/.test(value);
const bytes = (s) => new TextEncoder().encode(s);
export async function sign(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(message))),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
// Twitch pages that are not channels.
const reserved =
  /^(directory|downloads|drops|following|friends|inventory|jobs|login|messages|moderator|prime|search|settings|signup|store|subscriptions|turbo|videos|wallet)$/i;
export function source(raw) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error(t("picker.badUrl"));
  const domain = url.hostname.replace(/^(www|m|music|gaming)\./, "");
  if (["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(domain)) {
    const id =
      domain === "youtu.be"
        ? url.pathname.split("/")[1]
        : url.searchParams.get("v") ||
          url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    if (!/^[\w-]{11}$/.test(id))
      throw Error(
        t(
          url.pathname.startsWith("/playlist")
            ? "picker.playlist"
            : "picker.badYoutube",
        ),
      );
    // "90", "90s" or "1h2m3s"
    const [, h = 0, m = 0, s = 0] =
      (url.searchParams.get("t") || url.searchParams.get("start") || "").match(
        /^(?:(\d{1,2})h)?(?:(\d{1,3})m)?(?:(\d{1,5})s?)?$/,
      ) || [];
    const start = h * 3600 + m * 60 + Number(s);
    return { kind: "youtube", id, ...(start && { start }) };
  }
  if (domain === "vimeo.com" || domain === "player.vimeo.com") {
    if (/^\/(showcase|album|event|user)\/\d+\/?$/.test(url.pathname))
      throw Error(t("picker.badVimeo"));
    const [, id, hash = url.searchParams.get("h")] =
      url.pathname.match(/(?:^|\/)(\d{6,})(?:\/([\da-f]{6,}))?\/?$/) || [];
    if (!id || (hash && !/^[\da-f]+$/.test(hash)))
      throw Error(t("picker.badVimeo"));
    return { kind: "vimeo", id: hash ? id + "/" + hash : id };
  }
  if (domain === "clips.twitch.tv" || domain === "twitch.tv") {
    if (domain !== "twitch.tv" || /^\/\w+\/clip\//.test(url.pathname))
      throw Error(t("picker.twitchClip"));
    const vod = url.pathname.match(
      /^\/(?:videos|\w+\/v(?:ideo)?)\/(\d+)\/?$/,
    )?.[1];
    if (vod) return { kind: "twitch", id: "v" + vod };
    const channel = url.pathname.match(/^\/([a-z0-9_]{3,25})\/?$/i)?.[1];
    if (!channel || reserved.test(channel)) throw Error(t("picker.badTwitch"));
    return { kind: "twitch", id: channel.toLowerCase() };
  }
  if (!/\.(mp4|webm|m4v)$/i.test(url.pathname))
    throw Error(t("picker.badVideo"));
  return { kind: "video", id: url.href };
}
// Reads SRT or WebVTT cues. Markup is dropped, so cue text is always plain.
export function cues(text) {
  const time = (s) =>
    s
      .replace(",", ".")
      .split(":")
      .reduce((a, n) => a * 60 + Number(n), 0);
  const out = [];
  for (const block of text
    .replace(/\r\n?/g, "\n")
    // Some files forget the empty line before the next cue.
    .replace(/\n(?=\d+\n[\d:.,]+ *-->)/g, "\n\n")
    .split(/\n\s*\n/)) {
    const lines = block.split("\n"),
      i = lines.findIndex((l) => l.includes("-->")),
      m = lines[i]?.match(/([\d:]+[.,]\d+)\s*-->\s*([\d:]+[.,]\d+)/);
    if (!m) continue;
    const [s, e] = [time(m[1]), time(m[2])],
      words = lines
        .slice(i + 1)
        .join("\n")
        .replace(/<\/?[a-z\d][^>]*>|\{\\[^}]*\}/gi, "")
        .replace(
          /&(amp|lt|gt|nbsp);/g,
          (_, c) => ({ amp: "&", lt: "<", gt: ">", nbsp: " " })[c],
        )
        .trim();
    if (e > s && words) out.push({ s, e, text: words });
  }
  return out;
}
// Large gaps are closed with a seek. Small gaps while playing are closed by
// playing a little faster or slower for a moment, so nobody sees a jump.
export function correct(now, target, playing) {
  const gap = target - now;
  if (!playing || Math.abs(gap) > 1) return Math.abs(gap) > 0.05 ? "seek" : 0;
  return Math.abs(gap) < 0.08 ? 0 : gap;
}
export const faces = [
  "🌙",
  "🦊",
  "🐱",
  "🐼",
  "🐸",
  "🦄",
  "🐧",
  "🐻",
  "🌸",
  "🍿",
  "🎮",
  "👾",
];
const photo = /^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/i;
// Profiles arrive from other participants, so only plain text and small JPEGs pass.
export function profile(raw, fallback = t("guide.guest")) {
  const name =
    typeof raw?.name === "string"
      ? [
          ...raw.name
            .replace(/(?!\u200d)[\p{Cc}\p{Cf}\u2800\u3164]/gu, "")
            .trim(),
        ]
          .slice(0, 24)
          .join("")
          // This joiner builds family and flag emoji; elsewhere it is invisible.
          .replace(
            /(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f])\u200d|\u200d(?!\p{Extended_Pictographic})/gu,
            "",
          )
      : "";
  const avatar =
    Number.isInteger(raw?.avatar) &&
    raw.avatar >= 0 &&
    raw.avatar < faces.length
      ? raw.avatar
      : typeof raw?.avatar === "string" &&
          raw.avatar.length <= 24000 &&
          photo.test(raw.avatar)
        ? raw.avatar
        : 0;
  return { name: name || fallback, avatar };
}
export const emotes = ["💖", "😂", "😮", "👏", "🔥", "🍿", "😢", "🎉"];
// Someone counts as talking after two loud readings close together, and for a
// moment after the last one. A single knock or key press is not a voice, and
// pauses between words do not flicker.
export function speech(threshold) {
  let last = -Infinity,
    until = 0;
  return (level, now = Date.now()) => {
    if (level > threshold) {
      if (now - last < 400) until = now + 900;
      last = now;
    }
    return now < until;
  };
}
