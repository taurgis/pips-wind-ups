/**
 * @file The yellow chevron in front of every toy that can drive: where each one
 * lies and how it is drawn. Dark rim, so it also reads without colour. All of
 * them are one instanced mesh. The frog's lies on the tile where it lands.
 */

import {
  DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape, ShapeGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DIRS } from '../../core/rules.js';
import { jumps } from '../../core/toys.js';
import { paintAll } from '../engine/geo.js';
import { GOLD, INK, TURN } from '../toys/palette.js';
import { halfOf, homeOf, spotOf } from './grid.js';
import { STRIDE } from './hop.js';

const OUTLINE = [[-0.24, -0.07], [0, 0.17], [0.24, -0.07], [0.15, -0.17], [0, -0.02], [-0.15, -0.17]];
const UP = new Vector3(0, 1, 0);

/** How far ahead of a one-tile toy its chevron lies; a long toy adds its half. */
const AHEAD = 0.62;
/**
 * A toy that drives away from the child is seen from behind: a near chevron
 * would lie over its head, so this one lies much further on, past the face.
 */
const AWAY = { 0: 1.06, 0.5: 1.52 };
/** On the top row it lies off the mat, and comes this much closer to stay on screen. */
const AT_EDGE = 0.14;
/** Before a plate a chevron stays close and small, so the plate's arrow shows. */
const BY_PLATE = 0.5;
const SMALL = 0.75;
/** Chevrons of two toys closer than this would cover each other, */
const CROWDED = 0.66;
/** so both are small too, and move this far back towards their own toy. */
const BACK = 0.12;
/** A frog that lands off the mat has its chevron this far past the last tile's middle, as other toys do. */
const PAST = 0.62;
/** A frog's chevron that another one crowds moves on over its tile instead of back. */
const FURTHER = 0.4;

/**
 * Tiles between the frog and the edge of the mat, the way it faces.
 * @param {{ cols: number, rows: number }} mat
 * @param {number[]} at
 * @param {number[]} way
 */
function tilesAhead({ cols, rows }, [c, r], [dx, dz]) {
  if (dx) return dx > 0 ? cols - 1 - c : c;
  return dz > 0 ? rows - 1 - r : r;
}

/**
 * Where the chevrons of the toys `shown` lie.
 * @param {import('../../contracts.js').Level} level
 * @param {number[]} shown
 * @returns {{ x: number, z: number, turn: number, size: number }[]} one per toy, in the same order
 */
export function chevronSpots(level, shown) {
  const plates = (level.plates ?? []).map((plate) => spotOf(level, plate.at));
  const spots = shown.map((i) => {
    const home = homeOf(level, i);
    const { dir } = level.toys[i];
    const [dx, dz] = DIRS[dir];
    const half = halfOf(level, i);
    const at = (ahead) => ({ x: home.x + dx * ahead, z: home.z + dz * ahead });
    const onPlate = (spot) => plates.some((plate) => Math.hypot(plate.x - spot.x, plate.z - spot.z) < 0.5);
    const front = home.z + dz * half;
    const edge = dir === 'U' && front < -(level.rows - 1) / 2 + 0.5;
    let ahead = dir === 'U' ? AWAY[half] - (edge ? AT_EDGE : 0) : half + AHEAD;
    let size = 1;
    if (jumps(level.toys[i].kind)) {
      // On the tile where it lands, or just past the edge when that is off the mat.
      const left = tilesAhead(level, level.toys[i].at, DIRS[dir]);
      ahead = left >= STRIDE ? STRIDE : Math.max(left + PAST, left ? 0 : ahead);
      if (onPlate(at(ahead))) {
        ahead -= BY_PLATE;
        size = SMALL;
      }
    } else if (onPlate(at(ahead)) || onPlate(at(half + AHEAD))) {
      ahead = half + BY_PLATE;
      size = SMALL;
    }
    return { ...at(ahead), dx, dz, turn: TURN[dir], size, step: jumps(level.toys[i].kind) ? FURTHER : -BACK };
  });
  // Both of a crowded pair step back, decided before either has moved.
  const crowded = spots.map((spot) => spots.some((other) => other !== spot && Math.hypot(other.x - spot.x, other.z - spot.z) < CROWDED));
  return spots.map(({ x, z, dx, dz, turn, size, step }, n) => ({
    x: x + (crowded[n] ? dx * step : 0), z: z + (crowded[n] ? dz * step : 0), turn,
    size: crowded[n] ? SMALL : size,
  }));
}

/** One layer of the chevron, flat on the mat, its tip towards +z. */
function layer(scale, y, colour) {
  const geometry = new ShapeGeometry(new Shape(OUTLINE.map(([x, h]) => new Vector2(x * scale, h * scale))));
  geometry.deleteAttribute('uv');
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, y, 0);
  return paintAll(geometry, colour);
}

export function createChevrons(capacity = 16) {
  const rim = layer(1.5, 0, INK);
  const fill = layer(1.08, 0.012, GOLD);
  const geometry = mergeGeometries([rim, fill], false);
  rim.dispose();
  fill.dispose();
  // Drawn over the toys: at the far edge a toy would otherwise hide its own chevron.
  // `transparent` although it is solid: it has to come after the shades and tile lights.
  const material = new MeshBasicMaterial({
    vertexColors: true, side: DoubleSide, toneMapped: false, depthTest: false, depthWrite: false, transparent: true,
  });
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.name = 'chevrons';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const at = new Vector3();
  const scale = new Vector3();
  let list = [];
  let time = 0;

  function place(calm) {
    const push = calm ? 0 : Math.max(0, Math.sin(time * 4)) * 0.07;
    list.forEach(({ x, z, turn: angle, size = 1 }, i) => {
      at.set(x + Math.sin(angle) * push, 0.045, z + Math.cos(angle) * push);
      mesh.setMatrixAt(i, matrix.compose(at, turn.setFromAxisAngle(UP, angle), scale.setScalar(size)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    mesh,
    get list() { return list; },
    /** @param {{ x: number, z: number, turn: number, size?: number }[]} next */
    set(next) {
      list = next.slice(0, capacity);
      mesh.count = list.length;
      mesh.visible = list.length > 0;
      place(true);
    },
    update(dt, calm) {
      time += dt;
      place(calm);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
