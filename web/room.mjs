import { local } from "./mode.mjs";
import { sign, token, valid } from "./core.mjs";
export async function connect(secret, host, events, options = {}) {
  const id = "tsuki-" + (await sign(secret, "room")).slice(0, 40);
  const config=local?{host:location.hostname,port:Number(location.port)||(location.protocol==="https:"?443:80),secure:location.protocol==="https:",path:"/signal"}:{};
  const peer = new Peer(host ? id : undefined, {...config,...options});
  let active,
    pending,
    timer,
    closed = false,
    retry = 0;
  const send = (data) => {
    if (active?.open) active.send(data);
  };
  const again = () => {
    if (host || closed || active) return;
    clearTimeout(timer);
    timer = setTimeout(dial, Math.min(12000, 1500 * ++retry));
  };
  function setup(c) {
    if (active || pending) {
      c.on("open", () => {
        c.send({ busy: true });
        setTimeout(() => c.close(), 300);
      });
      return;
    }
    pending = c;
    const nonce = token();
    const limit = setTimeout(() => {
      c.close();
      lost();
    }, 18000);
    function lost() {
      clearTimeout(limit);
      if (active !== c && pending !== c) return;
      active = pending = null;
      events.offline();
      again();
    }
    c.on("close", lost);
    c.on("error", lost);
    c.on("open", () => {
      if (host) c.send({ challenge: nonce });
    });
    c.on("data", async (m) => {
      if (!m || typeof m !== "object") return;
      if (c === active) {
        events.message(m);
        return;
      }
      if (c !== pending) return;
      if (!host && m.busy) {
        events.busy();
        return;
      }
      if (!host && !m.proof && valid(m.challenge)) {
        c.send({
          challenge: nonce,
          proof: await sign(secret, "guest:" + m.challenge + ":" + nonce),
        });
        return;
      }
      if (!valid(m.challenge)) return;
      const check = await sign(
        secret,
        (host ? "guest:" : "host:") + nonce + ":" + m.challenge,
      );
      if (m.proof !== check || pending !== c) {
        c.close();
        return;
      }
      if (host)
        c.send({
          challenge: nonce,
          proof: await sign(secret, "host:" + m.challenge + ":" + nonce),
        });
      clearTimeout(limit);
      pending = null;
      active = c;
      retry = 0;
      events.online();
    });
  }
  function dial() {
    if (!closed && !host && !pending && !active)
      setup(peer.connect(id, { reliable: true, serialization: "json" }));
  }
  peer.on("open", () => {
    events.ready();
    dial();
  });
  peer.on("connection", (c) => (host ? setup(c) : c.close()));
  peer.on("error", (e) => {
    if (e.type === "peer-unavailable") {
      pending?.close();
      pending = null;
      events.offline();
      again();
    } else events.error(e.type);
  });
  peer.on("disconnected", () => {
    if (!closed)
      setTimeout(() => {
        if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect();
      }, 3500);
  });
  return {
    send,
    close() {
      closed = true;
      clearTimeout(timer);
      peer.destroy();
    },
  };
}

// Fixed transceivers allow camera, mic and a shared movie to be toggled independently.
export function media(host, send, remote, fail) {
  const pc = new RTCPeerConnection({
    iceServers: [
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
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "failed") fail();
  };
  pc.ontrack = (e) => {
    const index = pc.getTransceivers().indexOf(e.transceiver) >> 1;
    streams[index].addTrack(e.track);
    remote(index, streams[index]);
  };
  function sync() {
    pc.getTransceivers().forEach((t, i) =>
      t.sender.replaceTrack(tracks[i]).catch(fail),
    );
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
    update(i, track) {
      tracks[i] = track || null;
      if (ready) sync();
    },
    async handle(m) {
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
      pc.close();
    },
  };
}
