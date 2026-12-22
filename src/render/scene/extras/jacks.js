/**
 * @file The jack-in-the-box. Down, it is a flat closed lid that looks safe to
 * drive over. Up, a low open box stands round the tile and a tall figure on a
 * spring fills it, arms out: the road is closed. The two differ in height and
 * shape, so colour is not needed to tell them apart.
 *
 * All lids of a level are one instanced mesh and all figures another, so two
 * boxes cost the draw calls of one. A box is no toy: it has no key and no eyes
 * that close.
 */

import { Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { blob, cyl, DETAIL, merge, ring, slab, soft } from '../../engine/geo.js';
import { actorInk, plainMaterial } from '../../engine/materials.js';
import { CREAM, GOLD, INK, PINK, STEEL } from '../../toys/palette.js';
import { spotOf } from '../grid.js';

const RED = '#c42f4c';
const BLUE = '#3a86ff';
const FLAT_ROUND = [Math.PI / 2, 0, 0];
/** Below this a box counts as shut, and only its lid is drawn. */
const SHUT = 0.04;

/** Whether a box closes the road once the boxes have changed `beat` times (0 or 1). */
export const isUp = (jack, beat) => jack.up !== Boolean(beat);

/** The closed lid: a red plate in a gold frame with a big star, two hinges and a crank. */
function lid(detail) {
  const bar = (x, z, w, d) => slab({ c: [x, 0.043, z], size: [w, 0.022, d] }, soft(GOLD));
  const parts = [
    slab({ c: [0, 0.02, 0], size: [0.82, 0.04, 0.82] }, soft(RED)),
    bar(0, -0.375, 0.82, 0.075), bar(0, 0.375, 0.82, 0.075),
    bar(-0.375, 0, 0.075, 0.675), bar(0.375, 0, 0.075, 0.675),
    // An eight-pointed star: two squares, one turned.
    ...[0, Math.PI / 4].map((turn, i) => slab({ c: [0, 0.044 + i * 0.002, 0], size: [0.3, 0.012, 0.3], rot: [0, turn, 0] }, soft(CREAM))),
    cyl({ c: [0, 0.052, 0], r: 0.085, len: 0.02, sides: detail.sides }, soft(RED)),
    ...[-0.2, 0.2].map((x) => cyl({ c: [x, 0.04, -0.42], r: 0.038, len: 0.14, axis: 'x', sides: 6 }, soft(STEEL))),
    cyl({ c: [0.43, 0.035, 0], r: 0.022, len: 0.08, axis: 'x', sides: 5 }, soft(STEEL)),
    blob({ c: [0.475, 0.04, 0], r: [0.04, 0.035, 0.04], seg: detail.tiny }, soft(GOLD)),
  ];
  return merge(parts);
}

/** The open box, the spring and the figure on it, about as tall as a robot and a half. */
function figure(detail) {
  const wall = (x, z, w, d, colour) => slab({ c: [x, 0.11, z], size: [w, 0.22, d] }, soft(colour));
  const rim = (x, z, w, d) => slab({ c: [x, 0.232, z], size: [w, 0.035, d] }, soft(GOLD));
  const coil = (y, radius) => ring({ c: [0, y, 0], radius, tube: 0.033, rot: FLAT_ROUND, seg: detail.level ? [4, detail.ring[1]] : [3, 6] }, soft(STEEL));
  /** One point of the hat, from the head out and down to its bell. */
  const point = (s) => [
    cyl({ c: [s * 0.18, 0.905, 0], r: 0.085, top: 0.012, len: 0.3, sides: detail.sides, rot: [0, 0, -s * 1.1] }, soft(s < 0 ? BLUE : RED)),
    blob({ c: [s * 0.33, 0.97, 0], r: [0.058, 0.058, 0.058], seg: detail.tiny }, soft(GOLD)),
  ];
  const arm = (s) => [
    cyl({ c: [s * 0.27, 0.57, 0], r: 0.055, len: 0.3, sides: 6, rot: [0, 0, -s * 1.25] }, soft(BLUE)),
    blob({ c: [s * 0.44, 0.625, 0], r: [0.085, 0.085, 0.085], seg: detail.small }, soft(CREAM)),
  ];
  const parts = [
    wall(0, -0.385, 0.84, 0.07, RED), wall(0, 0.385, 0.84, 0.07, RED),
    wall(-0.385, 0, 0.07, 0.7, RED), wall(0.385, 0, 0.07, 0.7, RED),
    rim(0, -0.385, 0.86, 0.085), rim(0, 0.385, 0.86, 0.085),
    rim(-0.385, 0, 0.085, 0.685), rim(0.385, 0, 0.085, 0.685),
    slab({ c: [0, 0.015, 0], size: [0.72, 0.02, 0.72] }, INK),
    ...[0.09, 0.19, 0.29, 0.39].map((y, i) => coil(y, 0.18 - (i % 2) * 0.03)),
    // Body, collar and head.
    cyl({ c: [0, 0.54, 0], r: 0.19, top: 0.11, len: 0.22, sides: detail.sides + 2 }, soft(BLUE)),
    cyl({ c: [0, 0.66, 0], r: 0.19, top: 0.13, len: 0.05, sides: detail.sides + 2 }, soft(GOLD)),
    blob({ c: [0, 0.79, 0.01], r: [0.175, 0.16, 0.165], seg: detail.mid }, soft(CREAM)),
    ...[-1, 1].map((s) => blob({ c: [s * 0.062, 0.825, 0.157], r: [0.028, 0.036, 0.018], seg: detail.tiny }, INK)),
    blob({ c: [0, 0.772, 0.178], r: [0.042, 0.04, 0.034], seg: detail.tiny }, soft(PINK)),
    blob({ c: [0, 0.915, -0.005], r: [0.14, 0.072, 0.13], seg: detail.small }, soft(RED)),
    ...point(-1), ...point(1),
    ...arm(-1), ...arm(1),
  ];
  if (detail.level > 0) {
    // A wide grin.
    parts.push(ring({ c: [0, 0.755, 0.152], radius: 0.07, tube: 0.014, rot: [0.2, 0, Math.PI], seg: [3, detail.ring[1] - 3], arc: Math.PI }, INK));
  }
  return merge(parts);
}

const matrix = new Matrix4();
const position = new Vector3();
const scaling = new Vector3();
const rotation = new Quaternion();
const euler = new Euler();

/**
 * The boxes of a level, standing as at its start.
 *
 * Set `boxes[k].up` (0 shut, 1 out, a little over 1 to overshoot) and
 * `boxes[k].lean` (a wobble, in radians) and call `update()`; `show(beat)` snaps
 * every box to where the rules have it.
 *
 * @param {import('../../../contracts.js').Level} level
 * @param {import('../../../contracts.js').QualityPreset} [preset]
 */
export function createJacks(level, preset = 'balanced') {
  const jacks = level.jacks ?? [];
  if (!jacks.length) return null;
  const detail = DETAIL[preset];
  const root = new Group();
  root.name = 'jacks';
  const places = jacks.map(({ at }) => spotOf(level, at));
  const boxes = jacks.map((jack) => ({ up: jack.up ? 1 : 0, lean: 0 }));

  function pool(name, geometry, shadow) {
    const mesh = new InstancedMesh(geometry, plainMaterial, jacks.length);
    const hull = new InstancedMesh(geometry, actorInk, jacks.length);
    hull.instanceMatrix = mesh.instanceMatrix;
    mesh.name = name;
    hull.name = `${name} ink`;
    hull.userData.ink = true;
    mesh.castShadow = shadow;
    mesh.receiveShadow = !shadow;
    for (const part of [mesh, hull]) {
      part.frustumCulled = false;
      root.add(part);
    }
    return { mesh, hull };
  }

  const lids = pool('jack lids', lid(detail), false);
  const figures = pool('jacks', figure(detail), true);

  function update() {
    lids.mesh.count = 0;
    figures.mesh.count = 0;
    boxes.forEach(({ up, lean }, k) => {
      const { x, z } = places[k];
      const out = up > SHUT;
      const wide = out ? 0.85 + 0.15 * Math.min(1, up) : 1;
      rotation.setFromEuler(euler.set(0, 0, out ? lean : 0));
      matrix.compose(position.set(x, 0, z), rotation, scaling.set(wide, out ? up : 1, wide));
      const { mesh } = out ? figures : lids;
      mesh.setMatrixAt(mesh.count++, matrix);
    });
    for (const { mesh, hull } of [lids, figures]) {
      mesh.visible = mesh.count > 0;
      hull.visible = mesh.visible;
      hull.count = mesh.count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  update();

  return {
    root,
    boxes,
    update,
    /** @param {0|1} beat */
    show(beat) {
      jacks.forEach((jack, k) => Object.assign(boxes[k], { up: isUp(jack, beat) ? 1 : 0, lean: 0 }));
      update();
    },
    dispose() {
      for (const { mesh, hull } of [lids, figures]) {
        mesh.geometry.dispose();
        mesh.dispose();
        hull.dispose();
      }
      root.clear();
    },
  };
}
