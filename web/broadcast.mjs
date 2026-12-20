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
  $("cast").onclick = () => picker.showModal();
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
  async function start(useOBS) {
    const [height, fps] = $("quality").value.split("-").map(Number);
    const width = height === 1080 ? 1920 : 1280;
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
          selfBrowserSurface: "exclude",
          surfaceSwitching: "include",
        });
      }
      if (!include && selected !== "none") {
        const sound = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: { exact: selected },
            noiseSuppression: false,
            echoCancellation: false,
            autoGainControl: false,
            channelCount: { ideal: 2 },
          },
        });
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
      const hasSound = stream.getAudioTracks().length > 0;
      // Chrome on Linux offers system sound for a whole screen only when
      // started with the PulseaudioLoopbackForScreenShare feature.
      if (!hasSound && selected !== "none")
        toast(
          t(
            /Linux/.test(navigator.userAgent) &&
              video.getSettings().displaySurface === "monitor"
              ? "cast.linuxSound"
              : "cast.noSound",
          ),
        );
      const codec = $("codec").value || (await hardware(width, height, fps));
      link()?.setLimits({
        codec,
        maxFramerate: fps,
        maxBitrate: height === 1080 ? 16000000 : fps === 60 ? 5500000 : 2900000,
      });
      picker.close();
      player.screen(stream);
      async function stats() {
        if (player.stream !== stream) return;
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
          t(hasSound ? "stream.sound" : "stream.mute");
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
