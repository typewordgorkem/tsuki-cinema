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
export function source(raw) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("HTTPS bağlantısı gerekli");
  const domain = url.hostname.replace(/^(www|m)\./, "");
  if (["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(domain)) {
    const id =
      domain === "youtu.be"
        ? url.pathname.slice(1)
        : url.searchParams.get("v") ||
          url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    if (!/^[\w-]{11}$/.test(id)) throw Error("YouTube bağlantısını kontrol et");
    return { kind: "youtube", id };
  }
  if (!/\.(mp4|webm|m4v)$/i.test(url.pathname))
    throw Error("YouTube ya da doğrudan MP4, WebM bağlantısı kullan");
  return { kind: "video", id: url.href };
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
export function profile(raw, fallback = "Misafir") {
  const name =
    typeof raw?.name === "string"
      ? [...raw.name.replace(/[\p{Cc}\p{Cf}]/gu, "").trim()]
          .slice(0, 24)
          .join("")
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
