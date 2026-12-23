// Which camera and microphone to use, and a place to try them out before
// anyone sees or hears them. Index 0 is the camera, 1 the microphone.
import { permission } from "./guide.mjs";
import { t } from "./i18n.mjs";
import { dress, choose, current, usable } from "./effects.mjs";
const $ = (id) => document.getElementById(id);
const store = "tsuki-devices",
  names = ["cam", "mic"];
let chosen = [];
try {
  chosen = JSON.parse(localStorage.getItem(store)) || [];
} catch {}
// Says why the camera's look was given up; the room shows it as a notice.
let lost = () => {};
// A device that is unplugged or busy elsewhere falls back to the usual one.
export async function capture(i, usual = !chosen[i]) {
  const device = !usual && { deviceId: { exact: String(chosen[i]) } };
  const stream = await navigator.mediaDevices
    .getUserMedia(
      i
        ? {
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              ...device,
            },
          }
        : {
            video: {
              width: { ideal: 480 },
              height: { ideal: 360 },
              frameRate: { ideal: 15, max: 20 },
              ...device,
            },
          },
    )
    .catch((err) => {
      if (
        usual ||
        !["OverconstrainedError", "NotFoundError", "NotReadableError"].includes(
          err.name,
        )
      )
        throw err;
    });
  if (!stream) return capture(i, true);
  const track = stream.getTracks()[0];
  if (i) return track;
  const look = current(),
    dressed = await dress(track, lost);
  if (look === current()) return dressed;
  // Another look was picked while this one was starting.
  dressed.stop();
  return capture(i, usual);
}
let context;
document.addEventListener("click", () => context?.resume().catch(() => {}));
// Reads how loud a microphone is right now, from 0 to 1.
export function meter(track) {
  let source, analyser;
  try {
    context ??= new AudioContext();
    context.resume().catch(() => {});
    source = context.createMediaStreamSource(new MediaStream([track]));
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
  } catch {}
  const data = new Float32Array(1024);
  return {
    level() {
      if (!analyser) return 0;
      analyser.getFloatTimeDomainData(data);
      return Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
    },
    close: () => source?.disconnect(),
  };
}
// live(i) is the track already on in the room; swap(i) reopens it.
export function gear({ live, swap, note }) {
  const box = $("gear"),
    selects = [$("gearCam"), $("gearMic")],
    tracks = [null, null],
    turns = [0, 0];
  let ear, timer;
  const drop = (i) => {
    if (tracks[i] && tracks[i] !== live(i)) tracks[i].stop();
    tracks[i] = null;
  };
  async function fill(i) {
    const list = await navigator.mediaDevices.enumerateDevices(),
      kind = i ? "audioinput" : "videoinput";
    selects[i].replaceChildren(
      ...list
        .filter((d) => d.kind === kind && d.deviceId && d.label)
        .map((d) => new Option(d.label, d.deviceId)),
    );
    selects[i].value = tracks[i]?.getSettings().deviceId ?? chosen[i] ?? "";
    // With nothing open yet, even a single device is a choice.
    selects[i].disabled = selects[i].length < (tracks[i] ? 2 : 1);
  }
  async function show(i) {
    const turn = ++turns[i],
      note = $(i ? "gearMicNote" : "gearCamNote");
    drop(i);
    note.textContent = "";
    try {
      const track = live(i) || (await capture(i));
      if (turn !== turns[i] || !box.open)
        return void (track !== live(i) && track.stop());
      tracks[i] = track;
      await fill(i);
      const got = selects[i].selectedOptions[0];
      if (chosen[i] && got && got.value !== chosen[i])
        note.textContent = t("gear.fallback", { name: got.text });
    } catch (err) {
      if (turn !== turns[i]) return;
      note.textContent = permission(names[i], err);
      // One that is busy elsewhere must not hide the others.
      await fill(i).catch(() => {});
    }
    if (turn !== turns[i]) return;
    if (i) {
      ear?.close();
      ear = tracks[1] && meter(tracks[1]);
    } else
      $("gearView").srcObject = tracks[0] ? new MediaStream([tracks[0]]) : null;
  }
  // One change at a time, or a device caught between two would keep the first.
  const swapping = [false, false];
  async function renew(i) {
    if (swapping[i]) return;
    swapping[i] = true;
    try {
      const wish = () => chosen[i] + (i ? "" : current());
      let worn;
      do {
        worn = wish();
        if (live(i)) await swap(i);
      } while (worn !== wish());
    } finally {
      swapping[i] = false;
    }
    show(i);
  }
  for (const [i, select] of selects.entries())
    select.onchange = () => {
      chosen[i] = select.value;
      try {
        localStorage.setItem(store, JSON.stringify(chosen));
      } catch {}
      renew(i);
    };
  const look = $("gearLook");
  for (const o of look.options) o.disabled = !usable(o.value);
  look.value = current();
  look.onchange = () => {
    choose(look.value);
    renew(0);
  };
  lost = (key) => {
    look.value = current();
    if (key.endsWith(".blur")) {
      // The room behind stays covered here as well until asked for.
      turns[0]++;
      drop(0);
      $("gearView").srcObject = null;
      if (box.open) $("gearCamNote").textContent = t(key);
    } else if (box.open) show(0);
    note(key);
  };
  box.addEventListener("close", () => {
    clearInterval(timer);
    for (const i of [0, 1]) {
      turns[i]++;
      drop(i);
    }
    ear?.close();
    ear = null;
    $("gearView").srcObject = null;
  });
  // A headset plugged in now shows up right away.
  navigator.mediaDevices?.addEventListener?.("devicechange", () => {
    if (box.open) for (const i of [0, 1]) fill(i).catch(() => {});
  });
  const open = async () => {
    $("gearNote").textContent = t(
      live(0) || live(1) ? "gear.live" : "gear.note",
    );
    box.showModal();
    timer = setInterval(
      () => ($("gearLevel").value = ear ? Math.min(1, ear.level() * 5) : 0),
      80,
    );
    // One at a time: two permission questions at once confuse people.
    await show(1);
    if (box.open) await show(0);
  };
  $("tryDevices").onclick = $("openGear").onclick = open;
  // A device went away while its test is on screen.
  return (i) => box.open && show(i);
}
