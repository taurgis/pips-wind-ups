/**
 * @file The light of every picture the game draws (`pips-engine/look/lights.js`), and
 * where the sun of the mat stands.
 */

import { addLights as lights } from 'pips-engine/look/lights.js';

/** Covers the largest mat with the chest and Pip below it. */
export const BOARD = { at: [-5, 12, 7], to: [0, 0, 1], left: -6, right: 6, top: 7, bottom: -7 };

/**
 * With `shadows`, as on the mat, the sun can cast one and a cool fill comes from behind.
 *
 * @param {import('three').Scene} scene
 * @param {{ shadows?: boolean }} [options]
 */
export const addLights = (scene, { shadows = false } = {}) => lights(scene, { board: shadows ? BOARD : undefined });
