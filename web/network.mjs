// Put a ceiling on video while WebRTC estimates a new path. The browser can
// still send less. Only raise the ceiling after several healthy samples.
export function videoBudget(initial = 900000) {
  let ceiling = initial,
    best = Infinity,
    stable = 0;
  return (max, rtt, available) => {
    if (initial === 900000 && best === Infinity && rtt < 10) ceiling = max;
    if (Number.isFinite(rtt)) best = Math.min(best, rtt);
    const queued = rtt - best;
    if (queued > 90 || rtt > 350) {
      const estimate = available > 0 ? available : ceiling;
      ceiling = Math.max(
        160000,
        Math.round(Math.min(ceiling, estimate) * (queued > 220 ? 0.4 : 0.7)),
      );
      stable = 0;
    } else if (queued > 45) stable = 0;
    else if (++stable >= 3) {
      ceiling = Math.ceil(ceiling * 1.4);
      stable = 0;
    }
    ceiling = Math.min(max, ceiling);
    return ceiling;
  };
}

export function connectionStats(report, previous) {
  let pair,
    delay = 0,
    count = 0,
    audio;
  for (const s of report.values()) {
    if (s.type === "transport" && s.selectedCandidatePairId)
      pair = report.get(s.selectedCandidatePairId);
    if (
      !pair &&
      s.type === "candidate-pair" &&
      s.nominated &&
      s.state === "succeeded"
    )
      pair = s;
    if (s.type !== "inbound-rtp" || s.kind !== "audio") continue;
    const prior = previous?.get(s.id);
    const samples =
      s.jitterBufferEmittedCount - prior?.jitterBufferEmittedCount;
    if (samples > 0) {
      delay += s.jitterBufferDelay - prior.jitterBufferDelay;
      count += samples;
    }
  }
  if (count) audio = Math.round((1000 * delay) / count);
  const local = report.get(pair?.localCandidateId),
    remote = report.get(pair?.remoteCandidateId);
  return {
    relay:
      local?.candidateType === "relay" || remote?.candidateType === "relay",
    rtt: Math.round(pair?.currentRoundTripTime * 1000),
    available: pair?.availableOutgoingBitrate,
    audio,
  };
}
