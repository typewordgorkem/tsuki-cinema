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
  const site = catalog.find(([, domain]) =>
    [domain, domain.replace(/^www\./, "")].includes(u.hostname),
  );
  if (!site) return;
  const [label, domain, home, , note] = site;
  let path = home;
  if (label === "Netflix") {
    path =
      u.pathname.match(
        /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:watch|title)\/\d+\/?$/i,
      )?.[0] || home;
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
  $("follow").hidden = host;
  $("catalog").hidden = !host;
  if (!host) return;
  for (const [label, domain, path, color] of catalog) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.style.setProperty("--dot", color);
    btn.onclick = () => {
      if (["YouTube", "Twitch", "Vimeo"].includes(label)) {
        $("url").focus();
        $("url").placeholder = "https://" + domain + "/…";
      } else choose(platform("https://" + domain + path));
    };
    $("catalog").append(btn);
  }
}
