import { permission } from "./guide.mjs";
import { t, label } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
// Prefer a codec the graphics chip encodes; software encoding of a fast game
// costs CPU that the game needs. Without one the browser default is kept.
async function hardware(width, height, framerate) {
  for (const name of ["AV1", "H264", "VP9"]) {
    const info = await navigator.mediaCapabilities
      ?.encodingInfo({
        type: "webrtc",
        video: {
          contentType: "video/" + name,
          width,
          height,
          framerate,
          bitrate: 8000000,
        },
      })
      .catch(() => null);
    if (info?.supported && info.powerEfficient) return name;
  }
  return "";
}
export function broadcast({ player, toast, link, studio }) {
  const picker = $("broadcast"),
    audio = $("sound"),
    obs = $("cameraSource");
  $("cast").onclick = () => player.requestScreen();
  picker.addEventListener("close", () => player.cancelScreen());
  $("display").disabled = !navigator.mediaDevices?.getDisplayMedia;
  $("devices").onclick = async () => {
    try {
      // Ask for device labels only on request. Never publish a preview track.
      for (const kind of ["audio", "video"]) {
        try {
          const temp = await navigator.mediaDevices.getUserMedia({
            [kind]: true,
          });
          temp.getTracks().forEach((t) => t.stop());
        } catch {}
      }
      audio.length = 2;
      obs.length = 0;
      for (const d of await navigator.mediaDevices.enumerateDevices()) {
        if (!d.deviceId || !d.label) continue;
        if (d.kind === "audioinput") audio.add(new Option(d.label, d.deviceId));
        if (d.kind === "videoinput")
          obs.add(new Option(d.label, d.deviceId, false, /OBS/i.test(d.label)));
      }
      $("obs").hidden = !obs.length;
      label($("help"), "cast.helpDevices");
    } catch {
      label($("help"), "cast.helpPerm");
    }
  };
  function captureAudio(deviceId) {
    return navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: { exact: deviceId },
        noiseSuppression: false,
        echoCancellation: false,
        autoGainControl: false,
        channelCount: { ideal: 2 },
      },
    });
  }
  const dialog = $("soundPicker"),
    input = $("soundInput"),
    error = $("soundError");
  let target;
  $("linuxAudio").hidden = !/Linux/.test(navigator.userAgent);
  $("addSound").onclick = () => {
    target = player.stream;
    error.hidden = input.hidden = $("attachSound").hidden = true;
    dialog.showModal();
  };
  $("inputs").onclick = async () => {
    error.hidden = true;
    try {
      let devices = await navigator.mediaDevices.enumerateDevices();
      if (!devices.some((d) => d.kind === "audioinput" && d.label)) {
        const temp = await navigator.mediaDevices.getUserMedia({ audio: true });
        temp.getTracks().forEach((t) => t.stop());
        devices = await navigator.mediaDevices.enumerateDevices();
      }
      input.replaceChildren(new Option(t("cast.soundNone"), ""));
      for (const d of devices)
        if (d.kind === "audioinput" && d.deviceId && d.label)
          input.add(
            new Option(
              d.label,
              d.deviceId,
              false,
              /Tsuki_Game_Audio/.test(d.label),
            ),
          );
      if (input.length === 1) throw Error();
      input.hidden = $("attachSound").hidden = false;
      input.onchange();
    } catch {
      label(error, "cast.helpPerm");
      error.hidden = false;
    }
  };
  input.onchange = () => ($("attachSound").disabled = !input.value);
  $("attachSound").onclick = async () => {
    const stream = target;
    $("attachSound").disabled = true;
    try {
      const [track] = (await captureAudio(input.value)).getAudioTracks();
      if (
        !dialog.open ||
        stream !== player.stream ||
        stream.getAudioTracks().some((t) => t.readyState === "live")
      )
        return track.stop();
      for (const old of stream.getAudioTracks()) stream.removeTrack(old);
      stream.addTrack(track);
      link()?.update(3, track);
      $("addSound").hidden = true;
      dialog.close();
    } catch {
      label(error, "cast.helpFail");
      error.hidden = false;
    } finally {
      input.onchange();
    }
  };
  async function start(useOBS) {
    const [height, fps] = $("quality").value.split("-").map(Number);
    const width = Math.round((height * 16) / 9);
    const size = {
      width: { ideal: width, max: width },
      height: { ideal: height, max: height },
      frameRate: { ideal: fps, max: fps },
    };
    const selected = audio.value;
    const include = selected === "auto";
    let stream;
    try {
      if (useOBS) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            deviceId: { exact: obs.value },
            width: { ideal: width },
            height: { ideal: height },
            frameRate: { ideal: fps },
          },
        });
      } else {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: size,
          audio: include,
          systemAudio: include ? "include" : "exclude",
          windowAudio: include ? "window" : "exclude",
          selfBrowserSurface: "exclude",
          surfaceSwitching: "include",
        });
      }
      if (!include && selected !== "none") {
        const sound = await captureAudio(selected);
        stream.addTrack(sound.getAudioTracks()[0]);
      }
      if (!picker.open || stream.getVideoTracks()[0].readyState === "ended") {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const video = stream.getVideoTracks()[0];
      if (useOBS)
        await video
          .applyConstraints({
            width: { ideal: width },
            height: { ideal: height },
            frameRate: { max: fps },
          })
          .catch(() => {});
      if ("contentHint" in video) video.contentHint = "motion";
      const hasSound = () =>
        stream.getAudioTracks().some((t) => t.readyState === "live");
      if (!hasSound() && selected !== "none") toast(t("cast.noSound"));
      const codec = $("codec").value || (await hardware(width, height, fps));
      player.screen(stream);
      picker.close();
      link()?.setLimits({
        codec,
        maxFramerate: fps,
        maxBitrate:
          height === 360
            ? 320000
            : height === 1080
              ? 16000000
              : fps === 60
                ? 5500000
                : 2900000,
      });
      async function stats() {
        if (player.stream !== stream) return;
        $("addSound").hidden = hasSound() || selected === "none";
        let report;
        try {
          report = await link()?.metrics();
        } catch {}
        const quality = report?.frameHeight
          ? report.frameHeight +
            "p · " +
            Math.round(report.framesPerSecond ?? 0) +
            " FPS" +
            (report.codec ? " · " + report.codec : "")
          : t("stream.ready");
        $("stats").textContent =
          quality +
          (report?.frameHeight < height
            ? " · " + t("stream.target") + " " + height + "p"
            : "") +
          " · " +
          t(hasSound() ? "stream.sound" : "stream.mute");
        if (player.stream === stream) setTimeout(stats, 2500);
      }
      stats();
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      if (err.name === "NotAllowedError") {
        $("help").removeAttribute("data-i18n");
        $("help").textContent = permission("display", err);
      } else label($("help"), "cast.helpFail");
    }
  }
  $("studioBox").hidden = !studio;
  if (studio) $("whip").value = location.origin + studio + "/whip";
  $("whipCopy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("whip").value);
      toast(t("cast.obsCopied"));
    } catch {
      $("whip").select();
    }
  };
  $("studioStart").onclick = () => {
    picker.close();
    player.studio();
  };
  $("display").onclick = () => start(false);
  $("obsStart").onclick = () => start(true);
}
