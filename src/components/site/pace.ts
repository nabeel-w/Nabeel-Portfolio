/** From best to lightest: how sharp the scene is drawn, and how much rain falls. */
export const QUALITY = [
  { ratio: 2, density: 1 },
  { ratio: 1.5, density: 0.7 },
  { ratio: 1, density: 0.5 },
] as const;

const FRAMES = 45;
/** Slower than about 40 pictures a second is visible in the rain. */
const SLOW = 25;

/** Watches how long frames take and calls `onSlow` each time a whole stretch was too slow, while there is a lighter step left. */
export function watchPace(onSlow: (step: (typeof QUALITY)[number]) => void) {
  let [step, last, sum, count] = [0, 0, 0, -FRAMES]; // The first stretch is skipped: starting up is always slow
  return (now: number) => {
    const took = now - last;
    last = now;
    // A long gap means the scene was off-screen, not slow
    if (step === QUALITY.length - 1 || took > 250) return;
    count += 1;
    if (count <= 0) return;
    sum += took;
    if (count < FRAMES) return;
    if (sum / count > SLOW) {
      step += 1;
      onSlow(QUALITY[step]);
      count = -FRAMES;
    } else count = 0;
    sum = 0;
  };
}
