// Checked by src/client.ts before any 3D code downloads. Kept free of
// imports so it costs the page a few hundred bytes.

export type DeskEnv = { webgl2: boolean; reducedMotion: boolean; saveData: boolean };

/** The desk runs only when all three gates pass; otherwise the still stays. */
export const canRun3D = (env: DeskEnv) => env.webgl2 && !env.reducedMotion && !env.saveData;

export function readDeskEnv(): DeskEnv {
  let webgl2 = false;
  try {
    webgl2 = !!document.createElement('canvas').getContext('webgl2');
  } catch {
    // no WebGL2
  }
  return {
    webgl2,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true,
  };
}
