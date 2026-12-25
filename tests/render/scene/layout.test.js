/** Tile sizes, tapping and the draw budget of the whole board. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createSession } from '../../../src/core/session.js';
import { MAX_DUST } from '../../../src/render/scene/effects.js';
import { fakeEngine, finish, INSETS, makeBoard, object, step } from './fake-engine.js';

/** 16 toys on the largest mat; the first row are deep sleepers. */
const FULL = {
  id: 40, room: 5, cols: 5, rows: 7,
  toys: Array.from({ length: 16 }, (_, i) => ({
    kind: ['robot', 'mouse'][i % 2], at: [i % 5, Math.floor(i / 5) * 2], dir: 'RLDU'[i % 4], sleep: i < 5 ? 2 : undefined,
  })),
};

function toPixel(engine, x, y, z) {
  const p = new Vector3(x, y, z).project(engine.camera);
  // The view offset is part of the projection, so this is where it lands.
  return [((p.x + 1) / 2) * engine.width, ((1 - p.y) / 2) * engine.height];
}

/** The narrowest and the lowest tile on the screen. */
function smallestTile(engine, level) {
  let width = Infinity;
  let height = Infinity;
  for (let c = 0; c < level.cols; c++) {
    for (let r = 0; r < level.rows; r++) {
      const x = c - (level.cols - 1) / 2;
      const z = r - (level.rows - 1) / 2;
      width = Math.min(width, toPixel(engine, x + 0.5, 0, z)[0] - toPixel(engine, x - 0.5, 0, z)[0]);
      height = Math.min(height, toPixel(engine, x, 0, z + 0.5)[1] - toPixel(engine, x, 0, z - 0.5)[1]);
    }
  }
  return { width, height };
}

const SIZES = [
  { screen: [375, 667], tile: [60, 50] },
  { screen: [320, 568], tile: [50, 42] },
  { screen: [1024, 768], tile: [60, 50] },
  // A tablet has larger buttons (ui/base/variables.css).
  { screen: [1024, 768], tile: [60, 50], insets: { top: 92, right: 0, bottom: 112, left: 0 } },
  { screen: [390, 844], tile: [60, 50] },
  { screen: [768, 1024], tile: [60, 50] },
];

for (const { screen, tile, insets = INSETS } of SIZES) {
  test(`${screen.join('x')}, ${insets.bottom} px of buttons: tiles are at least ${tile.join('x')} px, and all stays between the buttons`, (t) => {
    const { engine, board } = makeBoard(FULL, undefined, fakeEngine(...screen));
    board.setInsets(insets);
    const size = smallestTile(engine, FULL);
    t.diagnostic(`${size.width.toFixed(1)} x ${size.height.toFixed(1)}`);
    assert.ok(size.width >= tile[0], `width ${size.width}`);
    assert.ok(size.height >= tile[1], `height ${size.height}`);
    const [left, top] = toPixel(engine, -2.5, 0, -3.5);
    const [right] = toPixel(engine, 2.5, 0, -3.5);
    assert.ok(left >= 0 && right <= engine.width && top >= insets.top - 8);
    for (const what of ['pip', 'chest']) {
      const spot = board.screenOf(what);
      assert.ok(spot.x > 0 && spot.x < engine.width, `${what} x ${spot.x}`);
      assert.ok(spot.y < engine.height - insets.bottom, `${what} y ${spot.y}`);
      // Below the mat, so that the bubble beside Pip does not cover it.
      assert.ok(spot.y > toPixel(engine, 0, 0, 3.75)[1], `${what} is above the mat edge`);
    }
    assert.ok(board.screenOf('pip').y - 22 > toPixel(engine, 0, 0, 3.55)[1], 'the bubble starts below the mat');
  });
}

test('a turned phone is framed again', () => {
  const { engine, board } = makeBoard(FULL);
  const before = smallestTile(engine, FULL).width;
  Object.assign(engine, { width: 667, height: 375 });
  Object.assign(engine.canvas, { width: 667, height: 375 });
  engine.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 667, height: 375 });
  board.update(0);
  assert.ok(smallestTile(engine, FULL).width < before);
  const [, top] = toPixel(engine, 0, 0, -3.5);
  assert.ok(top >= INSETS.top - 8 && board.screenOf('chest').y <= 375 - INSETS.bottom);
});

test('a tap on the body or on the tile of a toy picks that toy', () => {
  for (const screen of [[375, 667], [320, 568], [1024, 768]]) {
    const { board, engine } = makeBoard(FULL, undefined, fakeEngine(...screen));
    board.show({ gone: 0, stirred: 0 }, []);
    FULL.toys.forEach((toy, i) => {
      const x = toy.at[0] - 2;
      const z = toy.at[1] - 3;
      for (const [dx, y, dz] of [[0, 0.3, 0], [0, 0, 0], [0.3, 0, 0.3], [-0.3, 0, 0.3]]) {
        assert.equal(board.pick(...toPixel(engine, x + dx, y, z + dz)), i, `toy ${i} at ${dx},${y},${dz} on ${screen}`);
      }
    });
    assert.equal(board.pick(5, 5), -1);
  }
});

test('a tap beside a toy picks it, a tap far from every toy picks none', async () => {
  const level = { id: 1, room: 1, cols: 5, rows: 7, toys: [{ kind: 'train', at: [1, 3], dir: 'R' }] };
  const session = createSession(level);
  const { board, engine } = makeBoard(level);
  board.show(session.position, session.canGo());
  assert.equal(board.pick(...toPixel(engine, -1, 0, 0.55)), 0);
  assert.equal(board.pick(...toPixel(engine, 0, 0, 0)), 0);
  assert.equal(board.pick(...toPixel(engine, -1, 0, 1.3)), -1);
  await finish(board, board.play(session.tap(0)));
  assert.equal(board.pick(...toPixel(engine, -0.5, 0, 0)), -1, 'a toy in the chest cannot be tapped');
});

test('on a small screen a finger that lands a little further from a toy still means it', () => {
  const level = { id: 1, room: 1, cols: 5, rows: 7, toys: [{ kind: 'mouse', at: [0, 3], dir: 'R' }] };
  const session = createSession(level);
  for (const [screen, small] of [[[320, 454], true], [[1024, 768], false]]) {
    const { board, engine } = makeBoard(level, undefined, fakeEngine(...screen));
    board.show(session.position, session.canGo());
    const [x, y] = toPixel(engine, -2, 0, 0);
    const tile = toPixel(engine, -1, 0, 0)[0] - x;
    assert.equal(tile < 44, small, `a tile of ${Math.round(tile)} px on ${screen}`);
    // Most of a tile to the side: further than 0.6 of a tile, nearer than a finger on the small screen.
    const beside = x + tile * 0.8;
    assert.equal(board.pick(beside, y), -1, 'a finger that slides or looks keeps to the toy itself');
    assert.equal(board.pick(beside, y, true), small ? 0 : -1, `${screen}`);
    // Outside the mat, past its rim, nothing is reached however small the screen is.
    assert.equal(board.pick(...toPixel(engine, -3.3, 0, 0), true), -1);
    assert.equal(board.pick(...toPixel(engine, -2, 0, 4.3), true), -1);
  }
});

test('the arrow keys walk the marker from toy to toy', () => {
  const { board, engine } = makeBoard(FULL);
  board.show({ gone: 0, stirred: 0 }, []);
  assert.equal(board.marked, -1);
  const first = board.mark([1, 0]);
  assert.ok(first >= 0);
  assert.equal(object(engine, 'marker').visible, true);
  const seen = new Set([first]);
  for (const way of [[-1, 0], [-1, 0], [-1, 0], [-1, 0], [0, -1], [0, -1], [0, -1], [1, 0], [1, 0], [1, 0], [1, 0]]) seen.add(board.mark(way));
  assert.ok(seen.size >= 8, `${seen.size} toys reached`);
  const at = board.marked;
  board.show({ gone: 1 << at, stirred: 0 }, []);
  assert.ok(board.marked >= 0 && board.marked !== at, 'the marker moves on when its toy has gone');
  board.mark(null);
  assert.equal(object(engine, 'marker').visible, false);
});

/** Meshes the renderer would draw for the board, without the room, Pip and the toys. */
function boardMeshes(engine) {
  const own = ['chevrons', 'tile lights', 'marker', 'sparks', 'bangs', 'plates', 'ribbons'];
  return own.map((name) => object(engine, name)).filter((mesh) => mesh?.visible);
}

test('the board itself stays within 8 draw calls and 4,000 triangles', async (t) => {
  const level = {
    ...FULL,
    toys: FULL.toys.map((toy, i) => (i === 5 || i === 6 ? { ...toy, sleep: undefined, pair: 11 - i } : toy)),
    plates: [{ at: [0, 1], dir: 'R' }, { at: [2, 3], dir: 'L' }, { at: [4, 5], dir: 'U' }],
  };
  const { board, engine } = makeBoard(level);
  board.show({ gone: 0, stirred: 0 }, level.toys.map((_, i) => i));
  board.mark([1, 0]);
  board.play({ type: 'asleep', toy: 0, tiles: [[0, 1], [1, 0]] });
  await step(board, 0.1);
  let calls = 0;
  let triangles = 0;
  for (const mesh of boardMeshes(engine)) {
    calls += 1;
    const count = mesh.isInstancedMesh ? mesh.count : 1;
    triangles += ((mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3) * count;
  }
  // Sparks, "!" and dust only live during a move; count them at their fullest.
  const sparks = object(engine, 'sparks');
  const bangs = object(engine, 'bangs');
  const dust = object(engine, 'dust');
  calls += [sparks, bangs, dust].filter((mesh) => !mesh.visible).length;
  triangles += (sparks.geometry.attributes.position.count / 3) * 90 + (bangs.geometry.index.count / 3) * 8
    + (dust.geometry.index.count / 3) * MAX_DUST;
  t.diagnostic(`${calls} draw calls, ${triangles} triangles`);
  assert.ok(calls <= 8, `${calls} draw calls`);
  assert.ok(triangles <= 4000, `${triangles} triangles`);
});

/** The play screen's buttons stand at the sides there (ui/base/variables.css). */
// The top keeps room for the heads of the far row, which stand above the mat.
const SIDEWAYS = { top: 26, right: 124, bottom: 4, left: 124 };

test('a phone on its side: the fullest mat stays large, with the far toys\' heads on screen', (t) => {
  const { engine, board } = makeBoard(FULL, undefined, fakeEngine(667, 375));
  board.setInsets(SIDEWAYS);
  const size = smallestTile(engine, FULL);
  t.diagnostic(`${size.width.toFixed(1)} x ${size.height.toFixed(1)}`);
  assert.ok(size.width >= 36 && size.height >= 30, `${size.width} x ${size.height}`);
  assert.ok(toPixel(engine, 0, 1.1, -3)[1] >= 0, 'heads in the far row');
});
