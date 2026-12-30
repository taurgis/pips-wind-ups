/** @file What the game screen reads off a position of the mat. */

/** How many toys a mask holds. */
export const countBits = (mask) => mask.toString(2).replaceAll('0', '').length;

/** A toy still on the mat sleeps, so a dead end is about a sleeper and not a shut box. */
export function sleepsOnMat(level, { gone, lulled = 0 }) {
  return level.toys.some((toy, i) => (toy.sleep || (lulled >> i) & 1) && !((gone >> i) & 1));
}
