// YouTube search inside the picker, so nobody has to leave the room to find
// the next video. The server asks YouTube and keeps the key to itself.
import { t, label } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const link = (id) => "https://www.youtube.com/watch?v=" + id;
const names = new Map();
// Resolves to a video's title, or nothing when YouTube has none.
export function titleOf(id) {
  if (!names.has(id))
    names.set(
      id,
      fetch(
        "https://www.youtube.com/oembed?format=json&url=" +
          encodeURIComponent(link(id)),
      )
        .then((r) => r.json())
        .then((r) => r.title)
        .catch(() => void names.delete(id)),
    );
  return names.get(id);
}
export function finder(watch, enqueue, playing) {
  const box = $("results"),
    list = box.querySelector("ul");
  let latest;
  function row({ id, title, channel }) {
    const li = document.createElement("li"),
      open = document.createElement("button"),
      img = document.createElement("img"),
      text = document.createElement("span"),
      by = document.createElement("small");
    img.src = "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg";
    img.alt = "";
    text.textContent = title;
    by.textContent = channel;
    text.append(by);
    open.type = "button";
    open.append(img, text);
    open.onclick = () => watch(link(id));
    li.append(open);
    names.set(id, Promise.resolve(title));
    const add = document.createElement("button");
    add.type = "button";
    add.className = "add";
    add.onclick = () => {
      if (add.dataset.i18n === "queue.added") return;
      if (enqueue(link(id)) !== false) label(add, "queue.added");
    };
    li.append(add);
    return li;
  }
  // Adding to the queue makes sense only while something is on.
  function refresh() {
    for (const add of list.querySelectorAll(".add")) {
      add.hidden = !playing();
      label(add, "queue.add");
    }
  }
  async function search(text) {
    const mine = (latest = {});
    $("warning").textContent = t("search.wait");
    box.hidden = true;
    let error = "search.failed";
    try {
      const r = await fetch(
        "/web/youtube-search?q=" + encodeURIComponent(text),
      );
      if (latest !== mine) return;
      if (r.status === 429) error = "search.full";
      if (!r.ok) throw Error();
      const found = await r.json();
      if (latest !== mine) return;
      $("warning").textContent = found.length ? "" : t("search.none");
      list.replaceChildren(...found.map(row));
      refresh();
      box.hidden = !found.length;
      box.scrollIntoView({ block: "nearest" });
    } catch {
      if (latest === mine) $("warning").textContent = t(error);
    }
  }
  return { search, refresh };
}
