import { movieSource, toggleMovie, attachAudio } from "./mixer.mjs";
import { chooser } from "./catalog.mjs";
import { platform, platformControls } from "./platform.mjs";
import { source, token, valid, correct, cues } from "./core.mjs";
import { embed } from "./embeds.mjs";
import { relay, search as searchable } from "./mode.mjs";
import { finder, titleOf } from "./search.mjs";
import { t, label, onLang } from "./i18n.mjs";
const $ = (id) => document.getElementById(id);
let api;
function youtube() {
  if (!api)
    api = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = (e) => {
        api = null;
        reject(e);
      };
      document.head.append(s);
    });
  return api;
}
const QUALITY = {
  hd2160: "2160p",
  hd1440: "1440p",
  hd1080: "1080p",
  hd720: "720p",
  large: "480p",
  medium: "360p",
  small: "240p",
  tiny: "144p",
  auto: null,
};
export function createPlayer({
  send,
  toast,
  host,
  link,
  self,
  me,
  streamOf,
  clock,
  crowd,
  studio,
  changed = () => {},
  room,
}) {
  const video = $("film"),
    box = $("youtube"),
    unlock = $("unlock"),
    ended = $("ended"),
    caption = $("caption");
  let item,
    yt,
    ready = false,
    pending,
    ignore = 0,
    timer,
    watch,
    sharing,
    object,
    owns = false,
    blocked,
    nudge,
    want = false,
    held = false,
    holding,
    stalling,
    // Since when this video is loading, and whether the others went on.
    stalled = false,
    passed = false,
    quality = "auto",
    heard = "auto",
    tuned = false,
    // The speed everyone watches at, and when this player was last told one.
    rate = 1,
    paced = 1,
    told = 0,
    feed;
  // Peers whose video is loading; everyone waits for them.
  const waiting = new Map();
  const tabs = platformControls(send, host, toast);
  const shared = () => item?.kind === "file" || item?.kind === "screen";
  // Plays the OBS stream from the server's relay over WHEP, retrying until
  // OBS is publishing.
  function watchStudio(desc) {
    let pc,
      session,
      retry,
      gone = false;
    const tick = () => {
      if (!gone) retry = setTimeout(connect, 2000);
    };
    async function connect() {
      pc?.close();
      pc = new RTCPeerConnection({ iceServers: relay?.iceServers || [] });
      const stream = new MediaStream();
      for (const kind of ["video", "audio"])
        pc.addTransceiver(kind, { direction: "recvonly" });
      pc.ontrack = (e) => {
        // Keep the playout buffer short; this is a live game.
        if ("jitterBufferTarget" in e.receiver)
          e.receiver.jitterBufferTarget = 0;
        stream.addTrack(e.track);
      };
      pc.onconnectionstatechange = () => {
        if (["failed", "closed"].includes(pc.connectionState) && !gone) {
          $("stats").textContent = t("stream.obsWait");
          tick();
        }
      };
      try {
        await pc.setLocalDescription();
        // Send every candidate in the offer; the relay has no trickle here.
        await new Promise((r) => {
          if (pc.iceGatheringState === "complete") return r();
          pc.onicegatheringstatechange = () =>
            pc.iceGatheringState === "complete" && r();
          setTimeout(r, 1500);
        });
        const r = await fetch(desc.path + "/whep", {
          method: "POST",
          headers: { "content-type": "application/sdp" },
          body: pc.localDescription.sdp,
        });
        if (!r.ok) throw new Error(r.status);
        session = r.headers.get("location");
        await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
        if (gone || desc !== item) return;
        video.srcObject = stream;
        attachAudio();
        play();
        report(pc);
      } catch {
        if (!gone) $("stats").textContent = t("stream.obsWait");
        tick();
      }
    }
    let seen = -1,
      frozen = 0;
    async function report(conn) {
      if (gone || conn !== pc) return;
      let line = t("stream.obs");
      try {
        const stats = await conn.getStats();
        for (const r of stats.values())
          if (r.type === "inbound-rtp" && r.kind === "video" && r.frameHeight) {
            line += " · " + r.frameHeight + "p";
            frozen = r.framesDecoded === seen ? frozen + 1 : 0;
            seen = r.framesDecoded;
            $("stats").title =
              Math.round(r.framesPerSecond || 0) +
              " FPS · " +
              (stats.get(r.codecId)?.mimeType.split("/")[1] || "");
          }
      } catch {}
      // The browser takes far longer to notice that OBS has stopped.
      if (frozen > 1) {
        frozen = 0;
        $("stats").textContent = t("stream.obsWait");
        return tick();
      }
      $("stats").textContent = line;
      setTimeout(() => report(conn), 2500);
    }
    connect();
    return {
      close() {
        gone = true;
        clearTimeout(retry);
        pc?.close();
        if (session) fetch(session, { method: "DELETE" }).catch(() => {});
      },
    };
  }
  const snapshot = () => ({
    time: yt ? yt.getCurrentTime() : video.currentTime,
    playing: yt ? yt.getPlayerState() === 1 : !video.paused,
  });
  const length = () => (yt ? yt.getDuration?.() : video.duration);
  const atEnd = (time) => time >= length() - 0.3;
  let acted = 0;
  function publish(pulse = false, late = false) {
    if (
      !item ||
      !ready ||
      (!owns && shared()) ||
      (held && pulse) ||
      Date.now() < ignore ||
      item.kind === "screen"
    )
      return;
    const s = snapshot();
    // Once it has ended, YouTube may call itself paused at 0:00. Sent on,
    // that would wind everyone back to the start.
    if (yt && !ended.hidden && !s.playing) return;
    // Players pause just before they report the end. Sent on, that pause
    // would stop the others short of their own end and stall the queue. A
    // real pause there (live channels are always at their end) goes out late.
    if (!s.playing && atEnd(s.time) && !late) {
      const key = item.key;
      if (!pulse)
        setTimeout(() => {
          if (item?.key === key && ended.hidden && !snapshot().playing)
            publish(false, true);
        }, 800);
      return;
    }
    if (!pulse) acted = Date.now();
    // Pressing play during a wait means going on without the slow one; moving
    // the film only moves it, and the wait goes on.
    const still = held && !s.playing;
    if (held && s.playing) release();
    if (still) s.playing = want;
    want = s.playing;
    send({
      sync: item.key,
      ...s,
      held: still,
      rate,
      pulse,
      ...(shared() &&
        Number.isFinite(video.duration) && {
          length: video.duration,
        }),
      at: clock(),
      ...(host && item.kind === "youtube" && { quality }),
    });
  }
  const queue = [];
  // Lets the others know who did what; the person who did it already knows.
  function did(what, by, who = "host") {
    send({ did: what, by, who });
    if (who !== self())
      toast(t("did." + what, { name: by || t("peer.someone") }));
  }
  // "from" on a film means whoever streams it, so the list says "owner".
  function enqueue(raw, by = me(), owner = self()) {
    if (queue.length >= 40) {
      $("warning").textContent = t("queue.full");
      return false;
    }
    if (typeof raw !== "string" || raw.length > 4096) throw Error();
    const entry = { ...source(raw), raw, key: token(), by, owner, votes: [] };
    if (queue.some((e) => e.kind === entry.kind && e.id === entry.id)) {
      if (owner === self()) $("warning").textContent = t("queue.twice");
      return false;
    }
    if (host) {
      queue.push(entry);
      // Nothing is on after the last film, so the new one starts at once.
      // With company it opens a vote, so the others can suggest something too.
      if (!ended.hidden && (queue.length === 1 || due > Date.now() + BALLOT)) {
        if (crowd().length < 2) return next();
        count(BALLOT);
        over();
      }
      broadcastQueue();
      did("queued", by, owner);
    } else send({ to: "host", enqueue: raw });
  }
  // Votes come in bursts, and each would send everyone the whole list.
  let telling, stale;
  function broadcastQueue() {
    showQueue();
    stale = true;
    if (!telling) tell();
  }
  function tell() {
    telling = 0;
    if (!stale) return;
    stale = false;
    send({ queue });
    telling = setTimeout(tell, 150);
  }
  // Writes the best name known for a queued video into an element.
  function named(entry, el) {
    const { hostname, pathname } = new URL(entry.raw);
    el.textContent =
      hostname +
      " · " +
      (entry.kind === "video" ? pathname.split("/").pop() : entry.id);
    if (entry.kind === "youtube")
      titleOf(entry.id).then((name) => name && (el.textContent = name));
  }
  function move(entry, step) {
    const from = queue.indexOf(entry),
      to = from + step;
    if (from < 0 || !queue[to]) return false;
    [queue[from], queue[to]] = [queue[to], queue[from]];
    return true;
  }
  // The host clears any entry, others the ones they added themselves.
  function drop(key, owner) {
    if (!host) return send({ to: "host", unqueue: key });
    const at = queue.findIndex(
      (e) => e.key === key && (!owner || e.owner === owner),
    );
    if (at < 0) return;
    queue.splice(at, 1);
    broadcastQueue();
  }
  // A vote lifts a video past those with fewer votes. The rest stay in the
  // order the host gave them.
  function vote(key, who) {
    const entry = queue.find((e) => e.key === key);
    if (!entry) return;
    entry.votes = entry.votes.includes(who)
      ? entry.votes.filter((id) => id !== who)
      : [...entry.votes, who];
    const votes = (step) =>
      queue[queue.indexOf(entry) + step]?.votes.length ?? entry.votes.length;
    while (votes(-1) < entry.votes.length) move(entry, -1);
    while (votes(1) > entry.votes.length) move(entry, 1);
    // Everyone has chosen, so there is nothing left to wait for.
    if (
      due > Date.now() + 1500 &&
      crowd().every((id) => queue.some((e) => e.votes.includes(id)))
    ) {
      count(1500);
      over();
    }
    broadcastQueue();
  }
  function showQueue() {
    const list = $("queue"),
      { key, act } = document.activeElement?.dataset ?? {};
    list.hidden = $("queueTitle").hidden = !queue.length;
    list.replaceChildren();
    for (const [i, entry] of queue.entries()) {
      const row = document.createElement("li"),
        about = document.createElement("span"),
        title = document.createElement("b"),
        by = document.createElement("small"),
        tools = document.createElement("div");
      named(entry, title);
      by.textContent = entry.by ? t("queue.by", { name: entry.by }) : "";
      about.append(title, by);
      if (entry.kind === "youtube") {
        const img = document.createElement("img");
        img.src = "https://i.ytimg.com/vi/" + entry.id + "/mqdefault.jpg";
        img.alt = "";
        row.append(img);
      }
      const button = (act, name, shown, run) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.key = entry.key;
        b.dataset.act = act;
        if (["up", "down", "vote"].includes(act)) {
          b.title = t(name);
          b.setAttribute("aria-label", t(name));
        } else label(b, name);
        b.hidden = !shown;
        b.onclick = run;
        tools.append(b);
        return b;
      };
      const count = entry.votes.length,
        voted = entry.votes.includes(self());
      const like = button("vote", "queue.vote", true, () =>
        host ? vote(entry.key, "host") : send({ to: "host", vote: entry.key }),
      );
      like.textContent = "👍 " + count;
      like.setAttribute("aria-label", t("queue.votes", { n: count }));
      like.setAttribute("aria-pressed", String(voted));
      const shift = (step) => () => move(entry, step) && broadcastQueue();
      button("up", "queue.up", host && i > 0, shift(-1)).textContent = "↑";
      button(
        "down",
        "queue.down",
        host && i < queue.length - 1,
        shift(1),
      ).textContent = "↓";
      button("play", "queue.play", host, () => {
        queue.splice(queue.indexOf(entry), 1);
        broadcastQueue();
        $("picker").close();
        start(entry, true, null, true);
      });
      button("remove", "queue.remove", host || entry.owner === self(), () => {
        drop(entry.key);
        $("url").focus();
      });
      row.append(about, tools);
      list.append(row);
    }
    // The list is drawn anew, so the keyboard goes back to where it was.
    if (key && list.isConnected) {
      const same = [...list.querySelectorAll(`[data-key="${key}"]`)];
      (
        same.find((b) => b.dataset.act === act && !b.hidden) ||
        same.find((b) => !b.hidden)
      )?.focus();
    }
    showNext();
  }
  // After a film the next one waits a few seconds, so anyone can hold it.
  const PAUSE = 5000,
    BALLOT = 15000,
    BROWSE = 60000;
  let due = 0,
    counting;
  function next() {
    const entry = queue.shift();
    if (!entry) return;
    broadcastQueue();
    start(entry, true, null, true);
  }
  function count(ms) {
    clearInterval(counting);
    due = ms > 0 ? Date.now() + ms : 0;
    if (due)
      counting = setInterval(() => {
        if (ended.hidden || !queue.length) count(0);
        else if (host && Date.now() >= due) next();
        else showNext();
      }, 250);
    showNext();
  }
  let upcoming;
  function showNext() {
    const entry = !ended.hidden && queue[0],
      voting = !!entry && crowd().length > 1;
    $("upNext").hidden = !entry;
    showBallot(voting && queue.length > 1 ? queue.slice(0, 8) : []);
    $("nextWait").hidden = !due;
    if (!entry) return;
    if (upcoming !== entry.key) named(entry, $("nextName"));
    upcoming = entry.key;
    $("nextIn").textContent = due
      ? t(voting && queue.length > 1 ? "next.vote" : "next.in", {
          n: Math.max(1, Math.ceil((due - Date.now()) / 1000)),
        })
      : t("queue.title");
  }
  // The queue doubles as the ballot: its votes decide what comes first.
  let drawn;
  function showBallot(list) {
    const state = JSON.stringify(list.map((e) => [e.key, e.votes]));
    if (state === drawn) return;
    drawn = state;
    const box = $("ballot"),
      { key } = document.activeElement?.dataset ?? {};
    box.hidden = !list.length;
    box.replaceChildren();
    for (const entry of list) {
      const row = document.createElement("li"),
        b = document.createElement("button"),
        art = document.createElement(entry.kind === "youtube" ? "img" : "i"),
        title = document.createElement("b"),
        count = document.createElement("span");
      if (entry.kind === "youtube") {
        art.src = "https://i.ytimg.com/vi/" + entry.id + "/mqdefault.jpg";
        art.alt = "";
      }
      named(entry, title);
      count.textContent = "👍 " + entry.votes.length;
      b.type = "button";
      b.dataset.key = entry.key;
      b.setAttribute("aria-pressed", String(entry.votes.includes(self())));
      b.onclick = () =>
        host ? vote(entry.key, "host") : send({ to: "host", vote: entry.key });
      b.append(art, title, count);
      row.append(b);
      box.append(row);
      if (key === entry.key) b.focus();
    }
  }
  // Why it never played, if that is how it ended.
  let failed;
  const over = () =>
    send({
      over: item.key,
      due: due && Math.max(1, due - Date.now()),
      why: failed,
    });
  function finish(why) {
    failed = why;
    if (why) label(ended.querySelector("p"), why);
    ended.hidden = false;
    // Nothing may resume a film that is over: it would start from 0:00.
    want = false;
    clearTimeout(stalling);
    blocked = clearTimeout(blocked);
    unlock.hidden = true;
    if (!host || !item) return showNext();
    const choice = queue.length > 1 && crowd().length > 1;
    count(queue.length ? (choice ? BALLOT : PAUSE) : 0);
    over();
  }
  // Anyone may start the next video or hold it, as with play and pause.
  function answer(what) {
    if (ended.hidden) return;
    if (!host) return send({ to: "host", next: what, key: item?.key });
    if (what === "now") return next();
    count(what === "browse" ? BROWSE : 0);
    over();
  }
  $("nextNow").onclick = () => {
    send({ did: "now" });
    answer("now");
  };
  $("nextWait").onclick = () => {
    send({ did: "held" });
    answer("wait");
  };
  let leaving = false;
  function reset() {
    // Someone deep in a game would go on believing that friends still see it.
    if (sharing && item?.kind === "screen" && !leaving) toast(t("cast.ended"));
    leaving = false;
    if (item) changed();
    movieSource(null);
    tabs.reset();
    $("soundPicker").close();
    $("addSound").hidden = true;
    clearInterval(timer);
    clearInterval(watch);
    blocked = clearTimeout(blocked);
    clearTimeout(holding);
    clearTimeout(stalling);
    feed?.close();
    feed = null;
    rate = 1;
    pace(1);
    count(0);
    waiting.clear();
    $("waitFor").hidden = true;
    aimed = null;
    want = held = stalled = tuned = false;
    quality = heard = "auto";
    item = null;
    ready = false;
    pending = null;
    ignore = 0;
    owns = false;
    yt?.destroy();
    yt = null;
    ended.hidden = true;
    label(ended.querySelector("p"), "yt.ended");
    lines = [];
    $("subTools").hidden = true;
    subs = said = null;
    caption.hidden = $("subs").hidden = true;
    box.replaceChildren();
    if (sharing) {
      sharing.getTracks().forEach((t) => t.stop());
      sharing = null;
      link()?.update(2, null);
      link()?.update(3, null);
    }
    video.onended =
      video.onloadedmetadata =
      video.onerror =
      video.onplay =
      video.onpause =
      video.onseeked =
      video.onwaiting =
      video.oncanplay =
      video.onplaying =
        null;
    video.pause();
    dropCopies();
    video.srcObject = null;
    video.removeAttribute("src");
    video.load();
    if (object) URL.revokeObjectURL(object);
    object = null;
    video.muted = false;
    video.controls = true;
    $("stats").title = "";
    $("stats").removeAttribute("data-i18n");
    unlock.hidden = video.hidden = box.hidden = $("streamBar").hidden = true;
    $("fileControls").hidden = true;
    $("stop").hidden = false;
    $("welcome").hidden = false;
    showSpeed();
  }
  // A remote command is echoed by the player once it takes effect, which may
  // take a while when it buffers; that echo must not be sent back.
  function settle() {
    if (ignore > Date.now() + 400) ignore = Date.now() + 300;
  }
  function play() {
    if (yt) {
      yt.playVideo();
      // Browsers refuse playback with sound until the page has been touched once.
      // The host's reports ask again and again; the first wait counts.
      blocked ||= setTimeout(() => {
        blocked = 0;
        if (yt && ![1, 3].includes(yt.getPlayerState())) unlock.hidden = false;
      }, 2500);
    } else
      video
        .play()
        .then(() => {
          unlock.hidden = true;
          settle();
        })
        .catch((e) => {
          if (e.name === "NotAllowedError") unlock.hidden = false;
        });
  }
  unlock.onclick = play;
  // Anyone may restart; the room follows through the usual play message.
  $("again").onclick = () => {
    send({ did: "again" });
    if (shared() && !owns) return fileCommand("restart");
    if (yt) yt.seekTo(0, true);
    else video.currentTime = 0;
    play();
  };
  // Subtitles are drawn here, not by the video element, so guests watching
  // a shared file see them at the sender's time.
  let delay = 0,
    restoreDelay;
  function offset(seconds) {
    delay = Math.round(seconds * 2) / 2;
    $("delay").textContent = t("sec", { n: (delay > 0 ? "+" : "") + delay });
  }
  function subtitles(text) {
    const parsed = cues(text);
    if (!parsed.length) return false;
    lines = parsed;
    offset(restoreDelay || 0);
    restoreDelay = undefined;
    $("subTools").hidden = false;
    return true;
  }
  $("captions").onclick = () => {
    const show = $("captions").getAttribute("aria-pressed") !== "true";
    $("captions").setAttribute("aria-pressed", String(show));
    if (!show) caption.hidden = true;
  };
  $("earlier").onclick = () => offset(delay - 0.5);
  $("later").onclick = () => offset(delay + 0.5);
  let lines = [],
    subs,
    said;
  setInterval(() => {
    if (!lines.length || $("captions").getAttribute("aria-pressed") !== "true")
      return;
    const now = shared() && !owns ? said && ahead() : ready && snapshot().time;
    const cue =
      typeof now === "number" &&
      lines.find((c) => now - delay >= c.s && now - delay <= c.e);
    caption.hidden = !cue;
    if (cue && caption.textContent !== cue.text) caption.textContent = cue.text;
  }, 200);
  // Where the person sharing a file is by now.
  const ahead = () =>
    said.time +
    (said.playing ? ((clock() - said.at) / 1000) * (said.rate || 1) : 0);
  const SUBS = 600000;
  // Many Turkish subtitle files still use the old Windows encoding.
  function decode(bytes) {
    const [a, b] = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
    if (a + b === 0xff + 0xfe)
      return new TextDecoder(a === 0xff ? "utf-16le" : "utf-16be").decode(
        bytes,
      );
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder("windows-1254").decode(bytes);
    }
  }
  $("subs").onclick = () => $("subsFile").click();
  $("subsFile").onchange = () => {
    addSubs($("subsFile").files[0]);
    $("subsFile").value = "";
  };
  async function addSubs(file) {
    if (!file || !item) return;
    const current = item;
    const text = file.size <= SUBS ? decode(await file.arrayBuffer()) : "";
    if (item !== current) return;
    if (!subtitles(text)) return toast(t("subs.bad"));
    subs = text;
    // Whoever plays the film hands them on, also to people who come later.
    send({ subs, key: item.key, ...(!owns && { to: item.from || "host" }) });
    toast(t("subs.added"));
  }
  // Tells viewers of a shared file what their play button would do.
  function filePaused() {
    if (owns && item?.kind === "file")
      send({ filePaused: video.paused, key: item.key });
  }
  function fileCommand(action, at) {
    if (item?.kind !== "file" || owns) return;
    send({ fileCommand: item.key, action, at, to: item.from });
  }
  // Viewers of a shared file get its clock, and may jump like anyone else.
  const spot = $("fileSeek");
  const clockface = (s) => {
    const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60];
    return (
      (h ? h + ":" + String(m).padStart(2, "0") : m) +
      ":" +
      String(Math.floor(s) % 60).padStart(2, "0")
    );
  };
  function showSpot() {
    const total = said?.length;
    spot.hidden = $("fileTime").hidden = !total;
    if (!total || $("fileControls").hidden) return;
    spot.max = total;
    if (!spot.matches(":active")) spot.value = Math.min(total, ahead());
    say();
  }
  setInterval(showSpot, 500);
  // The arrow keys move it without pressing it, so the value stays as it is.
  const say = () => {
    const now = clockface(Number(spot.value)) + " / " + clockface(said?.length);
    $("fileTime").textContent = now;
    spot.setAttribute("aria-valuetext", now);
  };
  spot.oninput = say;
  spot.onchange = () => {
    fileCommand("seek", Number(spot.value));
    // Shown at once; the sender confirms it a moment later.
    if (said) said = { ...said, time: Number(spot.value), at: clock() };
  };
  $("toggleFile").onclick = () => fileCommand("toggle");
  $("rewind").onclick = () => fileCommand(-10);
  $("skipFile").onclick = () => fileCommand(10);
  // Media keys for whoever controls the film; a guest watching a share cannot.
  document.addEventListener("keydown", (e) => {
    if (
      !item ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest(
        "input:not([type=range], [type=checkbox]), textarea, select, dialog, [contenteditable]",
      ) ||
      (e.target.matches("input") && !/^[a-z]$/i.test(e.key)) ||
      // Space on a focused button presses that button, and on a focused video
      // the browser's own controls already answer it.
      (e.key === " " &&
        (e.target.closest("button") || (e.target === video && video.controls)))
    )
      return;
    // Letters work with Caps Lock on.
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === "c" && lines.length) return $("captions").click();
    if (key === "m") {
      e.preventDefault();
      return toggleMovie();
    }
    if (key === "f") return $("wide").click();
    if (item.kind === "file" && !owns) {
      const action = {
        " ": "toggle",
        k: "toggle",
        ArrowLeft: -5,
        ArrowRight: 5,
        j: -10,
        l: 10,
      }[key];
      if (action) {
        e.preventDefault();
        fileCommand(action);
      }
      return;
    }
    if (!ready || (shared() && !owns) || item.kind === "screen") return;
    const s = snapshot(),
      step = { ArrowLeft: -5, ArrowRight: 5, j: -10, l: 10 }[key];
    if (key === " " || key === "k") {
      e.preventDefault();
      if (s.playing) yt ? yt.pauseVideo() : video.pause();
      else play();
    } else if (step) {
      e.preventDefault();
      const to = Math.max(0, s.time + step);
      if (yt) yt.seekTo(to, true);
      else video.currentTime = to;
    }
  });
  $("next").onclick = () => {
    // Nothing may start behind the picker while someone is still choosing.
    if (due) answer("browse");
    $("change").click();
  };
  // Stays for as long as the wait does, or the film just looks frozen.
  function waitNote() {
    const [text, button] = $("waitFor").children;
    $("waitFor").hidden = !waiting.size && !(stalled && !passed);
    text.textContent = stalled
      ? t("video.slow")
      : t("video.loading", { name: [...waiting.values()].join(", ") });
    button.hidden = !!stalled;
  }
  $("waitFor").querySelector("button").onclick = () => {
    release();
    // A jump made a moment ago must not hide this from the others.
    ignore = 0;
    play();
  };
  // Pauses while anyone is still loading and resumes once all are ready.
  function hold() {
    const on = waiting.size > 0;
    waitNote();
    if (on === held) return;
    held = on;
    clearTimeout(holding);
    if (on) {
      // A peer that never recovers must not freeze the room for good.
      holding = setTimeout(() => {
        toast(t("video.waited", { name: [...waiting.values()].join(", ") }));
        waiting.clear();
        hold();
      }, 15000);
      ignore = Date.now() + 1000;
      if (yt) yt.pauseVideo();
      else video.pause();
    } else if (want) {
      ignore = Date.now() + 1500;
      play();
    }
  }
  // A short load after a seek is normal; only a longer one holds the room.
  function loading(on) {
    clearTimeout(stalling);
    if (on)
      stalling = setTimeout(() => {
        const still = yt
          ? yt.getPlayerState() === 3
          : !video.paused && video.readyState < 3;
        if (!still || !want || held || stalled) return;
        stalled = Date.now();
        passed = false;
        waitNote();
        send({ stall: item.key, on: true });
      }, 1000);
    else if (stalled) {
      stalled = false;
      waitNote();
      send({ stall: item.key, on: false });
    }
  }
  // The embed API cannot set quality; Tsuki Sync reads and sets it in the frame.
  function ask(set) {
    yt?.getIframe?.()?.contentWindow?.postMessage(
      { tsuki: "quality", set },
      "https://www.youtube.com",
    );
  }
  window.addEventListener("message", (e) => {
    if (
      !yt ||
      e.origin !== "https://www.youtube.com" ||
      e.source !== yt.getIframe?.()?.contentWindow ||
      e.data?.tsuki !== "quality" ||
      !Object.hasOwn(QUALITY, e.data.pref)
    )
      return;
    if (!tuned && !host && heard !== "auto") ask(heard);
    tuned = true;
    if (!host || e.data.pref === quality) return;
    quality = e.data.pref;
    publish();
  });
  function listen(q) {
    if (!Object.hasOwn(QUALITY, q) || q === heard) return;
    heard = q;
    if (tuned) ask(q);
    toast(t(tuned ? "q.changed" : "q.chose", { q: QUALITY[q] ?? t("q.auto") }));
  }
  // Plays slightly faster or slower until the gap is gone, then returns to 1x.
  // Everything is measured from the speed the room has chosen.
  function pace(factor, gap = 0) {
    clearTimeout(nudge);
    let speed = rate * factor;
    if (yt) {
      const rates = yt.getAvailablePlaybackRates?.() || [1];
      speed = rates.reduce((a, b) =>
        Math.abs(b - speed) < Math.abs(a - speed) ? b : a,
      );
      // YouTube may offer only coarse steps; then catch up only larger gaps.
      if (factor !== 1 && Math.abs(speed / rate - 1) > 0.3) speed = rate;
      if (speed !== paced) told = Date.now();
      yt.setPlaybackRate?.(speed);
    } else video.playbackRate = speed;
    paced = speed;
    if (factor !== 1 && speed !== rate)
      nudge = setTimeout(() => pace(1), (gap / (speed - rate)) * 1000);
  }
  const speedy = (v) => Number.isFinite(v) && v >= 0.25 && v <= 2;
  let chose = 0;
  function showSpeed() {
    const list = $("speed");
    $("speedRow").hidden = !["youtube", "video", "file"].includes(item?.kind);
    if (![...list.options].some((o) => Number(o.value) === rate))
      list.add(new Option(rate + "×", rate));
    list.value = String(rate);
  }
  function speed(value) {
    rate = value;
    if (!shared() || owns) pace(1);
    showSpeed();
    // Viewers of a shared file place its subtitles by these reports.
    if (shared() && owns) publish();
  }
  function choose(value) {
    if (!item || value === rate) return;
    chose = Date.now();
    speed(value);
    send({ rate: value, key: item.key });
  }
  $("speed").onchange = () => choose(Number($("speed").value));
  function release() {
    waiting.clear();
    held = false;
    clearTimeout(holding);
    waitNote();
  }
  let aimed = null;
  function apply(m) {
    if (speedy(m.rate) && m.rate !== rate && Date.now() - chose > 1500)
      speed(m.rate);
    if (!ready) {
      pending = m;
      return;
    }
    if (shared() && !owns) return;
    // Already at the end here; the sender is a moment behind, or an older
    // version reports its ended player as paused at 0:00.
    if (yt && !ended.hidden && !m.playing && m.time < 1) return;
    if (!ended.hidden && m.playing && m.time > length() - 1) return;
    // Project the sender's position to now using the shared room clock.
    const age = Number.isFinite(m.at)
      ? Math.min(5, Math.max(0, (clock() - m.at) / 1000))
      : 0;
    const target = m.time + (m.playing && !m.held ? age * rate : 0);
    if (held && m.playing && !m.pulse && !m.held) release();
    // Reports sent just before they stopped may still arrive.
    if (stalled && m.playing && !m.held && Date.now() - stalled > 1500) {
      passed = true;
      waitNote();
    }
    want = m.playing;
    const s = snapshot(),
      fix = correct(s.time, target, m.playing);
    if (fix === "seek" || s.playing !== m.playing) pace(1);
    else if (fix) pace(1 + Math.max(-0.15, Math.min(0.15, fix)), fix);
    const seek = fix === "seek";
    if (!seek && s.playing === m.playing) return;
    ignore = Date.now() + (m.playing ? 4000 : yt ? 850 : 350);
    if (seek) {
      if (yt) yt.seekTo(target, true);
      else {
        video.currentTime = target;
        aimed = video.currentTime;
      }
    }
    if (m.playing) return held || play();
    blocked = clearTimeout(blocked);
    unlock.hidden = true;
    if (yt) yt.pauseVideo();
    else video.pause();
  }
  function loaded() {
    ready = true;
    if (rate !== 1) pace(1);
    if (pending) {
      const m = pending;
      pending = null;
      apply(m);
    } else if (owns) publish();
  }
  function attach() {
    if (!sharing) return;
    if (sharing.limits) link()?.setLimits(sharing.limits);
    link()?.update(2, sharing.getVideoTracks()[0]);
    link()?.update(3, sharing.getAudioTracks()[0]);
  }
  function view() {
    const stream = item && streamOf(item.from);
    if (!stream || !shared() || owns) return;
    // After this element has captured a file, Chrome ends whatever tracks it
    // plays next as soon as it lets go of them, so play copies.
    const tracks = stream.getTracks();
    if (viewed.join() === tracks.map((t) => t.id).join()) return attachAudio();
    dropCopies();
    viewed = tracks.map((t) => t.id);
    video.hidden = false;
    // A live share has no timeline; a local pause would only freeze this view.
    video.controls = false;
    video.srcObject = new MediaStream(tracks.map((t) => t.clone()));
    attachAudio();
    play();
  }
  let viewed = [];
  function dropCopies() {
    if (viewed.length) video.srcObject?.getTracks().forEach((t) => t.stop());
    viewed = [];
  }
  function start(desc, mine, file, advance = false) {
    leaving ||= mine && !desc.from;
    cancel();
    const temporary = ["screen", "studio"].includes(desc.kind);
    if (temporary && item && !["screen", "studio"].includes(item.kind)) {
      const time =
        item.kind === "platform"
          ? tabs.suspend()
          : ready
            ? snapshot().time
            : said
              ? ahead()
              : 0;
      saved = {
        desc: item,
        time,
        subs,
        delay,
        rate,
        file: currentFile,
        over: !ended.hidden,
      };
    }
    const previousDelay = Number.isFinite(desc.resume)
      ? saved?.delay
      : undefined;
    if (!temporary) saved = null;
    currentFile = desc.kind === "file" ? file : null;
    reset();
    item = desc;
    restoreDelay = previousDelay;
    owns = mine;
    if (temporary) movieSource(owns ? null : "stream");
    else if (item.kind === "file" && !owns) movieSource("stream");
    else
      movieSource(
        { file: "movie", video: "movie", platform: "provider" }[item.kind] ||
          "embed",
      );
    if (host) send({ item });
    if (Number.isFinite(item.resume))
      pending = { time: item.resume, playing: false };
    showSpeed();
    $("welcome").hidden = true;
    if (item.kind === "platform") {
      tabs.show(item);
      return;
    }
    if (item.kind === "studio") {
      video.hidden = false;
      video.controls = false;
      // The streamer already hears the game; a second copy would echo.
      if (owns) video.muted = true;
      $("streamBar").hidden = false;
      $("stop").hidden = !owns;
      $("stats").textContent = t("stream.obsWait");
      feed = watchStudio(desc);
      return;
    }
    if (!shared() && host)
      timer = setInterval(() => {
        if (ready) publish(true);
      }, 2000);
    if (shared() && !owns) {
      $("fileControls").hidden = $("subs").hidden = item.kind !== "file";
      if (host) {
        $("streamBar").hidden = false;
        label($("stats"), "stream.guest");
      }
      view();
      return;
    }
    if (["youtube", "vimeo", "twitch"].includes(item.kind)) {
      // Embedded players report no state change for a seek while paused.
      let last = 0;
      watch = setInterval(() => {
        if (!yt || !ready) return;
        const now = snapshot();
        if (!now.playing && Math.abs(now.time - last) > 0.5) publish();
        last = now.time;
      }, 1000);
      box.hidden = false;
      const target = document.createElement("div");
      box.append(target);
      const events = {
        onReady: () => {
          if (item !== desc) return;
          movieSource("embed", yt);
          loaded();
          if (advance) play();
          ask();
          setTimeout(ask, 2000);
        },
        onStateChange: (e) => {
          if (item !== desc) return;
          loading(e.data === 3);
          if (e.data === 0) return finish();
          if (e.data === 1) ended.hidden = true;
          if (e.data === 1) {
            unlock.hidden = true;
            setTimeout(settle);
          }
          if ([0, 1, 2].includes(e.data)) publish();
        },
        // The player's own ⚙ menu sets the speed for everyone as well.
        onPlaybackRateChange: (e) => {
          if (item === desc && speedy(e.data) && e.data !== paced)
            if (Date.now() - told > 1500) choose(e.data);
        },
        onError: (e) => {
          if (item !== desc) return;
          const why = [101, 150].includes(e.data)
            ? "yt.blocked"
            : e.data === 100
              ? "yt.missing"
              : e.data === 2
                ? "yt.link"
                : desc.kind === "youtube"
                  ? "yt.stopped"
                  : "embed.stopped";
          toast(t(why));
          if (!["yt.blocked", "yt.missing"].includes(why)) return;
          // It will never play here, so the queue moves on.
          if (host) finish(why);
          else label(ended.querySelector("p"), why);
        },
      };
      (item.kind === "youtube"
        ? youtube().then(
            () =>
              new YT.Player(target, {
                videoId: desc.id,
                playerVars: {
                  fs: 0,
                  playsinline: 1,
                  ...(!Number.isFinite(desc.resume) && { start: desc.start }),
                  rel: 0,
                  origin: location.origin,
                },
                events,
              }),
          )
        : embed(item.kind, target, item.id, events)
      )
        .then((player) => {
          if (desc === item) yt = player;
          else player.destroy();
        })
        .catch(() => toast(t("embed.load")));
      return;
    }
    video.hidden = false;
    if (item.kind === "screen") {
      sharing = file;
      video.muted = true;
      video.controls = false;
      video.srcObject = file;
      $("streamBar").hidden = false;
      attach();
      play();
      file.getVideoTracks()[0].onended = stop;
      send({ did: "screen" });
      return;
    }
    if (file) {
      $("streamBar").hidden = false;
      label($("stats"), "stream.file");
    }
    video.onerror = () => {
      toast(t("video.fail"));
      if (file || ready) return;
      // It never opened here: say so where the film would be.
      finish("video.fail");
    };
    video.onloadedmetadata = () => {
      if (desc !== item) return;
      if (file) {
        sharing = video.captureStream();
        sharing.onaddtrack = attach;
        attach();
      }
      loaded();
      // Opening a file means wanting to watch it, unless it returns paused.
      if (advance || (file && !Number.isFinite(item.resume))) play();
      filePaused();
    };
    video.onended = () => {
      if (file && !host) send({ to: "host", fileEnded: item.key });
      else finish();
    };
    video.onplay =
      video.onpause =
      video.onseeked =
        (e) => {
          if (!video.ended) ended.hidden = true;
          // A slow connection finishes a jump long after it was asked for.
          // That is not a new wish, and the others are elsewhere by now.
          const own = aimed !== null && Math.abs(video.currentTime - aimed) < 1;
          if (e.type === "seeked") aimed = null;
          if (e.type !== "seeked" || !own) publish();
          filePaused();
        };
    video.onwaiting = () => loading(true);
    // Paused for somebody else's sake, "playing" would never come.
    video.oncanplay = () => loading(false);
    video.onplaying = () => {
      ended.hidden = true;
      loading(false);
      if (file) {
        publish();
        hearing(desc);
      }
    };
    $("subs").hidden = false;
    video.src = file ? (object = URL.createObjectURL(file)) : item.id;
  }
  // Films often carry sound a browser cannot decode; say so before everyone
  // looks for the fault in their own volume.
  let deaf;
  function hearing(desc) {
    clearTimeout(deaf);
    deaf = setTimeout(() => {
      if (
        item === desc &&
        !video.paused &&
        sharing?.getAudioTracks().length &&
        video.webkitAudioDecodedByteCount === 0
      ) {
        $("stats").title = t("file.deaf");
        toast(t("file.deaf"));
      }
    }, 3000);
  }
  let saved, currentFile, request, deadline;
  const card = $("approval");
  // An open dialog makes the rest of the page inert, so the card joins it.
  const place = () => {
    const dialog = document.querySelector("dialog[open]");
    if (dialog) dialog.prepend(card);
    // First in the room, so the keyboard reaches the question right away.
    else document.querySelector("main").prepend(card);
  };
  place();
  for (const dialog of document.querySelectorAll("dialog"))
    new MutationObserver(place).observe(dialog, { attributeFilter: ["open"] });
  // A guest hears "declined" only when the host pressed Decline.
  function cancel(notify = true, busy = true) {
    clearTimeout(deadline);
    // Someone else's vote stays open for a guest whose own request ends.
    if (host || !poll || poll.from === self()) {
      card.hidden = true;
      if (host && poll)
        send({ pollEnd: poll.key, kept: notify && busy !== true });
      poll = null;
    }
    const old = request;
    request = null;
    if (!old) return;
    old.stream?.getTracks().forEach((track) => track.stop());
    if (host && notify) send({ to: old.from, denied: old.key, busy });
    if (!host && old.kind === "screen") $("broadcast").close();
  }
  // Nobody is left to say how someone else's vote ended.
  function dismiss() {
    poll = null;
    card.hidden = true;
  }
  // The host's page can reload or crash. The film, where it was and the list
  // wait here for a while, so the evening goes on.
  const EVENING = "tsuki-evening";
  let keeping;
  function keep() {
    if (!host || !room) return;
    // Behind a shared screen the film is still the one to come back to.
    const film = saved ? saved.desc : item,
      linked = film?.raw && !["platform", "file"].includes(film.kind);
    if (linked && !saved && !ready) return;
    const time = saved ? saved.time : linked && snapshot().time,
      done = saved ? saved.over : !ended.hidden,
      now = linked && !done && { raw: film.raw, time },
      list = queue.map(({ raw, by }) => [raw, by]);
    try {
      if (now || list.length)
        localStorage.setItem(
          EVENING,
          JSON.stringify({ room, at: Date.now(), now, list }),
        );
      else localStorage.removeItem(EVENING);
    } catch {}
  }
  function resume() {
    if (!host || !room) return;
    try {
      const last = JSON.parse(localStorage.getItem(EVENING));
      if (last?.room === room && Date.now() - last.at < 600000) {
        for (const [raw, by] of last.list)
          queue.push({ ...source(raw), raw, key: token(), by, votes: [] });
        if (last.now) {
          const { raw, time } = last.now;
          start({ ...source(raw), raw, key: token(), resume: time }, true);
          toast(t("did.back"));
        }
        showQueue();
      }
    } catch {}
    keeping = setInterval(keep, 3000);
  }
  function schedule(r) {
    cancel();
    request = r;
    expire(60000);
  }
  // The host answers first, so the guest hears why a request ended.
  function expire(ms) {
    clearTimeout(deadline);
    deadline = setTimeout(() => cancel(true, "late"), host ? ms : ms + 5000);
  }
  function propose(kind, raw, file) {
    // A new choice takes the place of one the host has not answered.
    if (request?.allowed) return toast(t("request.wait"));
    if (request) send({ to: "host", cancel: request.key });
    const proposal = { kind, raw, key: token(), base: item?.key || null };
    schedule({ ...proposal, file });
    if (send({ to: "host", proposal }) === false) {
      cancel(false);
      return toast(t("request.dead"));
    }
    if (kind === "screen" && item && ended.hidden) toast(t("request.wait"));
  }
  function approve() {
    if (!request) return;
    const { desc, from, key } = request;
    card.hidden = true;
    if (desc.kind === "screen") {
      request.allowed = true;
      expire(120000);
      send({ to: from, grant: key });
    } else {
      cancel(false);
      start(desc, desc.kind !== "file");
    }
  }
  // Replacing what plays is the room's choice: more than half must say yes.
  // The person asking counts as a yes, so with two people the host decides.
  let poll;
  function openPoll(from, name, desc) {
    poll = {
      key: desc.key,
      from,
      name,
      kind: desc.kind === "file" ? "file" : "link",
      raw: desc.raw,
      votes: new Map([[from, true]]),
    };
    tally();
  }
  function tally() {
    const people = crowd(),
      need = Math.floor(people.length / 2) + 1,
      said = (yes) => people.filter((id) => poll.votes.get(id) === yes).length,
      [yes, no] = [said(true), said(false)];
    if (yes >= need) return approve();
    if (people.length - no < need) return cancel(true, false);
    const { key, from, name, kind, raw } = poll;
    const news = { key, from, name, kind, raw, yes, no, need };
    send({ poll: news });
    showPoll(news);
  }
  let shown;
  onLang(() => {
    offset(delay);
    drawn = null;
    showQueue();
    if (card.hidden || !poll) return;
    const answers = ["accept", "deny"].map((id) =>
      $(id).getAttribute("aria-pressed"),
    );
    delete card.querySelector("p").dataset.poll;
    showPoll(shown);
    for (const [i, id] of ["accept", "deny"].entries())
      $(id).setAttribute("aria-pressed", answers[i]);
  });
  function showPoll(p) {
    shown = p;
    const ask = card.querySelector("p"),
      own = p.from === self(),
      key = own
        ? p.kind === "file"
          ? "vote.ownFile"
          : "vote.own"
        : "vote." + p.kind;
    // Votes redraw the card; the title looked up earlier stays.
    if (ask.dataset.poll !== p.key) {
      ask.dataset.poll = p.key;
      ask.textContent = t(key, p);
      try {
        const { kind, id } = source(p.raw);
        if (kind === "youtube")
          titleOf(id).then((title) => {
            if (title && ask.dataset.poll === p.key)
              ask.textContent = t(key, { ...p, raw: title });
          });
      } catch {}
      for (const id of ["accept", "deny"])
        $(id).setAttribute("aria-pressed", "false");
    }
    $("tally").textContent = t("vote.tally", p);
    $("accept").hidden = $("deny").hidden = own;
    label($("accept"), "vote.yes");
    label($("deny"), "vote.no");
    card.hidden = false;
  }
  function cast(yes) {
    if (!poll) return yes ? approve() : cancel(true, false);
    $("accept").setAttribute("aria-pressed", String(yes));
    $("deny").setAttribute("aria-pressed", String(!yes));
    if (!host) return send({ to: "host", ballot: poll.key, yes });
    poll.votes.set("host", yes);
    tally();
  }
  $("accept").onclick = () => cast(true);
  $("deny").onclick = () => cast(false);
  function consider({ kind, raw, key, base }, from, name) {
    if (typeof key !== "string" || !valid(key)) return;
    const reject = () =>
      send({ to: from, denied: key, busy: request ? "asked" : true });
    // While people are already choosing, a link joins the list.
    if (kind === "link" && (request || due) && crowd().length > 1)
      try {
        if (enqueue(raw, name, from) !== false || queue.length < 40)
          return send({ to: from, denied: key, queued: true, busy: true });
      } catch {}
    if (request || base !== (item?.key || null)) return reject();
    let desc;
    if (["screen", "file"].includes(kind)) desc = { kind, key, from };
    else {
      if (kind !== "link" || typeof raw !== "string" || raw.length > 4096)
        return reject();
      try {
        desc = { ...source(raw), raw, key };
      } catch {
        const service = elsewhere(raw);
        if (!service) return reject();
        desc = { ...service, key };
      }
    }
    schedule({ desc, key, from });
    // Nothing is on, so there is nothing to replace.
    if ((!item || !ended.hidden) && desc.kind !== "platform") {
      if (kind === "link") did("open", name, from);
      return approve();
    }
    if (kind !== "screen") return openPoll(from, name, desc);
    const ask = card.querySelector("p");
    delete ask.dataset.poll;
    ask.textContent = t("request.screen", { name });
    $("tally").textContent = "";
    for (const [id, text] of [
      ["accept", "request.allow"],
      ["deny", "request.reject"],
    ]) {
      label($(id), text);
      $(id).hidden = false;
      $(id).removeAttribute("aria-pressed");
    }
    card.hidden = false;
  }
  function stop(by, who) {
    if (!item) return;
    leaving = !!sharing;
    if (!host) {
      if (request) {
        send({ to: "host", cancel: request.key });
        cancel(false);
      }
      return send({ to: "host", endShare: item.key });
    }
    if (saved) {
      const { desc, time, subs: text, delay: shift, file } = saved,
        { over: done, rate: before } = saved;
      start({ ...desc, key: token(), resume: time }, !desc.from, file);
      if (text && subtitles(text)) {
        subs = text;
        offset(shift);
        send({ subs, key: item.key });
      }
      if (before !== 1) choose(before);
      if (done) finish();
      else {
        toast(t("did.back"));
        send({ did: "back" });
      }
      return;
    }
    cancel();
    currentFile = null;
    send({ stop: item.key });
    if (by) did("stopped", by, who);
    else send({ did: "stopped" });
    reset();
  }
  $("stop").onclick = () => stop();
  function home() {
    saved = null;
    queue.length = 0;
    broadcastQueue();
    stop();
  }
  $("choose").onclick = $("change").onclick = () => {
    $("warning").textContent = "";
    $("url").value = "";
    $("enqueue").hidden = !item;
    label(
      $("enqueue"),
      item && !ended.hidden && crowd().length > 1
        ? "next.suggest"
        : "queue.add",
    );
    if (find) find.refresh();
    showQueue();
    $("picker").showModal();
  };
  function selectPlatform(desc) {
    if (!host) {
      if (desc.raw) {
        propose("link", desc.raw);
        $("picker").close();
        return;
      }
      $("warning").textContent = t("picker.hostOnly");
      return;
    }
    start({ ...desc, key: token() }, true);
    $("picker").close();
    if (desc.raw) window.open(desc.raw, "_blank", "noopener,noreferrer");
  }
  chooser(host, selectPlatform);
  $("anySite").onclick = () =>
    selectPlatform({
      kind: "platform",
      label: t("platform.other"),
      raw: "",
    });
  $("enqueue").onclick = () => {
    const raw = whole(linkIn($("url").value));
    try {
      $("warning").textContent = "";
      if (enqueue(raw) === false) return;
      $("url").value = "";
      showQueue();
      $("url").focus();
    } catch {
      $("warning").textContent = t("queue.only");
    }
  };
  // Twitch and Vimeo play in the room, so a link that does not is a mistake.
  function elsewhere(raw) {
    const service = platform(raw);
    return ["Twitch", "Vimeo"].includes(service?.label) ? undefined : service;
  }
  let trying;
  async function openLink(raw) {
    let desc;
    // Whatever is chosen last wins, also over a link that is still being tried.
    const attempt = (trying = {});
    // A video page plays here when its site allows embedding.
    try {
      desc = source(raw);
    } catch (err) {
      const service = elsewhere(raw);
      if (service) return selectPlatform(service);
      throw err;
    }
    if (desc.kind === "video") {
      $("warning").textContent = t("picker.trying");
      const ok = await playable(desc.id);
      if (attempt !== trying) return;
      $("warning").textContent = "";
      if (!ok) throw Error(t("video.fail"));
    }
    if (host) send({ did: "open" });
    if (host) start({ ...desc, raw, key: token() }, true);
    else propose("link", raw);
    $("picker").close();
  }
  // The event comes late, and the picker may be open again by then.
  $("picker").addEventListener("close", () => {
    if (!$("picker").open) trying = null;
  });
  async function watchLink(raw) {
    try {
      await openLink(raw);
    } catch (err) {
      $("warning").textContent = err.message;
    }
  }
  const find = searchable && finder(watchLink, enqueue, () => !!item);
  if (find) {
    label($("urlForm").querySelector("label"), "search.label");
    label($("urlForm").querySelector("button"), "search.go");
    $("url").removeAttribute("inputmode");
  }
  const isLink = (raw) =>
    /^\S+:\/\/|^(www\.|m\.)?[\w-]+(\.[\w-]+)+\/\S/i.test(raw);
  const whole = (raw) =>
    /^\S+:\/\//.test(raw) ? raw.replace(/^http:/i, "https:") : "https://" + raw;
  // Shared links often come with words and punctuation around them.
  const linkIn = (text) =>
    text.match(/https?:\/\/[^\s<>"]+/i)?.[0].replace(/[).,;:!?\]]+$/, "") ||
    text.trim();
  $("urlForm").onsubmit = (e) => {
    e.preventDefault();
    const raw = linkIn($("url").value);
    $("warning").textContent = "";
    if (isLink(raw)) watchLink(whole(raw));
    else if (find) find.search(raw);
    else $("warning").textContent = t("picker.badUrl");
  };
  // A link pasted anywhere in the room opens the picker with it filled in.
  document.addEventListener("paste", (e) => {
    if (
      e.target.closest?.("input, textarea") ||
      document.querySelector("dialog[open]")
    )
      return;
    const raw = linkIn(e.clipboardData?.getData("text") || "");
    if (!raw || !isLink(raw)) return;
    $("choose").onclick();
    $("url").value = raw;
    $("urlForm").querySelector("button").focus();
  });
  $("localFile").hidden = !video.captureStream;
  $("fileButton").onclick = () => $("file").click();
  // Tried out first: what cannot play must not take the film away.
  const playable = (from) =>
    new Promise((resolve) => {
      const probe = document.createElement("video"),
        url = typeof from === "string" ? from : URL.createObjectURL(from);
      const done = (ok) => {
        clearTimeout(limit);
        probe.removeAttribute("src");
        probe.load();
        if (url !== from) URL.revokeObjectURL(url);
        resolve(ok);
      };
      const limit = setTimeout(() => done(true), 6000);
      probe.preload = "metadata";
      probe.onloadedmetadata = () => done(probe.videoWidth > 0);
      probe.onerror = () => done(false);
      probe.src = url;
    });
  // A dropped file would otherwise open here and close the room.
  const carries = (e) => e.dataTransfer?.types.includes("Files");
  document.addEventListener(
    "dragover",
    (e) => carries(e) && e.preventDefault(),
  );
  document.addEventListener("drop", (e) => {
    if (!carries(e)) return;
    e.preventDefault();
    const file = [...e.dataTransfer.files].find((f) =>
      /^video\/|\.(mkv|srt|vtt)$/i.test(f.type + " " + f.name),
    );
    if (!file) return;
    if (/\.(srt|vtt)$/i.test(file.name)) {
      if (!$("subs").hidden) addSubs(file);
    } else if (!$("localFile").hidden) share(file);
  });
  $("file").onchange = () => share($("file").files[0]);
  async function share(file) {
    if (file && !(await playable(file))) {
      $("file").value = "";
      $("warning").textContent = t("video.fail");
      if (!$("picker").open) toast(t("video.fail"));
      return;
    }
    if (file) {
      if (host) start({ kind: "file", key: token() }, true, file);
      else propose("file", null, file);
      $("picker").close();
      $("file").value = "";
    }
  }
  return {
    home,
    // For chat commands. They throw what is wrong with the link.
    open: (raw) => openLink(whole(linkIn(raw))),
    enqueue: (raw) => enqueue(whole(linkIn(raw))),
    skip() {
      if (!queue.length) return false;
      next();
      return true;
    },
    stop() {
      if (item) stop();
      return !item;
    },
    get playing() {
      return !!item && ended.hidden;
    },
    requestScreen() {
      if (host) $("broadcast").showModal();
      else propose("screen");
    },
    cancelScreen() {
      if (!host && request?.kind === "screen" && !request.stream) {
        send({ to: "host", cancel: request.key });
        cancel(false);
      }
    },
    screen(stream) {
      if (!host) {
        if (!request?.allowed)
          return stream.getTracks().forEach((track) => track.stop());
        request.stream = stream;
        send({ to: "host", ready: request.key });
        return;
      }
      start({ kind: "screen", key: token() }, true, stream);
    },
    studio() {
      start({ kind: "studio", key: token(), path: studio }, true);
    },
    get stream() {
      return request?.stream || sharing;
    },
    remote: view,
    left(id) {
      tabs.left(id);
      if (host && queue.some((e) => e.votes.includes(id))) {
        for (const e of queue) e.votes = e.votes.filter((v) => v !== id);
        queue.sort((a, b) => b.votes.length - a.votes.length);
        broadcastQueue();
      }
      if (waiting.delete(id)) hold();
      if (request?.from === id) cancel(false);
      else if (host && poll) tally();
      if (saved?.desc.from === id) {
        saved = null;
        toast(t("file.left"));
      }
      if (host && item?.from === id) stop();
    },
    online() {
      if (host) broadcastQueue();
      if (item && (host || owns)) {
        if (host) send({ item });
        if (subs) send({ subs, key: item.key });
        if (host && !ended.hidden) over();
        if (host && poll) tally();
        attach();
        publish();
        filePaused();
      }
    },
    offline() {
      tabs.offline();
      cancel(false);
      dismiss();
      if (!host) {
        saved = null;
        reset();
      }
    },
    // Leaving on purpose ends the evening; a reload only interrupts it.
    close(done) {
      if (!done) keep();
      clearInterval(keeping);
      if (host && room && done) localStorage.removeItem(EVENING);
      cancel(false);
      dismiss();
      reset();
    },
    resume,
    receive(m, from, name) {
      tabs.receive(m, from, name);
      if (host) {
        if (m.enqueue) {
          try {
            enqueue(m.enqueue, name, from);
          } catch {}
        }
        if (typeof m.unqueue === "string") drop(m.unqueue, from);
        if (typeof m.vote === "string") vote(m.vote, from);
        if (
          ["now", "wait", "browse"].includes(m.next) &&
          item &&
          m.key === item.key
        )
          answer(m.next);
        if (poll && m.ballot === poll.key && typeof m.yes === "boolean") {
          poll.votes.set(from, m.yes);
          tally();
        }
        if (m.proposal) consider(m.proposal, from, name);
        if (request?.from === from) {
          if (m.cancel === request.key) cancel(false);
          else if (m.ready === request.key && request.allowed) {
            const { desc } = request;
            cancel(false);
            start(desc, false);
          }
        }
        if (item?.from === from && m.endShare === item.key)
          stop(name || t("peer.someone"), from);
      } else if (from === "host") {
        if (Array.isArray(m.queue)) {
          queue.splice(
            0,
            queue.length,
            ...m.queue.map((e) => ({ ...e, votes: e.votes || [] })),
          );
          showQueue();
        }
        const p = m.poll;
        if (p && ["link", "file"].includes(p.kind) && valid(p.key)) {
          poll = p;
          showPoll(p);
        }
        if (poll && m.pollEnd === poll.key) {
          if (m.kept && poll.from !== self()) toast(t("vote.kept"));
          poll = null;
          card.hidden = true;
        }
        if (request && m.denied === request.key) {
          cancel(false);
          toast(
            t(
              m.queued
                ? "cmd.queued"
                : m.busy === "late"
                  ? "request.late"
                  : m.busy
                    ? m.busy === "asked"
                      ? "request.asked"
                      : "request.busy"
                    : "request.no",
            ),
          );
        }
        if (request && m.grant === request.key) {
          request.allowed = true;
          expire(120000);
          toast("");
          $("broadcast").showModal();
        }
      }
      if (
        [
          "open",
          "now",
          "held",
          "again",
          "back",
          "screen",
          "queued",
          "stopped",
        ].includes(m.did)
      )
        if (m.who !== self())
          toast(
            t("did." + m.did, {
              name:
                (from === "host" && String(m.by || "").slice(0, 40)) ||
                name ||
                t("peer.someone"),
            }),
          );
      if (!host && from === "host" && m.item) {
        const { kind, raw, key } = m.item;
        if (typeof key !== "string" || key === item?.key) return;
        if (kind === "platform") {
          if (host) return;
          const desc =
            raw === ""
              ? { kind, label: t("platform.other"), raw }
              : platform(raw);
          if (desc) start({ ...desc, key, resume: m.item.resume }, false);
        } else if (kind === "studio") {
          // The host's own stream path; only a relay path is ever fetched.
          const { path } = m.item;
          if (studio && /^\/media\/live\/[0-9a-f]{32}$/.test(path))
            start({ kind, key, path }, false);
        } else if (kind === "screen" || kind === "file") {
          const mine = m.item.from === self();
          const file =
            mine && (request?.file || request?.stream || saved?.file);
          if (mine && !file) return;
          if (request && request.key === key) request.stream = null;
          start(
            { kind, key, from: m.item.from || from, resume: m.item.resume },
            mine,
            file,
          );
        } else
          try {
            start({ ...source(raw), raw, key, resume: m.item.resume }, false);
          } catch {}
      }
      if (!item) return;
      if (item.kind === "file") {
        if (
          typeof m.filePaused === "boolean" &&
          m.key === item.key &&
          from === item.from
        ) {
          label($("toggleFile"), m.filePaused ? "file.play" : "file.pause");
          if (!m.filePaused) ended.hidden = true;
        }
        if (host && m.fileEnded === item.key && from === item.from) finish();
        if (owns && ready && m.fileCommand === item.key) {
          if (m.action === "toggle") video.paused ? play() : video.pause();
          else if (m.action === "restart") {
            video.currentTime = 0;
            play();
          } else if (m.action === "seek") {
            if (m.at >= 0) video.currentTime = Math.min(m.at, video.duration);
          } else if ([-10, -5, 5, 10].includes(m.action))
            video.currentTime = Math.max(0, video.currentTime + m.action);
        }
      }
      if (
        owns &&
        m.key === item.key &&
        typeof m.subs === "string" &&
        m.subs.length <= SUBS &&
        subs !== m.subs &&
        subtitles(m.subs)
      ) {
        subs = m.subs;
        send({ subs, key: item.key });
        toast(t("subs.added"));
      } else if (
        m.key === item.key &&
        (from === "host" || from === item.from) &&
        typeof m.subs === "string" &&
        m.subs.length <= SUBS &&
        subs !== m.subs &&
        subtitles(m.subs)
      )
        subs = m.subs;
      if (!host && from === "host" && m.over === item.key) {
        ended.hidden = false;
        if (["video.fail", "yt.blocked", "yt.missing"].includes(m.why))
          label(ended.querySelector("p"), m.why);
        want = false;
        count(m.due > 0 ? Math.min(m.due, BROWSE) : 0);
      }
      if (m.key === item.key && speedy(m.rate) && m.rate !== rate) {
        chose = Date.now();
        speed(m.rate);
        toast(t("speed.changed", { name, rate: m.rate }));
      }
      if (m.stop === item.key) {
        cancel(false);
        currentFile = saved = null;
        reset();
      } else if (m.stall === item.key && !shared()) {
        if (m.on) waiting.set(from, name || t("peer.someone"));
        else waiting.delete(from);
        hold();
      } else if (
        m.sync === item.key &&
        (!shared() || from === item.from) &&
        Number.isFinite(m.time) &&
        m.time >= 0 &&
        typeof m.playing === "boolean"
      ) {
        if (!host && from === "host" && item?.kind === "youtube")
          listen(m.quality);
        // The host's regular report must not undo what was just done here.
        if (m.pulse && Date.now() - acted < 1000) return;
        if (!m.pulse && !m.playing && want && ended.hidden)
          toast(t("did.paused", { name: name || t("peer.someone") }));
        said = m;
        apply(m);
      }
    },
  };
}
