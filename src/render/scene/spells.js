/**
 * @file What the alarm clock and the music box do to other toys. The clock rings
 * as it leaves and every sleeper wakes, in a quick wave from the clock outwards.
 * The music box sends a note to each toy it passes, and a nightcap drops onto it.
 */

import { wakesAll } from '../../core/toys.js';
import { GOLD } from '../toys/palette.js';

/** A sleeper wakes this long after the clock for each tile between them, and at most this long after. */
const PER_TILE = 0.06;
const LATEST = 0.3;
/** The clock shakes this long: less than its shortest drive. */
const RING = 0.42;
/** A note is this long on its way, and the nightcap then drops in this. */
const NOTE = 0.18;
const DROP = 0.25;

/**
 * @param {Object} stage as `createActs` takes it, with what it shares
 * @param {any[]} stage.toys the toys of the batch
 * @param {import('../../contracts.js').Level} stage.level
 * @param {(seconds: number, step?: (k: number) => void) => Promise<boolean>} stage.tween
 * @param {any} stage.effects
 * @param {any} stage.cast
 * @param {boolean} stage.calm
 * @param {Function} stage.wake
 * @param {Function} stage.throwCap
 */
export function createSpells({ toys, level, tween, effects, cast, calm, wake, throwCap }) {
  /**
   * Toy `i`, an alarm clock, has just been let go.
   * @param {{ toy: number, at: number, effect: string }[]} passes every sleeper on the mat
   * @returns {Promise<unknown>[]} the shake and each wake
   */
  function ring(i, passes) {
    const clock = toys[i];
    effects.burst({ x: clock.x, y: 0.85, z: clock.z }, [GOLD, '#fffbf1'], 10, 1.1);
    const later = (pass) => {
      const { x, z } = toys[pass.toy];
      const wait = calm ? 0 : Math.min(LATEST, PER_TILE * Math.hypot(x - clock.x, z - clock.z));
      return tween(wait).then((done) => (done ? wake(pass, i) : false));
    };
    const shake = calm ? Promise.resolve(true) : tween(RING, (k) => {
      clock.roll = Math.sin(k * Math.PI * 12) * 0.22 * (1 - k * k);
    });
    return [shake, ...passes.map(later)];
  }

  /**
   * The music box reaches toy `j`.
   * @param {{ toy: number }} pass
   * @param {number} by the music box
   */
  async function lull({ toy: j }, by) {
    const toy = toys[j];
    const box = toys[by];
    // It makes no movement of its own while this plays.
    cast.acting.add(j);
    cast.dozeOff(j);
    effects.note({ x: box.x, y: 0.75, z: box.z }, { x: toy.x, y: 0.95, z: toy.z }, calm ? 0.7 : NOTE + DROP);
    if (!calm && !(await tween(NOTE))) return false;
    toy.eyesOpen = false;
    toy.zzz = true;
    const sigh = calm ? Promise.resolve(true) : tween(DROP, (k) => { toy.squash = Math.sin(k * Math.PI) * 0.12; });
    const [capped, sat] = await Promise.all([throwCap(j, true, DROP), sigh]);
    if (capped && sat) cast.acting.delete(j);
    return capped && sat;
  }

  return {
    lull,
    /** Whether toy `i` rings as it leaves: then `ring` takes all it wakes. */
    rings: (i) => wakesAll(level.toys[i].kind),
    ring,
  };
}
