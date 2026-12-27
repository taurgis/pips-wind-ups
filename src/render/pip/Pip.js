/**
 * @file Pip of Wind-Ups: the fox of pips-engine (`pips-engine/fox/`), with this
 * game's wind-up key on his back (extras.js).
 */

import { createPip as createFox } from 'pips-engine/fox/Pip.js';
import { actorInk } from '../engine/materials.js';
import { KEY } from './extras.js';

/**
 * As `createPip` of the engine, which says what the options do.
 * @param {Omit<NonNullable<Parameters<typeof createFox>[0]>, 'extras'>} [options]
 */
export function createPip(options) {
  const pip = createFox({ steady: true, ...options, extras: KEY });
  // His ink line is this game's, so that it is drawn after the toys and hides with theirs.
  const line = /** @type {import('three').SkinnedMesh} */ (pip.group.getObjectByName('pip ink'));
  line.material = actorInk;
  return pip;
}
