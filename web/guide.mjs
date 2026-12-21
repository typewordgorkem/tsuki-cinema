import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
export function permission(name, err) {
  const device = t("perm.device." + name);
  if (!window.isSecureContext) return t("perm.https");
  if (
    name === "display" &&
    ["NotFoundError", "NotReadableError"].includes(err?.name)
  )
    return t("perm.displayFail");
  if (err?.name === "NotFoundError") return t("perm.missing", { device });
  if (err?.name === "NotReadableError") return t("perm.busy", { device });
  const ua = navigator.userAgent;
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|CriOS/.test(ua);
  const mac = /Macintosh/.test(ua);
  const system = mac
    ? t("perm.mac", {
        where: name === "display" ? t("perm.macScreen") : device,
      })
    : "";
  if (name === "display")
    return t("perm.display") + system + (/Linux/.test(ua) ? t("perm.kde") : "");
  if (/iPhone|iPad/.test(ua)) return t("perm.ios", { device });
  if (/Firefox/.test(ua)) return t("perm.firefox", { device }) + system;
  if (safari) return t("perm.safari", { device }) + system;
  return t("perm.chrome", { device }) + system;
}
// Shows only the next thing worth doing, read from the live page: steps that
// are done, skipped or already allowed by the browser never come back.
export function guide(host) {
  const panel = $("guide"),
    store = (() => {
      try {
        return localStorage;
      } catch {}
    })(),
    allowed = { mic: false, cam: false };
  let checking = 2;
  let skipped = new Set(),
    off = false,
    copied = false,
    issue,
    focus;
  try {
    skipped = new Set(JSON.parse(store.getItem("tsuki-guide")).skipped);
    off = JSON.parse(store.getItem("tsuki-guide")).off === true;
  } catch {}
  const save = () =>
    store?.setItem(
      "tsuki-guide",
      JSON.stringify({ skipped: [...skipped], off }),
    );
  const on = (id) => $(id).getAttribute("aria-pressed") === "true";
  function next() {
    const online = document.body.classList.contains("online"),
      playing = $("welcome").hidden,
      platform = !$("platformPanel").hidden;
    if (document.body.classList.contains("refused")) return;
    if (playing && (!platform || $("platformPanel").dataset.linked === "true"))
      return;
    if (checking && !(host && !online && !copied)) return;
    return [
      host &&
        !online &&
        !copied && ["invite", "guide.s1.host", "guide.s1.hostBody", "invite"],
      !host &&
        platform &&
        !on("follow") && ["follow", "guide.tab", "guide.tabBody", "follow.set"],
      platform && [
        "count",
        "guide.s4.platform",
        "guide.s4.platformBody",
        "platform.count",
      ],
      !platform &&
        !on("mic") &&
        !allowed.mic && ["mic", "guide.s2", "guide.s2Body", "guide.s2Cta"],
      !platform &&
        !on("cam") &&
        !allowed.cam && ["cam", "guide.s3", "guide.s3Body", "guide.s3Cta"],
      host &&
        !playing && [
          "choose",
          "guide.s4.host",
          "guide.s4.hostBody",
          "film.choose",
        ],
      !host &&
        online &&
        !playing && ["wait", "guide.s4.guest", "guide.s4.guestBody", null],
    ].find((s) => s && !skipped.has(s[0]));
  }
  // A permission problem is kept as data and worded again on every render.
  function problem() {
    return issue.granted
      ? [issue.id, "guide.granted", "guide.grantedBody", "guide.retry"]
      : [issue.id, issue.id + ".fail", null, "guide.retry"];
  }
  function render() {
    focus?.classList.remove("guided");
    const step = issue ? problem() : off ? null : next();
    panel.hidden = !step;
    if (!step) return;
    const [id, title, body, cta] = step;
    $("progress").textContent =
      t(host ? "guide.host" : "guide.guest") +
      (issue ? " · " + t("guide.permHelp") : "");
    $("instruction").textContent = t(title);
    $("explain").textContent = body
      ? t(body)
      : permission(issue.id, issue.error);
    focus = $(id);
    focus?.classList.add("guided");
    $("guideAction").hidden = !cta;
    if (cta) $("guideAction").textContent = t(cta);
    $("guideAction").onclick = () => {
      issue = null;

      focus.click();
      render();
    };
    $("forward").textContent = t(
      issue ? "guide.close" : cta ? "guide.skipStep" : "guide.gotIt",
    );
    $("forward").onclick = () => {
      if (issue) issue = null;
      else {
        skipped.add(id);
        save();
      }
      render();
    };
  }
  $("back").hidden = true;
  $("skip").onclick = () => {
    issue = null;
    off = true;
    save();
    render();
  };
  const help = $("helpBox");
  $("info").onclick = $("helpGuide").onclick = () => help.showModal();
  $("restartGuide").onclick = () => {
    skipped.clear();
    off = false;
    save();
    help.close();
    render();
    panel.scrollIntoView({ block: "nearest" });
  };
  // Devices the browser already allows are not offered again.
  for (const [id, name] of [
    ["mic", "microphone"],
    ["cam", "camera"],
  ])
    Promise.resolve(navigator.permissions?.query({ name }))
      .then((s) => {
        if (!s) return;
        const read = () => {
          allowed[id] = s.state === "granted";
          if (allowed[id] && issue?.id === id) issue = { id, granted: true };
          render();
        };
        s.onchange = read;
        read();
      })
      .catch(() => {})
      .finally(() => {
        checking--;
        render();
      });
  const watch = new MutationObserver(() => queueMicrotask(render));
  watch.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  for (const id of ["welcome", "platformPanel"])
    watch.observe($(id), {
      attributes: true,
      attributeFilter: ["hidden", "data-linked"],
    });
  for (const id of ["mic", "cam", "follow"])
    watch.observe($(id), {
      attributes: true,
      attributeFilter: ["aria-pressed"],
    });
  $("count").addEventListener("click", () => {
    skipped.add("count");
    render();
  });
  $("copy").addEventListener("click", () => {
    copied = true;
    render();
  });
  function done(id) {
    if (id === "mic" || id === "cam") allowed[id] = true;
    if (issue?.id === id) issue = null;
    render();
  }
  function blocked(id, error) {
    issue = { id, error };
    render();
    panel.scrollIntoView({ block: "nearest" });
  }
  render();
  onLang(render);
  return { done, blocked };
}
