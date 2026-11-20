// Frame-rate probe. The scene draws continuously while it fades in; the frame
// timestamps collected then decide whether it stays.

export const MIN_FPS = 30;
export const PROBE_MS = 1500;

/** `frameTimes` are timestamps in milliseconds, one per drawn frame. */
export function decide(frameTimes: number[]): 'keep' | 'still' {
  if (frameTimes.length < 2) return 'still'; // nothing drew: do not keep a blank canvas
  const seconds = (frameTimes[frameTimes.length - 1] - frameTimes[0]) / 1000;
  const fps = (frameTimes.length - 1) / seconds;
  return fps >= MIN_FPS ? 'keep' : 'still';
}
