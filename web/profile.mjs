import { faces, profile } from "./core.mjs";
import { t, label } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
const key = "tsuki-profile";
export function paint(el, who) {
  el.replaceChildren();
  if (typeof who.avatar === "string") {
    const img = new Image();
    img.alt = "";
    img.src = who.avatar;
    el.append(img);
  } else el.textContent = faces[who.avatar];
}
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      const side = Math.min(img.width, img.height),
        canvas = document.createElement("canvas");
      canvas.width = canvas.height = 96;
      canvas
        .getContext("2d")
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          96,
          96,
        );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(Error(t("profile.photoFail")));
    };
    img.src = url;
  });
}
export function profiles(host, changed) {
  // Someone without a name is called by their role, in each viewer's language.
  const role = () => t(host ? "guide.host" : "guide.guest");
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  // Earlier versions saved the default name, which then followed people
  // into rooms where they had another role.
  if (["Ev sahibi", "Host", "Davetli", "Guest"].includes(saved?.name))
    saved.name = "";
  let me = saved
    ? profile(saved, "")
    : { name: "", avatar: Math.floor(Math.random() * faces.length) };
  let draft,
    ready = !!saved;
  const dialog = $("profile");
  function select(avatar) {
    draft = avatar;
    paint($("preview"), { avatar });
    for (const b of $("faces").children)
      b.setAttribute("aria-checked", String(+b.dataset.face === avatar));
  }
  faces.forEach((face, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.face = i;
    b.textContent = face;
    b.onclick = () => select(i);
    $("faces").append(b);
  });
  $("photo").onclick = () => $("photoFile").click();
  $("photoFile").onchange = async () => {
    const file = $("photoFile").files[0];
    $("photoFile").value = "";
    if (!file) return;
    try {
      select(await shrink(file));
    } catch (err) {
      $("profileNote").textContent = err.message;
    }
  };
  function show() {
    $("nick").value = me.name;
    $("profileNote").textContent = "";
    select(me.avatar);
    dialog.showModal();
  }
  function store() {
    try {
      localStorage.setItem(key, JSON.stringify(me));
    } catch {}
  }
  $("profileForm").onsubmit = (e) => {
    e.preventDefault();
    me = profile({ name: $("nick").value, avatar: draft }, "");
    store();
    ready = true;
    label($("saveProfile"), "profile.save");
    dialog.close();
    changed();
  };
  // Closing the first-run dialog keeps the suggested profile and announces it.
  dialog.addEventListener("close", () => {
    store();
    if (ready) return;
    ready = true;
    label($("saveProfile"), "profile.save");
    changed();
  });
  $("ownEdit").onclick = $("editProfile").onclick = show;
  if (saved) label($("saveProfile"), "profile.save");
  else show();
  return {
    get me() {
      return { ...me, name: me.name || role() };
    },
    get sent() {
      return me;
    },
    get ready() {
      return ready;
    },
  };
}
