/**
 * @file The light of every picture the game draws: the board, the toy on the
 * card after a level, and the shelf with Pip.
 */

import { DirectionalLight, HemisphereLight } from 'three';

/**
 * Warm sky from above and a low sun from the front left. With `shadows`, as on
 * the board, the sun can also cast one over the mat, and a cool fill comes from
 * behind. The engine decides per quality whether it does cast.
 *
 * @param {import('three').Scene} scene
 * @param {{ shadows?: boolean }} [options]
 * @returns {DirectionalLight} the sun
 */
export function addLights(scene, { shadows = false } = {}) {
  const sun = new DirectionalLight('#fff0d2', 2.35);
  scene.add(new HemisphereLight('#fff7df', '#7d70a8', 1.55), sun);
  if (!shadows) {
    sun.position.set(-4, 8, 7);
    return sun;
  }
  sun.position.set(-5, 12, 7);
  sun.target.position.set(0, 0, 1);
  // Covers the largest mat with the chest and Pip below it.
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 2, far: 32 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  const fill = new DirectionalLight('#b9e8ff', 0.45);
  fill.position.set(8, 6, -10);
  scene.add(sun.target, fill);
  return sun;
}
