/**
 * @file The turning plate: a dinner plate with a blue rim and a big dark arrow.
 * A toy that drives onto it leaves the way the arrow points. All plates of a
 * level are one instanced mesh.
 *
 * The well stays under the height of the tile lights of the board, so a lit
 * tile still shows on a plate; only the rim stands above it.
 */

import { CylinderGeometry, InstancedMesh, Matrix4 } from 'three';
import { cyl, merge, paint, ring, slab, soft } from '../../engine/geo.js';
import { plainMaterial } from '../../engine/materials.js';
import { TURN } from '../../toys/palette.js';
import { spotOf } from '../grid.js';

const RIM = '#2f6fd6';
const CHINA = '#fffbf1';
const ARROW = '#1c2b4a';
const SIDES = 20;

/** A flat round disc without a bottom face. */
function disc(radius, y, colour) {
  const geometry = new CylinderGeometry(radius, radius, y, SIDES, 1);
  geometry.deleteAttribute('uv');
  geometry.translate(0, y / 2, 0);
  return paint(geometry, colour);
}

/** Flat on the mat, the arrow pointing to +z. */
function dish() {
  const rim = ring({ c: [0, 0, 0], radius: 0.425, tube: 0.045, rot: [Math.PI / 2, 0, 0], seg: [5, SIDES] }, soft(RIM));
  rim.scale(1, 0.8, 1);
  rim.translate(0, 0.008, 0);
  // Little white dots around the rim, as on a real plate.
  const dots = Array.from({ length: 8 }, (_, i) => {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    return cyl({ c: [Math.sin(angle) * 0.425, 0.044, Math.cos(angle) * 0.425], r: 0.022, len: 0.006, sides: 6 }, CHINA);
  });
  return merge([
    disc(0.425, 0.006, CHINA),
    disc(0.34, 0.0075, '#cfe0f7'),
    disc(0.31, 0.009, CHINA),
    rim,
    ...dots,
    slab({ c: [0, 0.0105, -0.12], size: [0.15, 0.003, 0.32] }, ARROW),
    // Three sides make the head; its first corner looks to +z.
    cyl({ c: [0, 0.0105, 0.11], r: 0.215, len: 0.003, sides: 3 }, ARROW),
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
