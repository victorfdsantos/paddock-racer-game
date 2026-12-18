export function initialLapState() {
  return { lap: 0, checkpoint: -1, progress: 0, finished: false, totalMs: null, bestLapMs: null, lastLapMs: null, sectors: [null, null, null] };
}
