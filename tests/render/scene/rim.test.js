/** A toy that has left the mat drives along its edge to the chest and hops in (scene/rim.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createSession } from '../../../src/core/session.js';
import { BOXED } from '../../../src/render/scene/cast.js';
import { cornering, LONG_ON_RIM, ON_RIM, RIM, rimWay } from '../../../src/render/scene/rim.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { fakeEngine, finish, INSETS, makeBoard, object, step, toysOf } from './fake-engine.js';

const MAT = { cols: 5, rows: 7 };
const CHEST = 0.9;
/** One toy for each side it can leave by. */
const SIDES = {
  id: 1, room: 1, cols: 5, rows: 7,
  toys: [
    { kind: 'mouse', at: [0, 1], dir: 'L' }, { kind: 'mouse', at: [4, 1], dir: 'R' },
    { kind: 'mouse', at: [1, 0], dir: 'U' }, { kind: 'train', at: [0, 5], dir: 'D' },
  ],
};

/** Inside the tiles, where toys stand. */
const onTiles = ({ x, z }, mat) => Math.abs(x) < mat.cols / 2 && Math.abs(z) < mat.rows / 2;

function board(level, calm = false) {
  const session = createSession(level);
  const made = makeBoard(level);
  made.board.setCalm(calm);
  made.board.show(session.position, session.canGo());
  return { session, ...made, toys: toysOf(made.engine) };
}

/** A tap as the game makes it: play, then show the new position. */
async function tap(made, i, cues = []) {
  const outcome = made.session.tap(i);
  await finish(made.board, made.board.play(outcome, (cue, detail) => cues.push({ cue, ...detail })));
  made.board.show(made.session.position, made.session.canGo());
}

test('from every side the way goes round the mat to beside the chest', () => {
  const x = MAT.cols / 2 + RIM;
  const z = MAT.rows / 2 + RIM;
  const starts = [{ x: -x, z: -2 }, { x, z: -2 }, { x: -2, z: -z }, { x: 2, z: -z }, { x: -2, z }, { x: 2, z }];
  for (const from of starts) {
    const { leap, corners, side } = rimWay(MAT, from, CHEST);
    assert.equal(leap, null);
    let at = from;
    for (const corner of corners) {
      for (let k = 0; k <= 1; k += 0.05) {
        const point = { x: at.x + (corner.x - at.x) * k, z: at.z + (corner.z - at.z) * k };
        assert.ok(!onTiles(point, MAT), `from ${from.x},${from.z} over the mat at ${point.x},${point.z}`);
      }
      at = corner;
    }
    assert.equal(at.z, z, 'ends at the near edge');
    assert.ok(Math.abs(at.x - CHEST) > 0.5 && Math.abs(at.x - CHEST) < 0.6, `beside the chest: ${at.x}`);
    assert.equal(Math.sign(at.x - CHEST), side);
  }
});

test('to a chest beside the mat the way goes round to its side and stops next to it', () => {
  const x = MAT.cols / 2 + RIM;
  const z = MAT.rows / 2 + RIM;
  const starts = [{ x: -x, z: -2 }, { x: -x, z: 2 }, { x, z: -2 }, { x, z: 2 }, { x: -2, z: -z }, { x: 2, z: -z }, { x: -2, z }, { x: 2, z }];
  for (const chestSide of [-1, 1]) {
    const chest = chestSide * (MAT.cols / 2 + 1.45);
    for (const from of starts) {
      const { corners, side } = rimWay(MAT, from, chest, 2.5);
      assert.equal(side, chestSide);
      let at = from;
      for (const corner of corners) {
        for (let k = 0; k <= 1; k += 0.05) {
          const point = { x: at.x + (corner.x - at.x) * k, z: at.z + (corner.z - at.z) * k };
          assert.ok(!onTiles(point, MAT), `from ${from.x},${from.z} over the mat at ${point.x},${point.z}`);
        }
        at = corner;
      }
      assert.deepEqual(at, { x: chestSide * x, z: 2.5 }, `from ${from.x},${from.z}`);
    }
  }
  assert.deepEqual(rimWay(MAT, { x, z: 2.5 }, MAT.cols / 2 + 1.45, 2.5).corners, []);
});

test('a toy that leaves right above the chest hops in from there', () => {
  assert.deepEqual(rimWay(MAT, { x: 1, z: 3.67 }, CHEST).corners, []);
});

test('a road that ends at a hole in the mat jumps to the nearest edge first', () => {
  const { leap, corners } = rimWay(MAT, { x: -1.4, z: 0 }, CHEST);
  assert.deepEqual(leap, { x: -(MAT.cols / 2 + RIM), z: 0 });
  assert.equal(corners.length, 2);
});

test('a toy takes the corner onto the edge while it still drives off the mat', () => {
  const x = MAT.cols / 2 + RIM;
  // Off the left side, heading left: on the edge it drives towards the child.
  assert.ok(Math.abs(cornering(MAT, { x: -x, z: 0 }, CHEST, -Math.PI / 2, 1)) < 1e-9);
  assert.equal(cornering(MAT, { x: -x, z: 0 }, CHEST, -Math.PI / 2, 0), -Math.PI / 2);
  // Above the chest there is no corner to take.
  assert.equal(cornering(MAT, { x: 1, z: MAT.rows / 2 + RIM }, CHEST, 0, 1), 0);
});

test('the next tap does not wait for a toy that is on its way, and its note comes when it lands', async () => {
  const made = board(SIDES);
  const cues = [];
  await tap(made, 0, cues);
  assert.ok(!cues.some(({ cue }) => cue === 'chest'), 'still on its way');
  assert.equal(made.board.lively, true);
  assert.ok(made.toys[0].scale === ON_RIM && made.toys[0].x < -2.5, 'on the edge');
  await tap(made, 1, cues);
  await step(made.board, 1.6);
  // Each cue counts on from what lay in the chest at its own tap: 0 and 1 together.
  const notes = cues.filter(({ cue }) => cue === 'chest').map(({ step: note, toy }) => note + toy);
  assert.deepEqual(notes.sort(), [0, 1]);
  for (const i of [0, 1]) assert.equal(made.toys[i].scale, BOXED, `toy ${i} in the chest`);
});

test('on its way no toy crosses the tiles, and two on one side keep apart', async () => {
  // Three toys leave one after another by the left side.
  const level = {
    id: 1, room: 1, cols: 5, rows: 7,
    toys: [{ kind: 'mouse', at: [0, 4], dir: 'L' }, { kind: 'train', at: [1, 1], dir: 'L' }, { kind: 'mouse', at: [0, 2], dir: 'L' }, { kind: 'robot', at: [4, 0], dir: 'U' }],
  };
  const made = board(level);
  const left = new Set();
  let closest = Infinity;
  const watch = () => {
    const on = made.toys.filter((toy, i) => left.has(i) && (toy.scale === ON_RIM || toy.scale === LONG_ON_RIM) && toy.y < 0.1);
    for (const toy of on) assert.ok(!onTiles({ x: toy.x * 0.999, z: toy.z * 0.999 }, level), `over the tiles at ${toy.x},${toy.z}`);
    for (const [n, a] of on.entries()) for (const b of on.slice(n + 1)) closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
  };
  for (const i of [2, 1, 0]) {
    await finish(made.board, made.board.play(made.session.tap(i)), watch);
    left.add(i);
    made.board.show(made.session.position, made.session.canGo());
  }
  for (let frame = 0; frame < 150; frame++) {
    await step(made.board, 1 / 120);
    watch();
  }
  assert.ok(closest > 0.45, `${closest} between two on the edge`);
});

test('the last toy keeps the card waiting for less than three quarters of a second', async () => {
  const level = { id: 1, room: 1, cols: 5, rows: 7, toys: [{ kind: 'mouse', at: [1, 0], dir: 'U' }] };
  const made = board(level);
  let time = 0;
  let off = 0;
  await finish(made.board, made.board.play(made.session.tap(0)), () => {
    time += 1 / 60;
    if (!off && made.toys[0].z < -3.6) off = time;
  });
  assert.equal(made.toys[0].scale, BOXED, 'play resolves when it lies in the chest');
  assert.ok(off > 0 && time - off < 0.75, `${time - off}s after it left the mat`);
});

test('Step back, Start over and another level take a toy off its way, without a note later', async () => {
  for (const leave of ['back', 'load']) {
    const made = board(SIDES);
    const cues = [];
    await tap(made, 2, cues);
    await step(made.board, 0.2);
    if (leave === 'load') made.board.load(SIDES, { gone: 0, stirred: 0 }, playroom);
    else {
      made.session.undo();
      made.board.show(made.session.position, made.session.canGo());
    }
    await step(made.board, 2);
    const toy = toysOf(made.engine)[2];
    assert.ok(toy.scale === 1 && toy.y === 0 && Math.abs(toy.z + 3) < 1e-6, `${leave}: back on its tile`);
    assert.ok(!cues.some(({ cue }) => cue === 'chest'));
    assert.equal(object(made.engine, 'dust').visible, false);
    made.board.dispose();
  }
});

test('with calm motion no toy drives along the edge', async () => {
  const made = board(SIDES, true);
  const cues = [];
  await tap(made, 0, cues);
  assert.equal(made.toys[0].scale, BOXED);
  assert.ok(cues.some(({ cue }) => cue === 'chest'));
});

test('on every screen a toy on the edge is in view', () => {
  // The play screen's buttons, upright and on its side (layout.test.js).
  const screens = [[320, 568, INSETS], [375, 667, INSETS], [1024, 768, INSETS], [667, 375, { top: 26, right: 124, bottom: 4, left: 124 }]];
  for (const [width, height, insets] of screens) {
    for (const [cols, rows] of [[4, 4], [4, 6], [5, 7]]) {
      const level = { id: 1, room: 1, cols, rows, toys: [{ kind: 'mouse', at: [0, 0], dir: 'R' }] };
      const { engine, board: made } = makeBoard(level, undefined, fakeEngine(width, height));
      made.setInsets(insets);
      for (const side of [-1, 1]) {
        // Its outer flank.
        const flank = new Vector3(side * (cols / 2 + RIM + 0.38 * ON_RIM), 0.2, 0).project(engine.camera);
        const at = ((flank.x + 1) / 2) * width;
        assert.ok(at > -2 && at < width + 2, `${width}x${height}, ${cols}x${rows}: ${Math.round(at)} px`);
      }
    }
  }
});
