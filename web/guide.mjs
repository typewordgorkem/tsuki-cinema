import { t, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
export function permission(name, err) {
  const device = t("perm.device." + name);
  if (!window.isSecureContext) return t("perm.https");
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
export function guide(host) {
  let step = 0,
    hidden = false,
    focus,
    issue,
    platform = false;
  const panel = $("guide");
  const steps = () => [
    host
      ? [t("guide.s1.host"), t("guide.s1.hostBody"), t("invite"), "invite"]
      : [
          t("guide.s1.guest"),
          t("guide.s1.guestBody"),
          t("follow.set"),
          "follow",
        ],
    [t("guide.s2"), t("guide.s2Body"), t("guide.s2Cta"), "mic"],
    [t("guide.s3"), t("guide.s3Body"), t("guide.s3Cta"), "cam"],
    platform
      ? [
          t("guide.s4.platform"),
          t("guide.s4.platformBody"),
          t("platform.count"),
          "count",
        ]
      : host
        ? [
            t("guide.s4.host"),
            t("guide.s4.hostBody"),
            t("film.choose"),
            "choose",
          ]
        : [
            t("guide.s4.guest"),
            t("guide.s4.guestBody"),
            t("guide.gotIt"),
            null,
          ],
  ];
  // A permission problem is kept as data and worded again on every render.
  const problem = () =>
    issue.granted
      ? [t("guide.granted"), t("guide.grantedBody"), t("guide.retry"), issue.id]
      : [
          t("guide.check"),
          permission(issue.id, issue.error),
          t("guide.retry"),
          issue.id,
        ];
  function render() {
    focus?.classList.remove("guided");
    panel.hidden = hidden && !issue;
    if (panel.hidden) return;
    const role = t(host ? "guide.host" : "guide.guest");
    const [title, body, cta, id] = issue ? problem() : steps()[step];
    $("progress").textContent =
      role + " · " + (issue ? t("guide.permHelp") : step + 1 + "/4");
    $("instruction").textContent = title;
    $("explain").textContent = body;
    focus = id ? $(id) : null;
    focus?.classList.add("guided");
    const active = focus?.getAttribute("aria-pressed") === "true";
    $("guideAction").textContent = active ? t("guide.next") : cta;
    $("guideAction").onclick = () => {
      if (!id || active) {
        advance();
        return;
      }
      if (issue) issue = null;
      focus.click();
      if (id === "count" || id === "choose") {
        hidden = true;
        render();
      }
    };
    $("forward").textContent = issue
      ? t("guide.close")
      : step === 3
        ? t("guide.finish")
        : t("guide.skipStep");
    $("back").hidden = !!issue || !step;
  }
  function advance() {
    if (issue) {
      issue = null;
      render();
      return;
    }
    if (step < 3) step++;
    else hidden = true;
    render();
  }
  $("back").onclick = () => {
    step = Math.max(0, step - 1);
    render();
  };
  $("forward").onclick = advance;
  $("skip").onclick = () => {
    issue = null;
    hidden = true;
    render();
  };
  $("helpGuide").onclick = () => {
    hidden = false;
    step = 0;
    issue = null;
    render();
    panel.scrollIntoView({ block: "nearest" });
  };
  function done(id) {
    if (issue?.id === id) issue = null;
    if (steps()[step][3] === id) advance();
    else render();
  }
  $("copy").addEventListener("click", () => done("invite"));
  $("follow").addEventListener("click", () =>
    queueMicrotask(() => {
      if ($("follow").getAttribute("aria-pressed") === "true") done("follow");
    }),
  );
  const observer = new MutationObserver(() => {
    platform = !$("platformPanel").hidden;
    if (platform) {
      step = 3;
      render();
    } else if (step === 3) render();
  });
  observer.observe($("platformPanel"), {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  function blocked(id, error) {
    issue = { id, error };
    render();
    panel.scrollIntoView({ block: "nearest" });
    const name = id === "mic" ? "microphone" : "camera";
    navigator.permissions
      ?.query({ name })
      .then((s) => {
        s.onchange = () => {
          if (s.state === "granted" && issue?.id === id) {
            issue = { id, granted: true };
            render();
          }
        };
      })
      .catch(() => {});
  }
  render();
  onLang(render);
  return { done, blocked };
}
