/**
 * @file The one link between read-aloud and the game's sound, inside `audio/`:
 * the music steps back while a line is read, and hiding the game stops the line.
 */

const talking = new Set();
const stoppers = new Set();
let speaking = false;

export const speechBus = {
  /** @param {boolean} next true while the device voice reads a line */
  set(next) {
    if (next === speaking) return;
    speaking = next;
    for (const listener of talking) listener(speaking);
  },
  /** @param {(speaking: boolean) => void} listener @returns {() => void} unsubscribe */
  onChange(listener) {
    talking.add(listener);
    return () => talking.delete(listener);
  },
  /** @param {() => void} stop how to end the line that is being read */
  onStop(stop) {
    stoppers.add(stop);
  },
  stop() {
    for (const stop of stoppers) stop();
  },
};
