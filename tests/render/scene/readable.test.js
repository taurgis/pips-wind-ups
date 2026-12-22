/**
 * A child sees which way a toy drives and whose face is which: nothing hides
 * behind the labels, a chevron, a plate's arrow or another chevron. Held on all
 * levels, also those that are drawn but not yet in the game.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { compile } from '../../../src/core/compile.js';
import { play, START } from '../../../src/core/rules.js';
import { lengthOf } from '../../../src/core/toys.js';
import { DETAIL } from '../../../src/render/engine/geo.js';
import { chevronSpots } from '../../../src/render/scene/chevrons.js';
import { defaultAnchors, fitCamera, framePoints } from '../../../src/render/scene/fit.js';
import { homeOf, spotOf } from '../../../src/render/scene/grid.js';
import { KINDS } from '../../../src/render/toys/kinds.js';
import { TURN } from '../../../src/render/toys/palette.js';

const files = [
  ...[1, 2, 3, 4, 5].map((n) => `room-${n}`),
  ...Array.from({ length: 20 }, (_, i) => `set-${String(i + 6).padStart(2, '0')}`),
];
const LEVELS = (await Promise.all(files.map((name) => import(`../../../src/levels/${name}.js`)))).flatMap((module) => module.default);

/** The upright screens, what the buttons take there, the lowest edge of the top labels and the smallest tile. */
const SIZES = [
  { screen: [320, 568], insets: [76, 96], labels: 62, tile: [50, 42] },
  { screen: [375, 667], insets: [76, 96], labels: 62, tile: [60, 50] },
  { screen: [390, 844], insets: [76, 96], labels: 62, tile: [60, 50] },
  { screen: [768, 1024], insets: [92, 112], labels: 73, tile: [60, 50] },
  { screen: [1024, 768], insets: [92, 112], labels: 73, tile: [60, 50] },
];

const heads = new Map();
/** The points of a kind's body. A kind without a shape yet counts as a robot. */
function body(kind) {
  if (!heads.has(kind)) heads.set(kind, (KINDS[kind] ?? KINDS.robot).body(DETAIL.high).attributes.position);
  return heads.get(kind);
}

function framed(level, { screen: [width, height], insets: [top, bottom] }) {
  const camera = new PerspectiveCamera();
  const anchors = defaultAnchors(level.cols, level.rows);
  fitCamera({ camera, width, height }, framePoints(level, anchors, width), { top, bottom, left: 0, right: 0 });
  const point = new Vector3();
  return (x, y, z) => {
    point.set(x, y, z).project(camera);
    return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
  };
}

for (const size of SIZES) {
  test(`${size.screen.join('x')}: on every level the toys stay below the top labels, and the tiles large`, () => {
    const up = new Vector3(0, 1, 0);
    const at = new Vector3();
    for (const level of LEVELS) {
      const pixel = framed(level, size);
      const far = -level.rows / 2;
      const width = pixel(1, 0, far + 0.5)[0] - pixel(0, 0, far + 0.5)[0];
      const height = pixel(0, 0, far + 1)[1] - pixel(0, 0, far)[1];
      assert.ok(width >= size.tile[0] && height >= size.tile[1], `level ${level.id}: tiles ${width.toFixed(1)}x${height.toFixed(1)}`);
      level.toys.forEach((toy, i) => {
        // Only the two far rows can reach that high.
        if (toy.at[1] > 1) return;
        const home = homeOf(level, i);
        const points = body(toy.kind);
        for (let n = 0; n < points.count; n++) {
          at.fromBufferAttribute(points, n).applyAxisAngle(up, TURN[toy.dir]);
          const y = pixel(at.x + home.x, at.y, at.z + home.z)[1];
          assert.ok(y >= size.labels, `level ${level.id}: the ${toy.kind} reaches ${y.toFixed(0)}`);
        }
      });
    }
  });
}

/** Every set of toys that can drive in some position of a level. */
function choices(level) {
  const compiled = compile(level);
  const seen = new Set([JSON.stringify(START)]);
  const queue = [START];
  const sets = new Map();
  while (queue.length) {
    const position = queue.pop();
    const can = [];
    level.toys.forEach((_, i) => {
      const outcome = play(compiled, position, i);
      if (outcome.type !== 'drive') return;
      can.push(i);
      const key = JSON.stringify(outcome.after);
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(outcome.after);
      }
    });
    sets.set(String(can), can);
  }
  return [...sets.values()];
}

test('a chevron leaves a plate\'s arrow and the next chevron free, on every level', () => {
  for (const level of LEVELS) {
    const plates = (level.plates ?? []).map((plate) => spotOf(level, plate.at));
    for (const can of choices(level)) {
      const spots = chevronSpots(level, can);
      spots.forEach((spot, n) => {
        for (const plate of plates) {
          const away = Math.hypot(plate.x - spot.x, plate.z - spot.z);
          assert.ok(away >= 0.49, `level ${level.id}: toy ${can[n]} points over a plate (${away.toFixed(2)})`);
        }
        for (const [m, other] of spots.entries()) {
          if (m <= n) continue;
          const away = Math.hypot(other.x - spot.x, other.z - spot.z);
          // Half the length of one and half the width of the other.
          const room = 0.24 * spot.size + 0.33 * other.size;
          assert.ok(away >= Math.min(room, 0.5 - 1e-9), `level ${level.id}: toys ${can[n]} and ${can[m]} overlap (${away.toFixed(2)})`);
        }
      });
    }
  }
});

test('a toy that drives away keeps its face: the chevron lies well past it', () => {
  const level = { cols: 4, rows: 5, toys: [
    { kind: 'robot', at: [0, 3], dir: 'U' }, { kind: 'train', at: [1, 4], dir: 'U' },
    { kind: 'robot', at: [2, 0], dir: 'U' }, { kind: 'robot', at: [3, 2], dir: 'D' },
  ] };
  const ahead = chevronSpots(level, [0, 1, 2, 3]).map((spot, i) => Math.abs(spot.z - homeOf(level, i).z));
  assert.ok(Math.abs(ahead[0] - 1.06) < 1e-9, 'one tile long');
  assert.ok(Math.abs(ahead[1] - 1.52) < 1e-9 && lengthOf('train') === 2, 'two tiles long');
  assert.ok(Math.abs(ahead[2] - 0.92) < 1e-9, 'on the top row it stays on the screen');
  assert.ok(Math.abs(ahead[3] - 0.62) < 1e-9, 'a toy that comes closer keeps its chevron near');
});

test('the heart of friends that stand one behind the other hangs beside them', async () => {
  const { createRibbons } = await import('../../../src/render/scene/extras/ribbons.js');
  const heartOf = (toys) => {
    const level = { toys: [{ at: [1, 1], pair: 1 }, { at: [1, 2], pair: 0 }] };
    const ribbons = createRibbons(level);
    ribbons.update(toys.map((toy) => ({ ...toy, y: 0, scale: 1 })));
    const { array } = ribbons.mesh.children[0].instanceMatrix;
    return { x: array[12], y: array[13] };
  };
  const behind = heartOf([{ x: 0, z: 0 }, { x: 0, z: 1 }]);
  const beside = heartOf([{ x: 0, z: 0 }, { x: 1, z: 0 }]);
  assert.ok(behind.x < -0.4, `aside: ${behind.x}`);
  assert.ok(Math.abs(beside.x - 0.5) < 0.05, `in the middle: ${beside.x}`);
  assert.ok(behind.y < beside.y, 'and a little lower');
});
