import { videoBudget, connectionStats } from "./network.mjs";
import { local, relay } from "./mode.mjs";
import { sign, token, valid } from "./core.mjs";
// Guests prove the invitation to the host, which relays room messages and
// stamps the sender so a guest cannot speak for someone else.
export const seats = 4;
// PeerJS closes a JSON channel over 16 KB, so long messages (subtitles, a
// full queue) travel in parts and are joined before anyone looks at them.
const PART = 5000,
  PARTS = 400;
function post(c, data) {
  const text = JSON.stringify(data),
    of = Math.ceil(text.length / PART);
  if (of < 2) return c.send(data);
  if (of > PARTS) return;
  for (let part = 0; part < of; part++)
    c.send({ part, of, text: text.slice(part * PART, (part + 1) * PART) });
}
export function joiner() {
  let parts = [];
  return (m) => {
    if (!Number.isInteger(m.part)) return m;
    if (
      m.part !== parts.length ||
      typeof m.text !== "string" ||
      !(m.of <= PARTS)
    )
      return void (parts = []);
    parts.push(m.text.slice(0, PART));
    if (parts.length < m.of) return;
    const text = parts.join("");
    parts = [];
    try {
      const whole = JSON.parse(text);
      // A part inside a part would be relayed and joined again by the next
      // person, losing the sender's stamp on the way.
      return whole && typeof whole === "object" && !("part" in whole)
        ? whole
        : undefined;
    } catch {}
  };
}
const ident = (v) => typeof v === "string" && v.length > 0 && v.length <= 64;
export async function connect(secret, host, events, options = {}) {
  const id = "tsuki-" + (await sign(secret, "room")).slice(0, 40);
  const config = local
    ? {
        host: location.hostname,
        port:
          Number(location.port) || (location.protocol === "https:" ? 443 : 80),
        secure: location.protocol === "https:",
        path: "/signal",
        ...(relay ? { config: relay } : {}),
      }
    : {};
  let peer;
  const guests = new Map(),
    pending = new Set(),
    removed = new Set();
  let link,
    ice,
    timer,
    closed = false,
    locked = false,
    knocking = false,
    misses = [],
    retry = 0;
  const others = (skip) => [...guests].filter(([k]) => k !== skip);
  function send(data) {
    // Tells the caller whether anybody was there to hear it.
    if (!host) {
      if (!link?.open) return false;
      post(link, data);
      return true;
    }
    const targets = data.to ? [[data.to, guests.get(data.to)]] : others();
    const open = targets.filter(([, c]) => c?.open);
    for (const [, c] of open) post(c, data);
    return open.length > 0;
  }
  const again = () => {
    if (host || closed || (locked && !knocking) || link || pending.size) return;
    clearTimeout(timer);
    timer = setTimeout(dial, Math.min(12000, 1500 * ++retry));
  };
  function relayed(c, m) {
    const from = c.peer;
    if (
      guests.get(from) !== c ||
      m.item ||
      m.stop ||
      m.queue ||
      m.grant ||
      m.denied
    )
      return;
    if (m.to && m.to !== "host") {
      const target = guests.get(m.to);
      if (target?.open) post(target, { ...m, from });
      return;
    }
    events.message(m, from);
    if (!m.to)
      for (const [, o] of others(from)) if (o.open) post(o, { ...m, from });
  }
  function hostMessage(m) {
    if (!m.from && m.removed) {
      closed = true;
      events.removed();
      return;
    }
    if (!m.from && m.closed) {
      closed = true;
      events.closed(m.renewed === true);
      return;
    }
    if (!m.from) {
      if (Array.isArray(m.peers))
        m.peers.filter(ident).forEach((p) => events.join(p, false, ice));
      if (ident(m.joined) && m.joined !== peer.id)
        events.join(m.joined, true, ice);
      if (ident(m.left)) events.leave(m.left, m.bye !== false);
      if (m.peers || m.joined || m.left) return;
    } else if (!ident(m.from) || m.from === peer.id) return;
    events.message(m, m.from || "host");
  }
  function refuse(c, reply) {
    const bye = () => {
      c.send(reply);
      setTimeout(() => c.close(), 300);
    };
    if (c.open) bye();
    else c.on("open", bye);
  }
  function setup(c) {
    // Guests know the host by this name, so nobody else may carry it.
    if (host && c.peer === "host") return c.close();
    // A removed visitor keeps this session id until the page is reloaded.
    if (host && removed.has(c.peer)) return refuse(c, { removed: true });
    // A returning guest may arrive before the old connection times out.
    const full = () =>
      host && guests.size - Number(guests.has(c.peer)) >= seats;
    if (full()) return refuse(c, { busy: true });
    // Visitors who have not proved anything yet take no seat.
    if (pending.size >= 12) return c.close();
    pending.add(c);
    let verified = false,
      disconnected,
      finished = false;
    const nonce = token(),
      whole = joiner();
    const limit = setTimeout(() => {
      c.close();
      lost();
    }, 18000);
    let bye = false;
    function lost() {
      if (finished) return;
      finished = true;
      clearTimeout(disconnected);
      clearTimeout(limit);
      pending.delete(c);
      if (host) {
        if (guests.get(c.peer) !== c) return;
        guests.delete(c.peer);
        events.leave(c.peer, bye);
        send({ left: c.peer, bye });
        return;
      }
      if (link === c) {
        link = null;
        events.offline();
      }
      again();
    }
    c.on("close", lost);
    c.on("error", lost);
    function retire() {
      lost();
      c.close();
    }
    c.on("open", () => {
      // Closing a browser can leave the data channel open until ICE times out.
      const pc = c.peerConnection;
      pc.addEventListener("connectionstatechange", () => {
        clearTimeout(disconnected);
        if (finished) return;
        if (pc.connectionState === "disconnected")
          disconnected = setTimeout(retire, 6500);
        else if (pc.connectionState === "failed") retire();
      });
      if (host) c.send({ challenge: nonce });
    });
    c.on("data", async (m) => {
      if (finished || !m || typeof m !== "object") return;
      if (verified) {
        m = whole(m);
        if (!m) return;
        if (host && m.goodbye === true) {
          bye = true;
          return retire();
        }
        if (host) relayed(c, m);
        else hostMessage(m);
        return;
      }
      if (!host && m.busy) {
        events.busy();
        return;
      }
      if (!host && m.removed) {
        closed = true;
        clearTimeout(timer);
        events.removed();
        return;
      }
      // The room has a password: ask for it before trying again.
      if (!host && m.locked) {
        if (!knocking) events.locked(m);
        locked = knocking = true;
        // The host may take the password off, so ask without one now and then.
        clearTimeout(timer);
        timer = setTimeout(dial, 10000);
        return;
      }
      if (!host && !m.proof && valid(m.challenge)) {
        const pass = !knocking && events.pass?.();
        c.send({
          challenge: nonce,
          proof: await sign(secret, "guest:" + m.challenge + ":" + nonce),
          ...(pass && {
            pass: await sign(pass, "pass:" + m.challenge + ":" + nonce),
          }),
        });
        return;
      }
      if (!valid(m.challenge)) return;
      const check = await sign(
        secret,
        (host ? "guest:" : "host:") + nonce + ":" + m.challenge,
      );
      if (m.proof !== check || !pending.has(c)) {
        c.close();
        return;
      }
      const pass = host && events.pass?.();
      if (pass) {
        const now = Date.now();
        misses = misses.filter((at) => now - at < 60000);
        const right =
          m.pass === (await sign(pass, "pass:" + nonce + ":" + m.challenge));
        // After ten wrong tries nobody gets in for up to a minute.
        const wait = misses.length >= 10;
        if (!right || wait) {
          if (m.pass && !wait) misses.push(now);
          return refuse(c, { locked: true, wrong: !!m.pass, wait });
        }
        if (!pending.has(c)) return;
      }
      const proof =
        host && (await sign(secret, "host:" + m.challenge + ":" + nonce));
      // Nothing may wait between counting the seats and taking one.
      if (!pending.has(c)) return;
      if (full()) return refuse(c, { busy: true });
      if (host) c.send({ challenge: nonce, proof });
      clearTimeout(limit);
      pending.delete(c);
      verified = true;
      ice = c.peerConnection.getConfiguration().iceServers;
      if (host) {
        // Newcomers learn the room first; existing members then call them.
        c.send({ peers: [...guests.keys()].filter((k) => k !== c.peer) });
        send({ joined: c.peer });
        guests.set(c.peer, c);
        events.join(c.peer, true, ice);
      } else {
        link = c;
        retry = 0;
        locked = knocking = false;
        events.join("host", false, ice);
      }
    });
  }
  function dial() {
    // connect() returns nothing while signaling is down; "open" dials again.
    if (
      !closed &&
      !host &&
      (!locked || knocking) &&
      !pending.size &&
      !link &&
      !peer.disconnected
    )
      setup(peer.connect(id, { reliable: true, serialization: "json" }));
  }
  function register(tries = 0) {
    if (closed) return;
    const mine = (peer = new Peer(host ? id : undefined, {
      ...config,
      ...(host && { token: options.owner + "." + token() }),
      ...options.peer,
    }));
    mine.on("open", () => {
      events.ready();
      dial();
    });
    mine.on("connection", (c) => (host ? setup(c) : c.close()));
    mine.on("error", (e) => {
      if (e.type === "peer-unavailable") {
        for (const c of pending) c.close();
        pending.clear();
        events.offline();
        again();
      } else if (e.type === "unavailable-id") {
        // The room keeps its address, and after a reload the server may still
        // hold it for the page that just closed.
        mine.destroy();
        if (tries > 3) events.error(e.type);
        setTimeout(register, tries > 3 ? 4000 : 700, tries + 1);
      } else events.error(e.type);
    });
    mine.on("disconnected", () => {
      if (!closed)
        setTimeout(() => {
          if (!closed && !mine.destroyed && mine.disconnected) mine.reconnect();
        }, 3500);
    });
  }
  register();
  return {
    send,
    get self() {
      return peer.id;
    },
    // A guest has a password to try.
    unlock() {
      locked = knocking = false;
      clearTimeout(timer);
      retry = 0;
      for (const c of pending) c.close();
      dial();
      again();
    },
    remove(guest) {
      const c = guests.get(guest);
      if (!host || !c) return;
      removed.add(guest);
      refuse(c, { removed: true });
    },
    // Without a last word the guests keep trying, as after a reload.
    close(last) {
      closed = true;
      clearTimeout(timer);
      if (host) last && send(last);
      else if (link?.open) link.send({ to: "host", goodbye: true });
      peer.destroy();
    },
  };
}

// Fixed transceivers allow camera, mic and a shared movie to be toggled independently.
export function media(host, send, remote, fail, iceServers) {
  const pc = new RTCPeerConnection({
    iceTransportPolicy: relay?.iceTransportPolicy || "all",
    iceServers: iceServers || [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun.cloudflare.com:3478" },
    ],
  });
  const streams = [new MediaStream(), new MediaStream()];
  const tracks = [null, null, null, null];
  const candidates = [];
  let ready = false;
  pc.onicecandidate = (e) => {
    if (e.candidate) send({ ice: e.candidate.toJSON() });
  };
  // Only the original offerer renegotiates. A brief route change can
  // recover by itself, so let disconnected settle before gathering ICE again.
  let recovery,
    attempts = 0,
    lastRestart = 0;
  function restart() {
    if (pc.signalingState === "closed" || Date.now() - lastRestart < 1500)
      return;
    if (attempts >= 3) return fail();
    clearTimeout(recovery);
    lastRestart = Date.now();
    attempts++;
    if (!host) send({ restart: true });
    else if (pc.signalingState === "stable") {
      pc.restartIce();
      describe().catch(fail);
    }
    recovery = setTimeout(checkRoute, 6000);
  }
  function checkRoute() {
    clearTimeout(recovery);
    if (pc.connectionState === "closed") return;
    if (pc.connectionState === "connected") {
      attempts = 0;
      return;
    }
    if (
      pc.connectionState === "failed" ||
      pc.connectionState === "disconnected" ||
      attempts
    )
      recovery = setTimeout(
        restart,
        pc.connectionState === "failed" ? 1600 : 3000,
      );
  }
  pc.onconnectionstatechange = checkRoute;
  pc.ontrack = (e) => {
    const index = pc.getTransceivers().indexOf(e.transceiver) >> 1;
    if (index === 0 && "jitterBufferTarget" in e.receiver) {
      try {
        e.receiver.jitterBufferTarget = 30;
      } catch {}
    }
    streams[index].addTrack(e.track);
    remote(index, streams[index]);
  };
  let heardAt;
  let limits = { maxBitrate: 16000000, maxFramerate: 60 };
  let budget = videoBudget(),
    cap = 900000,
    previous,
    stats,
    sampling = false;
  // A saturated uplink can delay getStats RTT updates for seconds.
  // Measure the age of the oldest unanswered control message as well.
  let bestProbe = Infinity,
    late = 0,
    congestedUntil = 0;
  const pendingProbes = new Set();
  const probeTimer = setInterval(() => {
    if (!tracks[2] || pc.connectionState !== "connected") return;
    const now = performance.now();
    const oldest = pendingProbes.values().next().value;
    // One late answer is often just a busy tab, not a full uplink.
    late = now - oldest > Math.min(bestProbe, 300) + 60 ? late + 1 : 0;
    if (late >= 3) {
      congestedUntil = now + 5000;
      if (cap > 210000) {
        budget = videoBudget(210000);
        cap = 210000;
        tune().catch(() => {});
      }
    }
    if (pendingProbes.size < 8) {
      pendingProbes.add(now);
      send({ probe: now });
    } else if (now - oldest > 5000) pendingProbes.clear();
  }, 50);
  async function sample() {
    if (sampling || pc.connectionState !== "connected") return;
    sampling = true;
    try {
      const report = await pc.getStats();
      stats = connectionStats(report, previous);
      previous = report;
      if (!tracks[2]) return;
      if (performance.now() < congestedUntil) return;
      const next = budget(limits.maxBitrate, stats.rtt, stats.available);
      if (cap !== next) {
        cap = next;
        await tune();
      }
    } catch {
      // Some browsers do not expose a selected candidate pair.
    } finally {
      sampling = false;
    }
  }
  const monitor = setInterval(sample, 1000);
  async function tune() {
    const sender = pc.getTransceivers()[2]?.sender;
    if (!sender?.track) return;
    const config = sender.getParameters();
    if (!config.encodings?.length) return;
    const { codecs = [], smooth, ...rest } = limits;
    Object.assign(config.encodings[0], rest, {
      maxBitrate: Math.min(rest.maxBitrate, cap),
    });
    if (cap <= 320000) {
      config.encodings[0].maxFramerate = Math.min(rest.maxFramerate, 15);
    }
    // Pick among the codecs both sides agreed on, without renegotiating.
    // A guest without the first choice gets the next one the sender likes.
    let match;
    for (const codec of codecs)
      match ||= config.codecs?.find(
        (c) =>
          c.mimeType.toLowerCase() === "video/" + codec.toLowerCase() &&
          !/profile-id=[12]|packetization-mode=0/.test(c.sdpFmtpLine || ""),
      );
    if (match) config.encodings[0].codec = match;
    else delete config.encodings[0].codec;
    config.degradationPreference = smooth
      ? "maintain-framerate"
      : config.encodings[0].maxBitrate < 1800000
        ? "balanced"
        : "maintain-resolution";
    await sender.setParameters(config).catch(() => {});
  }
  async function replace(i) {
    const sender = pc.getTransceivers()[i]?.sender;
    if (!sender) return;
    try {
      await sender.replaceTrack(tracks[i]);
      if (i === 2) await tune();
      if (i !== 2 && sender.track) {
        const params = sender.getParameters(),
          encoding = params.encodings?.[0];
        if (!encoding) return;
        if (i === 0) encoding.maxBitrate = 320000;
        else encoding.priority = "high";
        await sender.setParameters(params).catch(() => {});
      }
    } catch {
      if (pc.connectionState !== "closed") fail();
    }
  }
  function sync() {
    tracks.forEach((t, i) => {
      if (t) replace(i);
    });
  }
  async function describe() {
    await pc.setLocalDescription();
    send({ sdp: pc.localDescription.toJSON() });
  }
  if (host) {
    for (const kind of ["video", "audio", "video", "audio"])
      pc.addTransceiver(kind, { direction: "sendrecv" });
    describe().catch(fail);
  }
  return {
    network() {
      return stats;
    },
    // How loud this person is, read from the packets that carry their voice.
    // The last value stays behind when their microphone goes off.
    level() {
      const packet = pc
        .getTransceivers()[1]
        ?.receiver.getSynchronizationSources?.()[0];
      if (!packet || packet.timestamp === heardAt) return 0;
      heardAt = packet.timestamp;
      return packet.audioLevel || 0;
    },
    update(i, track) {
      if (i === 2 && !track) {
        cap = 900000;
        budget = videoBudget();
        pendingProbes.clear();
        congestedUntil = 0;
        bestProbe = Infinity;
      }
      tracks[i] = track || null;
      if (ready) replace(i);
    },
    setLimits(next) {
      limits = next;
      if (ready) tune();
    },
    async metrics() {
      const sender = pc.getTransceivers()[2]?.sender;
      if (!sender?.track) return;
      const report = await sender.getStats();
      for (const entry of report.values())
        if (entry.type === "outbound-rtp" && entry.kind === "video")
          return {
            ...entry,
            codec: report.get(entry.codecId)?.mimeType.split("/")[1],
          };
    },
    async handle(m) {
      if (Number.isFinite(m.probe)) return send({ response: m.probe });
      if (pendingProbes.delete(m.response)) {
        bestProbe = Math.min(bestProbe, performance.now() - m.response);
        return;
      }
      if (m.restart === true && host) return restart();
      if (m.ice) {
        if (pc.remoteDescription) await pc.addIceCandidate(m.ice);
        else candidates.push(m.ice);
      }
      if (!m.sdp || m.sdp.type !== (host ? "answer" : "offer")) return;
      await pc.setRemoteDescription(m.sdp);
      for (const c of candidates.splice(0)) await pc.addIceCandidate(c);
      if (!host) {
        pc.getTransceivers().forEach((t) => (t.direction = "sendrecv"));
        await describe();
      }
      ready = true;
      sync();
    },
    close() {
      clearTimeout(recovery);
      clearInterval(monitor);
      clearInterval(probeTimer);
      pc.close();
    },
  };
}
