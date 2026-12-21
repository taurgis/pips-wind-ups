/**
 * @file STAND-IN for package C3: a turning plate is a flat round dish with a big
 * arrow. All plates are one instanced mesh.
 */

import { InstancedMesh, Matrix4 } from 'three';
import { cyl, DETAIL, merge, slab } from '../../engine/geo.js';
import { plainMaterial } from '../../engine/materials.js';
import { TURN } from '../../toys/palette.js';
import { spotOf } from '../grid.js';

/** Flat on the mat, the arrow pointing to +z. */
function dish() {
  const sides = DETAIL.balanced.sides + 6;
  return merge([
    cyl({ c: [0, 0.012, 0], r: 0.45, len: 0.024, sides }, '#3a86ff'),
    cyl({ c: [0, 0.028, 0], r: 0.37, len: 0.012, sides }, '#fffbf1'),
    slab({ c: [0, 0.04, -0.1], size: [0.15, 0.014, 0.34] }, '#1c2b4a'),
    cyl({ c: [0, 0.04, 0.17], r: 0.21, len: 0.014, sides: 3 }, '#1c2b4a'),
  ]);
}

/** @param {import('../../../contracts.js').Level} level @returns {any|null} */
export function buildPlates(level) {
  const plates = level.plates ?? [];
  if (!plates.length) return null;
  const mesh = new InstancedMesh(dish(), plainMaterial, plates.length);
  mesh.name = 'plates';
  mesh.receiveShadow = true;
  const matrix = new Matrix4();
  plates.forEach(({ at, dir }, i) => {
    const { x, z } = spotOf(level, at);
    mesh.setMatrixAt(i, matrix.makeRotationY(TURN[dir]).setPosition(x, 0, z));
  });
  return mesh;
}
