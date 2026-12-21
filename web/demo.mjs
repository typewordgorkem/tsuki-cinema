import "./layout.mjs";
import "./icons.mjs";
import { chat } from "./chat.mjs";
import { reactions } from "./emote.mjs";
import { label, t, onLang } from "./i18n.mjs";

const $ = (id) => document.getElementById(id);
for (const id of [
  "guide",
  "invite",
  "mic",
  "cam",
  "cast",
  "exit",
  "ownEdit",
  "editProfile",
  "helpGuide",
  "info",
  "myMic",
])
  $(id).hidden = true;
$("status").textContent = "Demo";
$("ownName").textContent = "Luna";
$("waiting").querySelector("span").removeAttribute("data-i18n");
$("waiting").querySelector("span").textContent = "Deniz";
document.body.classList.add("online");
document.querySelector("footer").replaceChildren($("mode"));
label($("mode"), "demo.note");
const noSend = () => {};
chat(noSend, noSend);
reactions(noSend);
const film = $("film"),
  picker = $("picker"),
  queue = $("queue"),
  next = [];
const titles = ["Harbor · Dusk", "Harbor · Indigo", "Harbor · Silver"];
picker.replaceChildren(
  picker.querySelector(".close"),
  picker.querySelector("h2"),
);
picker.querySelector(".close").onclick = () => picker.close();
$("wide").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.querySelector("main").requestFullscreen?.();
function play(i) {
  picker.close();
  $("welcome").hidden = true;
  film.hidden = false;
  film.style.filter = ["none", "hue-rotate(282deg)", "grayscale(1)"][i];
  film.src = "web/harbor.webm";
  film.play().catch(() => {});
}
function render() {
  queue.hidden = false;
  queue.replaceChildren();
  if (!next.length) queue.textContent = t("demo.empty");
  next.forEach((i, index) => {
    const row = document.createElement("li"),
      remove = document.createElement("button");
    remove.textContent = t("queue.remove");
    remove.onclick = () => {
      next.splice(index, 1);
      render();
    };
    row.append(titles[i], remove);
    queue.append(row);
  });
}
titles.forEach((title, i) => {
  const row = document.createElement("div"),
    start = document.createElement("button"),
    add = document.createElement("button");
  row.className = "demoRow";
  start.textContent = "▷  " + title;
  start.onclick = () => play(i);
  label(add, "queue.add");
  add.onclick = () => {
    if (next.length < 10) next.push(i);
    render();
  };
  row.append(start, add);
  picker.append(row);
});
const heading = document.createElement("h3");
label(heading, "demo.queue");
picker.append(heading, queue);
$("choose").onclick = $("change").onclick = () => {
  render();
  picker.showModal();
};
film.onended = () => {
  if (next.length) play(next.shift());
  render();
};
onLang(render);
