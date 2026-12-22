import { t } from "./i18n.mjs";
// Checked from Türkiye in December 2026.
const REGION = () => t("region.note");
export const catalog = [
  ["Netflix", "www.netflix.com", "/login", "#ff6975"],
  ["Prime Video", "www.primevideo.com", "/", "#70caff"],
  ["Disney+", "www.disneyplus.com", "/", "#54ddd6"],
  ["HBO Max", "www.hbomax.com", "/", "#beb2ff"],
  ["Apple TV", "tv.apple.com", "/", "#eeeeee"],
  ["MUBI", "mubi.com", "/", "#a4b8ff"],
  ["GAİN", "www.gain.tv", "/", "#fc867f"],
  ["Exxen", "www.exxen.com", "/", "#ffca57"],
  ["tabii", "www.tabii.com", "/tr", "#92ddac"],
  ["TOD", "www.todtv.com.tr", "/", "#d8a0fc"],
  ["Crunchyroll", "www.crunchyroll.com", "/", "#ff9f73"],
  ["YouTube", "www.youtube.com", "/", "#ff8987"],
  ["Paramount+", "www.paramountplus.com", "/", "#88aaff", REGION],
  ["Hulu", "www.hulu.com", "/", "#7bebb2", () => t("region.hulu") + REGION()],
  ["Peacock", "www.peacocktv.com", "/", "#f9d292", REGION],
  ["Twitch", "www.twitch.tv", "/", "#c090ff"],
  ["Vimeo", "vimeo.com", "/", "#86cfff"],
  ["puhutv", "puhutv.com", "/", "#fda791"],
  ["beIN CONNECT", "www.beinconnect.com.tr", "/", "#d19cf3"],
  ["Plex", "watch.plex.tv", "/", "#ffbf56"],
];
const personal =
  /^\/(?:(?:[a-z]{2}(?:-[a-z]{2})?|-)\/){0,3}(?:account|settings|profiles?|billing|payment|subscriptions?|subscribe|sign-?up|sign-?in|register|identity|checkout|purchase|login|logout|my|user|kids\/profile)(?:[/?#]|$)/i;
export function platform(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return;
  const site = catalog.find(([label, domain]) =>
    [
      domain,
      domain.replace(/^www\./, ""),
      ...(label === "HBO Max" ? ["play.hbomax.com"] : []),
    ].includes(u.hostname),
  );
  if (!site) return;
  const [label, main, home, , note] = site;
  const domain = u.hostname.startsWith("play.") ? u.hostname : main;
  let path = home;
  if (label === "Netflix") {
    path =
      u.pathname.match(
        /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:watch|title)\/\d+\/?$/i,
      )?.[0] ||
      // The browse page names the open title only in its address.
      (/^\d+$/.test(u.searchParams.get("jbv"))
        ? "/title/" + u.searchParams.get("jbv")
        : home);
  } else if (label === "YouTube" && u.pathname !== "/") return;
  // Title pages carry over; account pages and query strings never do.
  else if (u.pathname !== "/" && !personal.test(u.pathname)) path = u.pathname;
  return {
    kind: "platform",
    label,
    note: note?.(),
    raw: "https://" + domain + path,
  };
}
const $ = (id) => document.getElementById(id);
export function chooser(host, choose) {
  $("services").hidden = !host;
  $("hostPicks").hidden = host;
  if (!host) return;
  for (const [label, domain, path, color] of catalog) {
    // These play in the room from a pasted link.
    if (["YouTube", "Twitch", "Vimeo"].includes(label)) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.style.setProperty("--dot", color);
    btn.onclick = () => choose(platform("https://" + domain + path));
    $("anySite").before(btn);
  }
}
