// Runs before the page paints so the chosen theme never flashes.
(() => {
  const root = document.documentElement,
    saved = localStorage.getItem("tsuki-theme");
  const set = (light) => {
    root.classList.toggle("light", light);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#f7f2ee" : "#101016");
    const b = document.getElementById("theme");
    if (!b) return;
    b.textContent = light ? "☾" : "☀";
    // web/i18n.mjs words the aria label and title.
    dispatchEvent(new Event("tsuki-theme"));
  };
  set(
    saved
      ? saved === "light"
      : matchMedia("(prefers-color-scheme: light)").matches,
  );
  // Follow the system until the visitor picks a theme.
  matchMedia("(prefers-color-scheme: light)").addEventListener(
    "change",
    (e) => localStorage.getItem("tsuki-theme") || set(e.matches),
  );
  addEventListener("DOMContentLoaded", () => {
    set(root.classList.contains("light"));
    document.getElementById("theme").onclick = () => {
      const light = !root.classList.contains("light");
      localStorage.setItem("tsuki-theme", light ? "light" : "dark");
      set(light);
    };
  });
})();
