/** @file His muzzle, longer and sloping as a fox's, in the space of the shared head (pipModel.js). */

import { cone, egg, join } from './field.mjs';
import { blend, COLOURS, ramp } from './shapes.mjs';

export const muzzle = join([
  { f: cone([0, 0.578, 0.13], [0, 0.562, 0.288], 0.072, 0.023), k: 0.02 },
  { f: cone([0, 0.622, 0.125], [0, 0.578, 0.262], 0.043, 0.022), k: 0.035 },
  { f: egg([0, 0.548, 0.17], [0.075, 0.036, 0.075]), k: 0.02 },
]);

export const MUZZLE_BOX = [[-0.11, 0.49, 0.05], [0.11, 0.7, 0.33]];

/** Orange along the bridge, cream on the lips and under it. */
export function muzzleColour([x, y, z]) {
  const line = 0.578 - (z - 0.14) * 0.06 - Math.min(0.02, Math.abs(x) * 0.25) + 0.012 * ramp(0.22, 0.14, z) * Math.abs(x) / 0.06;
  return blend(COLOURS.fur, COLOURS.cream, ramp(line + 0.006, line - 0.006, y));
}
