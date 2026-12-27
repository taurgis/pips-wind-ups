/**
 * The ten rooms (packages C3 and L5), the turning plate and the ribbon. Counted and
 * measured from the scene itself; how it looks is checked by eye.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { QUALITY } from '../../../src/render/engine/quality.js';
import { createPip } from '../../../src/render/pip/Pip.js';
import { roomFor } from '../../../src/render/rooms/index.js';
import { SETS } from '../../../src/shared/campaign.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { buildPlates } from '../../../src/render/scene/extras/plates.js';
import { createRibbons } from '../../../src/render/scene/extras/ribbons.js';
import { createToyBatch } from '../../../src/render/toys/ToyBatch.js';
import { workload } from '../../helpers/workload.mjs';

const BUDGET = {
  high: { calls: 80, triangles: 200_000 },
  balanced: { calls: 60, triangles: 100_000 },
  saver: { calls: 40, triangles: 40_000 },
};
/** Kept free for chevrons, tile lights and effects of the board. */
const BOARD = { calls: 8, triangles: 4000 };
/** Rooms 6 to 10 have no toy of their own: they borrow those of rooms 1 to 5 (app/shelf.js). */
const NEW_KIND = { 1: 'robot', 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' };
const FIRST = [1, 2, 3, 4, 5];
const LATER = [6, 7, 8, 9, 10];
const ROOMS = [...FIRST, ...LATER];
const VISITS = [1, 2, 3];
const SIZES = [[4, 4], [4, 6], [5, 7]];

/** A 5x7 level with friends and plates, so that the extras are counted too. */
const extras = {
  cols: 5,
  rows: 7,
  plates: [[0, 0], [1, 2], [2, 4], [3, 6]].map((at) => ({ at, dir: 'R' })),
  toys: Array.from({ length: 16 }, (_, i) => ({ pair: i < 6 ? i ^ 1 : undefined })),
};

test('every room has its own look', () => {
  assert.equal(new Set(ROOMS.map(roomFor)).size, ROOMS.length);
  assert.equal(roomFor(1), playroom);
});

test('every room is two meshes, frames like the playroom and leaves the mat free', () => {
  for (const [number, visit] of ROOMS.flatMap((n) => VISITS.map((v) => [n, v]))) {
    const room = roomFor(number, visit);
    for (const [cols, rows] of SIZES) {
      assert.deepEqual(room.anchors(cols, rows), playroom.anchors(cols, rows));
      for (const preset of Object.keys(BUDGET)) {
        const meshes = [];
        room.build(cols, rows, preset).traverse((child) => {
          if (child.isMesh && !child.userData.ink) meshes.push(child);
        });
        assert.deepEqual(meshes.map((mesh) => mesh.name), ['ground', 'props']);
        for (const mesh of meshes) {
          const at = mesh.geometry.attributes.position;
          let highest = -Infinity;
          for (let i = 0; i < at.count; i++) {
            const onMat = Math.abs(at.getX(i)) < cols / 2 && Math.abs(at.getZ(i)) < rows / 2;
            if (onMat) highest = Math.max(highest, at.getY(i));
          }
          assert.ok(highest < 1e-6, `room ${number} visit ${visit} ${cols}x${rows} ${mesh.name} rises ${highest} above the mat`);
        }
      }
    }
  }
});

for (const [preset, budget] of Object.entries(BUDGET)) {
  test(`${preset}: every room stays in budget with 16 deep sleepers, plates and ribbons`, (t) => {
    const pip = createPip({ preset });
    const plates = buildPlates(extras);
    const ribbons = createRibbons(extras);
    for (const [number, visit] of ROOMS.flatMap((n) => VISITS.map((v) => [n, v]))) {
      const batch = createToyBatch({ preset });
      const kinds = [NEW_KIND[((number - 1) % 5) + 1], 'robot', 'mouse', 'train'];
      batch.setToys(Array.from({ length: 16 }, (_, i) => ({ kind: kinds[i % 4], sleep: 2 }))).forEach((toy, i) => {
        toy.x = (i % 5) - 2;
        toy.z = Math.floor(i / 5) - 3;
        toy.cushion = { x: toy.x, z: toy.z };
      });
      batch.update(1);
      ribbons.update(batch.toys);
      const room = roomFor(number, visit).build(5, 7, preset);
      // The engine keeps the line round toys and Pip at every quality (`fresh`), so it is counted.
      const { calls, triangles } = workload([room, batch.root, pip.group, plates, ribbons.mesh], { ...QUALITY[preset], actorInk: true });
      if (visit === 1) t.diagnostic(`room ${number}: ${calls} draw calls, ${Math.round(triangles)} triangles`);
      assert.ok(calls + BOARD.calls <= budget.calls, `room ${number}: ${calls} draw calls`);
      assert.ok(triangles + BOARD.triangles <= budget.triangles, `room ${number}: ${Math.round(triangles)} triangles`);
    }
  });
}

/** The triangles of a room alone, its floor and what stands on it. */
function roomTriangles(number, visit, cols, rows, preset) {
  const [floor, props] = roomFor(number, visit).build(cols, rows, preset).children;
  return (floor.geometry.index.count + props.geometry.index.count) / 3;
}

/** The look has used up its time per frame (docs/progress/visual-V-B.md): a new room may cost no more than an old one. */
for (const preset of Object.keys(BUDGET)) {
  test(`${preset}: no new room is larger than the largest of rooms 1 to 5`, () => {
    for (const [cols, rows] of SIZES) {
      const most = Math.max(...FIRST.map((number) => roomTriangles(number, 1, cols, rows, preset)));
      for (const number of ROOMS) {
        for (const visit of VISITS) {
          const found = roomTriangles(number, visit, cols, rows, preset);
          // A later visit of an old room swaps small things and may differ by a few.
          const limit = number <= 5 && visit > 1 ? most * 1.05 : most;
          assert.ok(found <= limit, `room ${number} visit ${visit} ${cols}x${rows}: ${found} against ${most}`);
        }
      }
    }
  });
}

test('every set of the game has a room, and a later visit of a room looks different', () => {
  for (const { room, light } of SETS) assert.ok(VISITS.includes(light) && ROOMS.includes(room));
  for (const number of ROOMS) {
    const corners = (visit) => roomFor(number, visit).build(5, 7, 'balanced').children[1].geometry.attributes.position.array;
    assert.notDeepEqual(corners(2), corners(1), `room ${number}: the same things on the second visit`);
  }
});

/** How light a colour looks, 0 to 1, from linear vertex colours. */
const lightness = (colors, i) => 0.2126 * colors.getX(i) + 0.7152 * colors.getY(i) + 0.0722 * colors.getZ(i);

test('the arrow of a plate is dark on white, and points the way of the plate', () => {
  const plates = buildPlates({ cols: 5, rows: 7, plates: [{ at: [2, 3], dir: 'R' }] });
  const { position, color } = plates.geometry.attributes;
  let tip = [0, -Infinity];
  const dark = [];
  let light = 0;
  for (let i = 0; i < position.count; i++) {
    // The well of the plate, inside the blue rim.
    if (Math.hypot(position.getX(i), position.getZ(i)) > 0.33) continue;
    const value = lightness(color, i);
    if (value < 0.05) {
      dark.push(i);
      if (position.getZ(i) > tip[1]) tip = [position.getX(i), position.getZ(i)];
    } else light = Math.max(light, value);
  }
  assert.ok(dark.length > 0 && light > 0.9, 'a dark arrow on a white well');
  assert.ok(Math.abs(tip[0]) < 1e-6 && tip[1] > 0.2, 'the model points to +z');
  const matrix = new Matrix4();
  plates.getMatrixAt(0, matrix);
  assert.ok(matrix.elements[8] > 0.99, 'turned to +x for dir R');
});

test('a ribbon and its heart go with the friends, and are put away with them', () => {
  const ribbons = createRibbons({ toys: [{ pair: 1 }, { pair: 0 }, {}] });
  const [hearts] = ribbons.mesh.children;
  const toys = [{ x: 0, y: 0, z: 0, scale: 1 }, { x: 1, y: 0, z: 0, scale: 1 }, { x: 2, y: 0, z: 0, scale: 1 }];
  ribbons.update(toys);
  assert.ok(ribbons.mesh.visible && ribbons.mesh.count > 0);
  assert.equal(hearts.count, 1);
  toys[0].scale = toys[1].scale = 0.42; // in the chest
  ribbons.update(toys);
  assert.equal(ribbons.mesh.visible, false);
  assert.equal(createRibbons({ toys: [{}, {}] }), null);
});

/** A wall along the floor, seen edge-on, leaves stray pixels on what lies in front. */
test('no long side wall stands in view on the floor', () => {
  const corner = new Vector3();
  for (const number of ROOMS) {
    const ground = roomFor(number).build(5, 7, 'high').children[0].geometry;
    const at = ground.attributes.position;
    const normal = ground.attributes.normal;
    for (let i = 0; i < ground.index.count; i += 3) {
      const ids = [0, 1, 2].map((k) => ground.index.getX(i + k));
      if (Math.abs(normal.getX(ids[0])) < 0.9) continue;
      const corners = ids.map((id) => corner.fromBufferAttribute(at, id).toArray());
      const length = Math.max(...corners.map((c) => c[2])) - Math.min(...corners.map((c) => c[2]));
      // A wall that faces away from the middle of the screen is not drawn.
      const faces = normal.getX(ids[0]) * corners[0][0] < 0;
      assert.ok(!faces || length < 20, `room ${number}: a wall of ${length} at x ${corners[0][0]}`);
    }
  }
});

/**
 * The colour on top at each of many places of the floor beside the mat and its
 * cloth, and the share of those places each colour has.
 */
function floorShares(number) {
  const { attributes: { position, color, normal }, index } = roomFor(number).build(5, 7, 'high').children[0].geometry;
  const top = new Map();
  const step = 0.1;
  const places = [];
  for (let x = 4.1; x < 8; x += step) for (let z = -8; z < 9; z += step) places.push([x, z], [-x, z]);
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k));
    if (normal.getY(a) < 0.9) continue;
    const [ax, az, bx, bz, cx, cz] = [a, b, c].flatMap((v) => [position.getX(v), position.getZ(v)]);
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (!area) continue;
    for (let p = 0; p < places.length; p++) {
      const [x, z] = places[p];
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area;
      const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const y = position.getY(a);
      if (!top.has(p) || y > top.get(p).y) top.set(p, { y, light: lightness(color, a) });
    }
  }
  const shares = new Map();
  for (const { light } of top.values()) {
    const key = light.toFixed(3);
    shares.set(key, (shares.get(key) ?? 0) + 1 / places.length);
  }
  return shares;
}

/** docs/design.md section 7: a strong pattern over much of the screen is hard to look at ("about 0.2"). */
test('the colours that make up a floor are close in lightness', () => {
  for (const number of ROOMS) {
    // Thin grout and small things lying about cover less than a tenth.
    const broad = [...floorShares(number)].filter(([, share]) => share > 0.1).map(([light]) => Number(light));
    const spread = Math.max(...broad) - Math.min(...broad);
    assert.ok(broad.length > 0 && spread <= 0.22, `room ${number}: ${spread.toFixed(2)} between ${broad.join(', ')}`);
  }
});
