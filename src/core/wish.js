/**
 * @file A wish from Pip: a second goal on a mat (docs/fun-plan.md, F3).
 *
 * `{ toy, keys }`: that toy is in the chest within `keys` taps.
 * `{ parade }`: one tap sends that many toys.
 * Either is granted only when the mat can still be emptied right after it, and
 * only taps that make something leave count.
 *
 * Everything is told from the `trail`: the positions from the start to now, one
 * more for every tap that made something leave and one less for every step back.
 */

import { move } from './rules.js';
import { createSolver } from './solver.js';

/** @typedef {import('../contracts.js').Position} Position */

const countBits = (mask) => {
  let count = 0;
  for (let rest = mask; rest; rest &= rest - 1) count++;
  return count;
};

const keyOf = ({ gone, stirred, lulled, beat }) => `${gone},${stirred},${lulled},${beat}`;

/**
 * @param {ReturnType<typeof import('./rules.js').compile>} compiled
 * @param {import('../contracts.js').Wish} wish
 */
export function createWish(compiled, wish) {
  const solver = createSolver(compiled);
  const first = wish.parade === undefined;
  const isHome = (position) => Boolean((position.gone >> wish.toy) & 1);

  /** Whether the tap from `before` to `after`, the `taps`th, grants the wish. */
  function grants(before, after, taps) {
    const done = first
      ? taps <= wish.keys && isHome(after) && !isHome(before)
      : countBits(after.gone & ~before.gone) >= wish.parade;
    return done && solver.isSolvable(after);
  }

  const known = new Map();
  /** Whether some way on from `position`, reached after `taps` taps, still grants it. */
  function reachable(position, taps) {
    if (first && (taps >= wish.keys || isHome(position))) return false;
    // Only a wish with keys depends on how many taps it took to get here.
    const key = first ? `${keyOf(position)},${taps}` : keyOf(position);
    let answer = known.get(key);
    if (answer !== undefined) return answer;
    answer = false;
    for (let i = 0; i < compiled.n && !answer; i++) {
      const next = move(compiled, position, i);
      if (next) answer = grants(position, next, taps + 1) || reachable(next, taps + 1);
    }
    known.set(key, answer);
    return answer;
  }

  /** @param {Position[]} trail */
  const granted = (trail) => trail.some((after, i) => i > 0 && grants(trail[i - 1], after, i));

  return {
    /**
     * `keys`: how many are left, or null for a parade. A wish with keys is
     * missed when they are gone, not before; a parade when too few toys are left.
     * @param {Position[]} trail
     * @returns {import('../contracts.js').WishState}
     */
    judge(trail) {
      const keys = first ? Math.max(0, wish.keys - (trail.length - 1)) : null;
      if (granted(trail)) return { keys, state: 'granted' };
      const left = compiled.n - countBits(trail[trail.length - 1].gone);
      const missed = first ? keys === 0 : left < wish.parade;
      return { keys, state: missed ? 'missed' : 'open' };
    },

    /**
     * Whether it is granted already or can be from the end of the trail. After a
     * miss, stepping back until this is true gives a mat where it can still be done.
     * @param {Position[]} trail
     */
    canGrant: (trail) => granted(trail) || reachable(trail[trail.length - 1], trail.length - 1),
  };
}
