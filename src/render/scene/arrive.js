/**
 * @file The toys of a new level pop onto the mat in a quick wave, from the far
 * left corner to the near right. Each is already in its place, so it can be
 * tapped all the while; a tap, like anything else that cannot wait, ends the wave.
 */

/** All toys stand on the mat within this many seconds, */
const ARRIVAL = 0.45;
/** each popping up in this long, */
const POP = 0.2;
/** this long after the one before it, or closer when there are many. */
const APART = 0.03;

/** From nothing to full size, a tenth past it, and back. */
const overshoot = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

/**
 * @param {ReturnType<typeof import('./timeline.js').createTimeline>} timeline
 * @param {() => void} stood called when the toys of a wave all stand, however it ended
 */
export function createArrivals(timeline, stood) {
  let wave = [];
  let over = null; // resolves the promise of the wave that is running

  /** Every toy of the wave at full size, at once. */
  function finish() {
    if (!over) return;
    const done = over;
    over = null;
    for (const toy of wave) Object.assign(toy, { visible: true, scale: 1 });
    wave = [];
    stood();
    done();
  }

  /**
   * Take `toys` off the mat and bring them back one after another.
   * @param {{ x: number, z: number, scale: number, visible: boolean }[]} toys those that stand on the mat
   * @returns {Promise<void>} when they all stand
   */
  function start(toys) {
    finish();
    const coming = [...toys].sort((a, b) => a.x + a.z - b.x - b.z);
    wave = coming;
    const apart = Math.min(APART, (ARRIVAL - POP) / Math.max(1, coming.length - 1));
    const seconds = POP + apart * Math.max(0, coming.length - 1);
    const step = (k) => coming.forEach((toy, n) => {
      const up = Math.min(1, Math.max(0, (k * seconds - n * apart) / POP));
      // Hidden before its turn: at no size its cushion and letters z would still show.
      Object.assign(toy, { visible: up > 0, scale: up > 0 ? overshoot(up) : 0 });
    });
    step(0);
    return new Promise((resolve, reject) => {
      over = resolve;
      timeline.tween(seconds, step).then((whole) => {
        if (whole && over === resolve) finish();
      }, reject);
    });
  }

  return { start, finish };
}
