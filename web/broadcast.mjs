import { permission } from "./guide.mjs";
import { t, label } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
// Capabilities vary by driver, browser and resolution, even on the same GPU.
// Keep the browser default if none of the probes gives a useful answer.
async function hardware(width, height, framerate, bitrate, formats) {
  const api = navigator.mediaCapabilities;
  if (!api?.encodingInfo) return [];
  const probes = ["AV1", "H264", "VP9", "VP8"]
    .filter((name) => !formats || formats.has(name))
    .map(async (name) => {
      try {
        const info = await api.encodingInfo({
          type: "webrtc",
          video: {
            contentType: "video/" + name,
            width,
            height,
            framerate,
            bitrate,
          },
        });
        if (info.supported && info.powerEfficient && info.smooth !== false)
          return name;
      } catch {}
    });
  let timer;
  try {
    const result = await Promise.race([
      Promise.all(probes),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve([]), 400);
      }),
    ]);
    return result.filter(Boolean);
  } finally {
    clearTimeout(timer);
  }
}
function formatsAvailable() {
  try {
    const codecs = RTCRtpSender.getCapabilities("video")?.codecs;
    if (codecs?.length)
      return new Set(codecs.map((c) => c.mimeType.split("/")[1].toUpperCase()));
  } catch {}
}
const release = (stream) =>
  stream?.getTracks().forEach((track) => track.stop());
export function broadcast({ player, toast, link, studio }) {
  const picker = $("broadcast"),
    audio = $("sound"),
    obs = $("cameraSource");
  const formats = formatsAvailable();
  const display = $("display"),
    devices = $("devices");
  const supported = !!navigator.mediaDevices?.getDisplayMedia;
  const actions = [display, devices, $("obsStart"), $("studioStart")];
  let attempt;
  function busy(active) {
    for (const action of actions) action.disabled = active;
    display.disabled = active || !supported;
  }
  busy(false);
  // Phones can’t share a screen, so they don’t offer it.
  $("cast").hidden = !supported;
  $("cast").onclick = () => {
    label($("help"), supported ? "cast.help" : "cast.unsupported");
    player.requestScreen();
  };
  picker.addEventListener("close", () => {
    release(attempt?.stream);
    attempt = null;
    busy(false);
    player.cancelScreen();
  });
  devices.onclick = async () => {
    const request = (attempt = {});
    busy(true);
    try {
      // Don't reopen devices if the browser already exposes their names.
      let list = await navigator.mediaDevices.enumerateDevices();
      for (const kind of ["audio", "video"]) {
        if (attempt !== request || !picker.open) return;
        if (
          list.some((d) => d.kind === kind + "input" && d.label && d.deviceId)
        )
          continue;
        try {
          release(await navigator.mediaDevices.getUserMedia({ [kind]: true }));
          list = await navigator.mediaDevices.enumerateDevices();
        } catch {}
      }
      if (attempt !== request || !picker.open) return;
      const previous = audio.value,
        camera = obs.value;
      audio.length = 2;
      obs.length = 0;
      for (const d of list) {
        if (!d.deviceId || !d.label) continue;
        if (d.kind === "audioinput") audio.add(new Option(d.label, d.deviceId));
        if (d.kind === "videoinput")
          obs.add(new Option(d.label, d.deviceId, false, /OBS/i.test(d.label)));
      }
      if ([...audio.options].some((option) => option.value === previous))
        audio.value = previous;
      if ([...obs.options].some((option) => option.value === camera))
        obs.value = camera;
      $("obs").hidden = !obs.length;
      label(
        $("help"),
        obs.length || audio.length > 2 ? "cast.helpDevices" : "cast.helpPerm",
      );
    } catch {
      if (attempt === request) label($("help"), "cast.helpPerm");
    } finally {
      if (attempt === request) {
        attempt = null;
        busy(false);
      }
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
  dialog.addEventListener("close", () => {
    target = null;
    $("inputs").disabled = false;
    input.disabled = false;
  });
  $("linuxAudio").hidden =
    !/Linux/.test(navigator.userAgent) || /Android/.test(navigator.userAgent);
  $("addSound").onclick = () => {
    target = { stream: player.stream };
    error.hidden = input.hidden = $("attachSound").hidden = true;
    dialog.showModal();
  };
  $("inputs").onclick = async () => {
    const request = target;
    const stale = () =>
      !dialog.open || target !== request || request.stream !== player.stream;
    $("inputs").disabled = true;
    error.hidden = input.hidden = $("attachSound").hidden = true;
    try {
      let devices = await navigator.mediaDevices.enumerateDevices();
      if (stale()) return;
      if (
        !devices.some((d) => d.kind === "audioinput" && d.label && d.deviceId)
      ) {
        const temp = await navigator.mediaDevices.getUserMedia({ audio: true });
        temp.getTracks().forEach((t) => t.stop());
        devices = await navigator.mediaDevices.enumerateDevices();
      }
      if (stale()) return;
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
      if (stale()) return;
      label(error, "cast.helpPerm");
      error.hidden = false;
    } finally {
      if (target === request) $("inputs").disabled = false;
    }
  };
  input.onchange = () => ($("attachSound").disabled = !input.value);
  $("attachSound").onclick = async () => {
    const request = target,
      stream = request.stream;
    $("inputs").disabled = input.disabled = $("attachSound").disabled = true;
    try {
      const [track] = (await captureAudio(input.value)).getAudioTracks();
      if (
        !dialog.open ||
        request !== target ||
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
      if (target !== request || !dialog.open) return;
      label(error, "cast.helpFail");
      error.hidden = false;
    } finally {
      if (target === request) {
        $("inputs").disabled = input.disabled = false;
        input.onchange();
      }
    }
  };
  async function start(useOBS) {
    if (attempt) return;
    const request = (attempt = {});
    busy(true);
    const [height, fps] = $("quality").value.split("-").map(Number);
    const width = Math.round((height * 16) / 9);
    const size = {
      width: { ideal: width, max: width },
      height: { ideal: height, max: height },
      frameRate: { ideal: fps, max: fps },
    };
    const selected = audio.value;
    const include = selected === "auto";
    const maxBitrate =
      height === 360
        ? 320000
        : height === 1080
          ? 16000000
          : fps === 60
            ? 5500000
            : 2900000;
    const preferred = $("codec").value;
    let source = useOBS ? "cam" : "display";
    let stream;
    const active = () =>
      attempt === request &&
      picker.open &&
      stream.getVideoTracks()[0]?.readyState === "live";
    try {
      // On Linux, scripts/game-audio.sh adds an input with every program but the
      // browser. A whole screen takes its sound from there.
      const clean =
        include &&
        !useOBS &&
        (await navigator.mediaDevices.enumerateDevices()).find(
          (d) =>
            d.kind === "audioinput" && /Tsuki_Game_Audio_Clean/.test(d.label),
        );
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
          // Without this, a whole screen sends friends their own voices back.
          // Chrome obeys it on Windows 11 and macOS 14.2 or later only.
          audio: include && { restrictOwnAudio: true },
          systemAudio: include && !clean ? "include" : "exclude",
          windowAudio: include ? "window" : "exclude",
          selfBrowserSurface: "exclude",
          surfaceSwitching: "include",
        });
      }
      if (!active()) return release(stream);
      request.stream = stream;
      if (!include && selected !== "none") {
        source = "mic";
        const sound = await captureAudio(selected);
        stream.addTrack(sound.getAudioTracks()[0]);
      }
      let echoes = false;
      if (
        !useOBS &&
        include &&
        stream.getVideoTracks()[0].getSettings().displaySurface === "monitor"
      ) {
        const [own] = stream.getAudioTracks();
        echoes = !!own && !own.getSettings().restrictOwnAudio;
        if (echoes) {
          own.stop();
          stream.removeTrack(own);
        }
        if (clean) {
          const sound = await captureAudio(clean.deviceId).catch(() => {});
          if (sound) stream.addTrack(sound.getAudioTracks()[0]);
        }
      }
      if (!active()) return release(stream);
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
      const fallback = preferred && formats && !formats.has(preferred);
      const codecs =
        preferred && !fallback
          ? [preferred]
          : await hardware(width, height, fps, maxBitrate, formats);
      if (!active()) return release(stream);
      stream.limits = {
        codecs,
        maxFramerate: fps,
        maxBitrate,
        // "Smooth" gives up sharpness before frames when something is short.
        smooth: height === 720 && fps === 60,
      };
      player.screen(stream);
      request.stream = null;
      picker.close();
      if (player.stream !== stream) return release(stream);
      if (!hasSound() && selected !== "none")
        toast(t(echoes ? "cast.echoes" : "cast.noSound"));
      else if (fallback) toast(t("cast.codecFallback"));
      let sounded = hasSound(),
        strained = 0;
      async function stats() {
        if (player.stream !== stream) return;
        $("addSound").hidden = hasSound();
        if (sounded && !hasSound()) toast(t("cast.soundLost"));
        sounded = hasSound();
        let report;
        try {
          report = await link()?.metrics();
        } catch {}
        if (player.stream !== stream) return;
        strained = report?.qualityLimitationReason === "cpu" ? strained + 1 : 0;
        if (strained === 4 && height > 720) toast(t("cast.strained"));
        // The bar says what people see; hovering tells the rest.
        $("stats").textContent =
          (report?.frameHeight ? report.frameHeight + "p" : t("stream.ready")) +
          " · " +
          t(hasSound() ? "stream.sound" : "stream.mute");
        $("stats").title = report?.frameHeight
          ? [
              Math.round(report.framesPerSecond ?? 0) + " FPS",
              report.codec,
              t("stream.target") + " " + height + "p",
            ]
              .filter(Boolean)
              .join(" · ")
          : "";
        if (player.stream === stream) setTimeout(stats, 2500);
      }
      stats();
    } catch (err) {
      release(stream);
      if (attempt !== request || !picker.open) return;
      // Closing the browser's own picker is reported as "not allowed".
      if (
        err.name === "AbortError" ||
        (source === "display" &&
          err.name === "NotAllowedError" &&
          !/system/i.test(err.message))
      )
        label($("help"), "cast.cancelled");
      else if (
        ["NotAllowedError", "NotFoundError", "NotReadableError"].includes(
          err.name,
        )
      ) {
        $("help").removeAttribute("data-i18n");
        $("help").textContent = permission(source, err);
      } else label($("help"), "cast.helpFail");
    } finally {
      if (attempt === request) {
        attempt = null;
        busy(false);
      }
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
