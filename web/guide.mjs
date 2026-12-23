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
  if (name !== "display") {
    if (/dismiss/i.test(err?.message)) return t("perm.dismissed");
    if (err && !["NotAllowedError", "SecurityError"].includes(err.name))
      return t("perm.again", { device });
  }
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
  if (/CriOS|FxiOS|EdgiOS/.test(ua)) return t("perm.iosApp", { device });
  if (/iPhone|iPad/.test(ua)) return t("perm.ios", { device });
  if (/Firefox/.test(ua)) return t("perm.firefox", { device }) + system;
  if (safari) return t("perm.safari", { device }) + system;
  return t("perm.chrome", { device }) + system;
}
// Explains a blocked microphone or camera, and watches for the permission.
export function guide() {
  const panel = $("guide"),
    help = $("helpBox");
  // What went wrong, by button: both can fail in one go.
  const issues = new Map();
  function render() {
    for (const id of ["mic", "cam"])
      $(id).classList.toggle("guided", issues.has(id));
    panel.hidden = !issues.size;
    if (!issues.size) return;
    const all = [...issues],
      [[id, error]] = all,
      both = all.length > 1 && all[1][1]?.name === error?.name;
    $("instruction").textContent = !error
      ? t("guide.granted")
      : all.map(([id]) => t(id + ".fail")).join(" ");
    $("explain").textContent = !error
      ? t("guide.grantedBody")
      : both
        ? permission("both", error)
        : all.map(([id, error]) => permission(id, error)).join(" ");
  }
  $("guideAction").onclick = () => {
    const ids = [...issues.keys()];
    issues.clear();
    render();
    for (const id of ids) $(id).click();
  };
  $("skip").onclick = () => {
    issues.clear();
    render();
  };
  $("info").onclick = $("helpGuide").onclick = () => help.showModal();
  for (const [id, name] of [
    ["mic", "microphone"],
    ["cam", "camera"],
  ])
    navigator.permissions
      ?.query({ name })
      .then((s) => {
        s.onchange = () => {
          if (s.state !== "granted" || !issues.has(id)) return;
          issues.clear();
          issues.set(id, null);
          render();
        };
      })
      .catch(() => {});
  onLang(render);
  return {
    done(id) {
      if (issues.delete(id)) render();
    },
    blocked(id, error) {
      issues.set(id, error);
      render();
      panel.scrollIntoView({ block: "nearest" });
    },
  };
}
