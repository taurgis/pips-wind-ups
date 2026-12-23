/**
 * @file What a finger sees, drawn on the mat (`Board.look`): the road of a toy
 * as yellow tiles, the road of a sleeper as dots, a square frame around a toy
 * that the drive would do something to, a round ring around what is in the way,
 * a bar where a road stops and an arrow where a sleeper's road leaves the mat.
 * Every sign is a shape of its own, so none of them needs its colour.
 *
 * Two meshes whatever is shown, one lying on the mat and one seen through the
 * toys, and none at all when nothing is. Both are stamped into buffers made
 * once, so a look costs nothing to set up. Their material matches that of the
 * chevrons in all that makes a program, so the first finger does not wait for
 * one to be built.
 */

import {
  BufferAttribute, BufferGeometry, CircleGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh,
  Matrix4, MeshBasicMaterial, Path, RingGeometry, Shape, ShapeGeometry, Vector2,
} from 'three';
import { cellsOf, DIRS } from '../../core/rules.js';
import { lengthOf } from '../../core/toys.js';
import { paintAll } from '../engine/geo.js';
import { GOLD, INK, TURN } from '../toys/palette.js';
import { homeOf, spotOf } from './grid.js';
import { CORAL, ON_CUSHION } from './highlights.js';

const PURPLE = '#7449cf';
const LILAC = '#bfa6f5';
const PAPER = '#fffbf1';

/** @internal Vertices each mesh has room for; more than any mat can ask for. */
export const ROOM = { floor: 9000, top: 900 };
/** Above the floor, and under the lights of `highlights.js`. */
const FLOOR = 0.011;
/** Above the frames and cushions. */
const TOP = 0.09;
/** Dots of a sleeper's road: how far apart, and how far from the sleeper's middle the first one lies. */
const STEP = 0.34;
const FIRST = 0.68;

/* ------------------------------------------------------------- the stamps */

function outline(path, width, depth, radius) {
  const x = width / 2;
  const z = depth / 2;
  path.moveTo(-x + radius, -z);
  path.lineTo(x - radius, -z);
  path.quadraticCurveTo(x, -z, x, -z + radius);
  path.lineTo(x, z - radius);
  path.quadraticCurveTo(x, z, x - radius, z);
  path.lineTo(-x + radius, z);
  path.quadraticCurveTo(-x, z, -x, z - radius);
  path.lineTo(-x, -z + radius);
  path.quadraticCurveTo(-x, -z, -x + radius, -z);
  return path;
}

/** Lay a flat shape on the mat, coloured: its (x, y) become (x, z). */
function laid(geometry, colour, upright = false) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  if (!upright) geometry.rotateX(Math.PI / 2);
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  return paintAll(flat, colour);
}

const plate = (width, depth, radius, colour) => laid(new ShapeGeometry(outline(new Shape(), width, depth, radius), 3), colour);

function rim(size, hole, colour) {
  const shape = outline(new Shape(), size, size, 0.18);
  shape.holes.push(outline(new Path(), hole, hole, 0.12));
  return laid(new ShapeGeometry(shape, 3), colour);
}

/** The four corners of a frame: a frame that is not closed. */
function corners(size, width, arm, colour) {
  const h = size / 2;
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const points = [[h, h], [h - arm, h], [h - arm, h - width], [h - width, h - width], [h - width, h - arm], [h, h - arm]];
    // Mirrored corners would face down; the material draws both sides.
    return laid(new ShapeGeometry(new Shape(points.map(([x, z]) => new Vector2(x * sx, z * sz)))), colour);
  });
}

const disc = (radius, colour) => laid(new CircleGeometry(radius, 10), colour);
const annulus = (inner, outer, colour) => laid(new RingGeometry(inner, outer, 28), colour);

function arrow(scale, colour) {
  const points = [[-0.17, -0.11], [0, 0.13], [0.17, -0.11], [0, -0.05]];
  return laid(new ShapeGeometry(new Shape(points.map(([x, z]) => new Vector2(x * scale, z * scale)))), colour);
}

/** Every sign, as layers from the bottom up. */
function makeStamps() {
  return {
    tile: [plate(0.88, 0.88, 0.15, INK), plate(0.8, 0.8, 0.11, GOLD)],
    dot: [disc(0.105, PAPER), disc(0.08, PURPLE)],
    awake: [rim(1.08, 0.82, PAPER), rim(1.04, 0.86, PURPLE)],
    cap: [...corners(1.08, 0.13, 0.36, PAPER), ...corners(1.04, 0.09, 0.32, PURPLE)],
    lull: [plate(1.02, 1.02, 0.18, PURPLE), plate(0.92, 0.92, 0.14, LILAC)],
    ring: [annulus(0.45, 0.63, INK), annulus(0.48, 0.6, CORAL)],
    bar: [plate(0.72, 0.2, 0.07, INK), plate(0.62, 0.11, 0.04, CORAL)],
    arrow: [arrow(1.55, PAPER), arrow(1.05, PURPLE)],
  };
}

/* ------------------------------------------------------------- the meshes */

/** A mesh whose shape is stamped anew for every look. */
function sheet(name, room, material, renderOrder) {
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(room * 3), 3);
  const color = new BufferAttribute(new Float32Array(room * 3), 3);
  position.setUsage(DynamicDrawUsage);
  color.setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', color);
  // Never read, but the chevrons have them, and a program is built for each set of attributes.
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(room * 3), 3));
  geometry.setDrawRange(0, 0);
  // Instanced, as the chevrons are, so that the two share one program.
  const mesh = new InstancedMesh(geometry, material, 1);
  mesh.setMatrixAt(0, new Matrix4());
  mesh.name = name;
  mesh.renderOrder = renderOrder;
  mesh.frustumCulled = false;
  mesh.visible = false;
  let used = 0;

  return {
    mesh,
    /** Lay every layer of `stamp` down at (x, y, z), turned about the upright and stretched along its own z. */
    add(stamp, x, y, z, turn = 0, stretch = 1) {
      const sin = Math.sin(turn);
      const cos = Math.cos(turn);
      stamp.forEach((layer, n) => {
        const from = layer.attributes.position.array;
        const count = from.length / 3;
        if (used + count > room) return;
        for (let i = 0; i < count; i++) {
          const px = from[i * 3];
          const pz = from[i * 3 + 2] * stretch;
          // Each layer a hair above the one under it.
          position.array.set([x + px * cos + pz * sin, y + n * 0.0004, z - px * sin + pz * cos], (used + i) * 3);
        }
        color.array.set(layer.attributes.color.array, used * 3);
        used += count;
      });
    },
    begin() {
      used = 0;
    },
    end() {
      geometry.setDrawRange(0, used);
      for (const attribute of [position, color]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, used * 3);
        attribute.needsUpdate = true;
      }
      mesh.visible = used > 0;
    },
    dispose() {
      geometry.dispose();
      mesh.dispose();
    },
  };
}

const material = (own) => new MeshBasicMaterial({
  vertexColors: true, side: DoubleSide, toneMapped: false, transparent: true, depthWrite: false, ...own,
});

export function createRoadLights() {
  const stamps = makeStamps();
  const under = material({ opacity: 0.86 });
  const over = material({ depthTest: false });
  // Over the tiles and under the chevrons; the bars and arrows over everything.
  const floor = sheet('look', ROOM.floor, under, 1);
  const top = sheet('look signs', ROOM.top, over, 3);
  const root = new Group();
  root.add(floor.mesh, top.mesh);

  /** The road of an awake toy: its free tiles. */
  function tiles(level, path, y) {
    for (const { cell } of path) {
      const { x, z } = spotOf(level, cell);
      floor.add(stamps.tile, x, y(cell), z);
    }
  }

  /** The road of a sleeper: dots from it to where the road ends. */
  function dots(level, road) {
    const def = level.toys[road.toy];
    const points = [spotOf(level, cellsOf(def).at(-1)), ...road.path.map(({ cell }) => spotOf(level, cell))];
    const last = points.at(-1);
    const [dx, dz] = DIRS[road.path.at(-1)?.dir ?? def.dir];
    // To the edge of the taken tile, or a little past the edge of the mat.
    const end = road.stop ? spotOf(level, road.stop) : { x: last.x + dx * 0.72, z: last.z + dz * 0.72 };
    if (road.stop) Object.assign(end, { x: end.x - dx * 0.5, z: end.z - dz * 0.5 });
    points.push(end);

    let next = FIRST;
    let walked = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      for (; next <= walked + length - 0.16; next += STEP) {
        const k = (next - walked) / length;
        floor.add(stamps.dot, a.x + (b.x - a.x) * k, FLOOR + 0.006, a.z + (b.z - a.z) * k);
      }
      walked += length;
    }
    if (!road.stop) top.add(stamps.arrow, end.x, TOP, end.z, TURN[road.exit]);
  }

  /** Where a road stops: a bar across it, and a ring around what stands there. */
  function stop(level, road, y) {
    const def = level.toys[road.toy];
    const dir = road.path.at(-1)?.dir ?? def.dir;
    const [dx, dz] = DIRS[dir];
    const spot = spotOf(level, road.stop);
    floor.add(stamps.ring, spot.x, y(road.stop) + 0.004, spot.z);
    top.add(stamps.bar, spot.x - dx * 0.5, TOP, spot.z - dz * 0.5, TURN[dir]);
  }

  return {
    root,
    /**
     * @param {import('../../contracts.js').Level} level
     * @param {import('../../contracts.js').Look | null} view
     * @param {(cell: number[]) => boolean} [cushioned] a cushion lies on this tile
     */
    show(level, view, cushioned = () => false) {
      floor.begin();
      top.begin();
      if (level && view) {
        const y = (cell) => FLOOR + (cushioned(cell) ? ON_CUSHION : 0);
        for (const cell of view.tiles) {
          const { x, z } = spotOf(level, cell);
          floor.add(stamps.tile, x, y(cell), z);
        }
        for (const road of view.roads) {
          if (road.sleeper) dots(level, road);
          else tiles(level, road.path, y);
        }
        for (const road of view.roads) if (road.stop) stop(level, road, y);
        for (const { toy, effect } of view.marks) {
          const def = level.toys[toy];
          const { x, z } = homeOf(level, toy);
          floor.add(stamps[effect], x, y(def.at) + 0.002, z, TURN[def.dir], lengthOf(def.kind));
        }
      }
      floor.end();
      top.end();
    },
    dispose() {
      floor.dispose();
      top.dispose();
      under.dispose();
      over.dispose();
      for (const layers of Object.values(stamps)) for (const layer of layers) layer.dispose();
    },
  };
}
