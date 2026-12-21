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
// Explains a blocked microphone or camera, and watches for the permission.
export function guide() {
  const panel = $("guide"),
    help = $("helpBox");
  let issue, focus;
  function render() {
    focus?.classList.remove("guided");
    panel.hidden = !issue;
    if (!issue) return;
    $("instruction").textContent = t(
      issue.granted ? "guide.granted" : issue.id + ".fail",
    );
    $("explain").textContent = issue.granted
      ? t("guide.grantedBody")
      : permission(issue.id, issue.error);
    focus = $(issue.id);
    focus.classList.add("guided");
  }
  function set(next) {
    issue = next;
    render();
  }
  $("guideAction").onclick = () => {
    const { id } = issue;
    set(null);
    $(id).click();
  };
  $("skip").onclick = () => set(null);
  $("info").onclick = $("helpGuide").onclick = () => help.showModal();
  for (const [id, name] of [
    ["mic", "microphone"],
    ["cam", "camera"],
  ])
    navigator.permissions
      ?.query({ name })
      .then((s) => {
        s.onchange = () => {
          if (s.state === "granted" && issue?.id === id)
            set({ id, granted: true });
        };
      })
      .catch(() => {});
  onLang(render);
  return {
    done(id) {
      if (issue?.id === id) set(null);
    },
    blocked(id, error) {
      set({ id, error });
      panel.scrollIntoView({ block: "nearest" });
    },
  };
}
