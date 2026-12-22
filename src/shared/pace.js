/**
 * @file How often a picture is drawn: every frame of the screen while something
 * moves, 30 times a second while only keys turn and sleepers breathe, and not at
 * all when calm motion leaves nothing that moves. No DOM: a frame loop feeds it
 * the time.
 */

/** Pictures a second while nothing happens. */
export const REST_FPS = 30;
/** A screen's frames arrive a few ms early or late. */
const SLACK_MS = 5;

/**
 * `due(now)` says yes `fps` times a second, however fast the screen is, or every
 * time when the screen is slower than that.
 * @param {number} fps
 */
export function createTicker(fps) {
  const interval = 1000 / fps;
  let next = 0;
  return {
    /** @param {number} now ms */
    due(now) {
      if (now < next - SLACK_MS) return false;
      // Counted on from when it was due, not from now: a 50 Hz screen then gets 30, not 25.
      next = Math.max(next + interval, now + interval / 2);
      return true;
    },
    reset() {
      next = 0;
    },
  };
}

export function createPace() {
  const rest = createTicker(REST_FPS);
  let drawn = 0;
  let owed = true;
  return {
    /**
     * The next frame is drawn whatever moves: the canvas is new, or was hidden or
     * covered. The time until now is not part of its `dt`.
     * @param {number} now ms
     */
    reset(now) {
      drawn = now;
      owed = true;
      rest.reset();
    },
    /**
     * Asked on every frame of the screen.
     * @param {number} now ms
     * @param {{ lively?: boolean, calm?: boolean }} [motion]
     * @returns {number | null} seconds since the last picture, at most 0.1, or
     *   null: draw nothing now
     */
    frame(now, { lively = false, calm = false } = {}) {
      if (!lively && !owed) {
        if (calm) {
          // Nothing happens in this time, so no movement may catch up on it later.
          drawn = now;
          return null;
        }
        if (!rest.due(now)) return null;
      }
      const dt = Math.min(0.1, Math.max(0, (now - drawn) / 1000));
      drawn = now;
      owed = false;
      return dt;
    },
  };
}
