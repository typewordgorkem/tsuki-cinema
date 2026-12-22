// What friends see of the camera: a filter over the picture, or a blurred
// background. Everything happens on this computer, before anything is sent.
const looks = {
  warm: "sepia(.35) saturate(1.25) brightness(1.05)",
  cool: "hue-rotate(-12deg) saturate(1.1) brightness(1.05) contrast(1.03)",
  vivid: "saturate(1.6) contrast(1.1)",
  mono: "grayscale(1) contrast(1.1)",
};
const TICK = 50,
  store = "tsuki-look";
const paints = () =>
  "filter" in CanvasRenderingContext2D.prototype &&
  "captureStream" in HTMLCanvasElement.prototype;
export const usable = (look) =>
  look === "none" ||
  (look === "blur"
    ? "captureStream" in HTMLCanvasElement.prototype
    : look in looks && paints());
let look = "none";
try {
  look = localStorage.getItem(store) || "none";
} catch {}
export const current = () => (usable(look) ? look : "none");
export function choose(next) {
  look = next;
  try {
    localStorage.setItem(store, next);
  } catch {}
}
// Judges the time each picture takes. True once it is too slow for long.
export function pace(limit = 45, frames = 30) {
  let mean = 0,
    n = 0;
  return (ms) => {
    n++;
    mean += (ms - mean) / Math.min(n, frames);
    return n > frames && mean > limit;
  };
}
let library;
function segmenter() {
  library ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "vendor/segment/selfie_segmentation.js";
    s.onload = resolve;
    s.onerror = () => {
      library = null;
      s.remove();
      reject(Error("blur unavailable"));
    };
    document.head.append(s);
  });
  return library.then(() => {
    const model = new window.SelfieSegmentation({
      locateFile: (file) => "vendor/segment/" + file,
    });
    model.setOptions({ modelSelection: 1 });
    return model;
  });
}
// Page timers sleep in a background tab, where the call goes on; a worker's
// do not.
function ticker(run) {
  const url = URL.createObjectURL(
      new Blob([`setInterval(() => postMessage(0), ${TICK})`]),
    ),
    worker = new Worker(url);
  URL.revokeObjectURL(url);
  worker.onmessage = run;
  return () => worker.terminate();
}
// Returns the camera's own track, or one with the chosen look. lost(reason)
// says why a look was given up.
export async function dress(raw, lost = () => {}) {
  const kind = current();
  if (kind === "none") return raw;
  const video = document.createElement("video"),
    canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d"),
    small = document.createElement("canvas"),
    soft = small.getContext("2d");
  video.muted = video.playsInline = true;
  video.srcObject = new MediaStream([raw]);
  const { width = 480, height = 360 } = raw.getSettings();
  canvas.width = width;
  canvas.height = height;
  small.width = Math.max(1, Math.round(width / 20));
  small.height = Math.max(1, Math.round(height / 20));
  const out = canvas.captureStream().getVideoTracks()[0],
    slow = pace(),
    release = out.stop.bind(out);
  let model,
    ready = false,
    busy = false,
    over = false,
    plain = false;
  const end = () => {
    if (over) return;
    over = true;
    halt();
    raw.stop();
    release();
    video.srcObject = null;
    model?.close().catch(() => {});
  };
  // Giving up on the blur closes the camera: going on without it would show
  // the room the person wanted hidden.
  const fail = (reason) => {
    if (over) return;
    choose("none");
    if (kind === "blur") {
      end();
      out.onended?.();
    } else plain = true;
    lost(kind === "blur" ? reason + ".blur" : reason);
  };
  const blurred = (picture) => {
    soft.imageSmoothingQuality = "high";
    soft.drawImage(picture, 0, 0, small.width, small.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, width, height);
  };
  const halt = ticker(async () => {
    if (busy || over || video.readyState < 2) return;
    busy = true;
    const from = performance.now();
    try {
      if (kind !== "blur") {
        ctx.filter = plain ? "none" : looks[kind];
        ctx.drawImage(video, 0, 0, width, height);
      } else if (ready) await model.send({ image: video });
      else blurred(video);
    } catch {
      fail("look.failed");
    }
    // The first pictures include starting the model.
    if ((kind !== "blur" || ready > 5) && !plain)
      if (slow(performance.now() - from)) fail("look.slow");
    if (ready) ready++;
    busy = false;
  });
  out.stop = end;
  out.getSettings = () => raw.getSettings();
  raw.onended = () => {
    end();
    out.onended?.();
  };
  await video.play().catch(() => {});
  // Only after the caller has the track, so a failure reaches its onended.
  const load = () =>
    segmenter()
      .then(async (m) => {
        if (over) return m.close();
        model = m;
        m.onResults(({ segmentationMask, image }) => {
          if (over) return;
          ctx.globalCompositeOperation = "copy";
          ctx.drawImage(segmentationMask, 0, 0, width, height);
          ctx.globalCompositeOperation = "source-in";
          ctx.drawImage(image, 0, 0, width, height);
          ctx.globalCompositeOperation = "destination-over";
          blurred(image);
          ctx.globalCompositeOperation = "source-over";
        });
        await m.initialize();
        ready = 1;
      })
      .catch(() => fail("look.failed"));
  if (kind === "blur") setTimeout(load);
  return out;
}
