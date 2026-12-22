/** @file Small tweens that the frame loop advances, and that can all be called off. */

/**
 * `tween` resolves true when it has run its time, false when `cancel` came first.
 * A caller that gets false must leave the toys alone. A `step` that throws is
 * dropped and its promise rejects, so that it does not throw on every frame.
 */
export function createTimeline() {
  const running = new Set();
  return {
    /** Something is still moving. */
    get busy() { return running.size > 0; },
    /** @param {number} seconds @param {(k: number) => void} [step] gets 0..1 */
    tween(seconds, step) {
      return new Promise((resolve, reject) => running.add({ time: 0, seconds, step, resolve, reject }));
    },
    update(dt) {
      for (const item of [...running]) {
        if (!running.has(item)) continue;
        item.time += dt;
        const k = item.seconds > 0 ? Math.min(1, item.time / item.seconds) : 1;
        try {
          item.step?.(k);
        } catch (error) {
          running.delete(item);
          item.reject(error);
          continue;
        }
        if (k >= 1 && running.delete(item)) item.resolve(true);
      }
    },
    cancel() {
      const list = [...running];
      running.clear();
      for (const item of list) item.resolve(false);
    },
  };
}

/** Slow start and slow end. */
export const ease = (k) => k * k * (3 - 2 * k);
/** Up and down again: 0 at both ends, 1 half way. */
export const arc = (k) => Math.sin(k * Math.PI);
