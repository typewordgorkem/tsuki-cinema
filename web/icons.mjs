const icons = {
  speaker: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14",
  group:
    "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-2a7 5 0 0 1 14 0v2M16 5a4 4 0 0 1 0 7m2 3q4 1 4 6",
  cast: "M2 16V4h20v12h-5M12 21V10m-4 4 4-4 4 4M2 16h5",
  play: "M6 4v16l14-8Z",
  link: "M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
  film: "M3 3h18v18H3zM7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4M7 12h10",
  mute: "M2 2l20 20M9 9v3a3 3 0 0 0 5 2M15 9V5a3 3 0 0 0-5-2M5 11a7 7 0 0 0 12 6M12 18v4m-4 0h8",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8",
  off: "M2 2l20 20M3 6h3m4 0h5v5l6-4v10l-3-2M3 6v12h12v-3",
  cam: "M2 6h13v12H2ZM15 11l7-4v10l-7-4",
  unseen:
    "M2 2l20 20M10 5.2q7-1.2 12 6.8-1 1.7-2.500 3M6 7q-2.500 2-4 5 7 10 15 6",
  shrink: "M21 10V5H3v14h7M13 14h8v6h-8zM6 8l4 4m0-3.500V12H6.500",
  float: "M3 5h18v14H3zM12 12h6v4h-6z",
  cc: "M3 5h18v14H3zM11 10H8v4h3m6-4h-3v4h3",
  wide: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  exit: "M2 15Q12 6 22 15l-3 4-4-3v-2H9v2l-4 3Z",
  x: "M6 6l12 12M6 18L18 6",
  edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  pen: "M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3",
  text: "M5 7V4h14v3M12 4v16M9 20h6",
  undo: "M9 14L4 9l5-5M4 9h10a5.5 5.5 0 0 1 0 11h-3",
  eye: "M2 12q10-14 20 0-10 14-20 0M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3q-1 .5-1 1.7M12 17h.01",
  chat: "M4 5h16v11H9l-5 4z",
  send: "M3 11l18-8-8 18-2-8z",
  smile:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 14a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01",
};
export function icon(el, key) {
  el.querySelector("svg")?.remove();
  el.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      icons[key] +
      '"/></svg>',
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => icon(el, el.dataset.icon));
