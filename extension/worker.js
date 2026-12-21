// Bind only the two tabs explicitly selected from the toolbar.
async function bind(tab) {
  const id = tab.id;
  const { room, film } = await chrome.storage.session.get(["room", "film"]);
  if (id === room || id === film) {
    await detach(id);
    return;
  }
  // Vimeo and many local services play inside an embedded frame.
  const found = await chrome.scripting.executeScript({
    target: { tabId: id, allFrames: true },
    func: () => {
      if (
        document.querySelector("#platformPanel") &&
        document.querySelector("#guide") &&
        document.title === "Tsuki"
      )
        return "room";
      let area = -1;
      function scan(root) {
        for (const el of root.querySelectorAll("*")) {
          if (el instanceof HTMLVideoElement)
            area = Math.max(area, el.clientWidth * el.clientHeight);
          else if (el.shadowRoot) scan(el.shadowRoot);
        }
      }
      scan(document);
      return area;
    },
  });
  const roomPage = found.some((f) => f.frameId === 0 && f.result === "room");
  const player = found
    .filter((f) => Number.isFinite(f.result) && f.result >= 0)
    .sort((a, b) => b.result - a.result)[0];
  const role = roomPage ? "room" : player ? "film" : "empty";
  if (role === "empty" || (role === "film" && !room)) {
    await badge(
      id,
      "!",
      role === "empty"
        ? chrome.i18n.getMessage("playFirst")
        : chrome.i18n.getMessage("connectRoomFirst"),
    );
    return;
  }
  const old = role === "room" ? room : film;
  if (old) await detach(old);
  await chrome.scripting.executeScript({
    target: { tabId: id, frameIds: [role === "film" ? player.frameId : 0] },
    files: [role + ".js"],
  });
  if (
    role === "film" &&
    /(^|\.)netflix\.com$/.test(new URL(tab.url || "https://x/").hostname)
  )
    await chrome.scripting.executeScript({
      target: { tabId: id },
      files: ["netflix.js"],
      world: "MAIN",
    });
  await chrome.storage.session.set({ [role]: id });
  await badge(
    id,
    role === "room" ? chrome.i18n.getMessage("badgeRoom") : "▶",
    chrome.i18n.getMessage("disconnectHint"),
  );
  if (role === "film") await notify(room, { attached: true });
}
async function badge(tabId, text, title) {
  await chrome.action.setBadgeText({ tabId, text });
  await chrome.action.setTitle({ tabId, title });
}
async function notify(tabId, data) {
  if (tabId)
    try {
      await chrome.tabs.sendMessage(tabId, data);
    } catch {}
}
async function detach(id) {
  const { room, film } = await chrome.storage.session.get(["room", "film"]);
  if (id !== room && id !== film) return;
  const roles = id === room ? ["room", "film"] : ["film"];
  await chrome.storage.session.remove(roles);
  for (const tabId of id === room ? [room, film] : [film]) {
    if (!tabId) continue;
    await notify(tabId, { detach: true });
    await badge(tabId, "", chrome.i18n.getMessage("actionTitle")).catch(
      () => {},
    );
  }
  if (id === film) await notify(room, { attached: false });
}
chrome.action.onClicked.addListener((tab) =>
  bind(tab).catch(() => badge(tab.id, "!", chrome.i18n.getMessage("noAccess"))),
);
chrome.tabs.onRemoved.addListener((id) => detach(id));
chrome.runtime.onMessage.addListener((m, sender) => {
  const id = sender.tab?.id;
  if (!id) return;
  if (m.unload) {
    detach(id);
    return;
  }
  chrome.storage.session.get(["room", "film"]).then(({ room, film }) => {
    if (id === room && m.snapshot) return notify(film, { snapshot: true });
    if (id === room && m.check) return notify(room, { attached: !!film });
    if (id === film && m.blocked) return notify(room, { blocked: true });
    if (
      typeof m.playing !== "boolean" ||
      !Number.isFinite(m.time) ||
      m.time < 0 ||
      m.time > 604800
    )
      return;
    const state = { time: m.time, playing: m.playing, pulse: !!m.pulse };
    if (id === room) notify(film, state);
    if (id === film) notify(room, state);
  });
});
