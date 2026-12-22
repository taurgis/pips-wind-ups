/** The signs under a finger: at most two draw calls, none without one, and room for every look. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/index.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { ROOM } from '../../../src/render/scene/road-lights.js';
import { draftLevels, mat } from '../../core/reference.mjs';
import { makeBoard, object } from './fake-engine.js';

const vertices = (engine, name) => {
  const mesh = object(engine, name);
  return mesh.visible ? mesh.geometry.drawRange.count : 0;
};
const drawn = (engine) => [vertices(engine, 'look'), vertices(engine, 'look signs')];

const meshes = (engine) => {
  let count = 0;
  engine.scene.traverseVisible((child) => {
    if (child.isMesh && (!child.isInstancedMesh || child.count > 0)) count += 1;
  });
  return count;
};

function setUp(level) {
  const session = createSession(level);
  const { engine, board } = makeBoard(level, session.position);
  board.show(session.position, session.canGo());
  return { session, engine, board };
}

const level7 = LEVELS[6];

test('nothing is drawn without a finger, and a look costs at most two draw calls', () => {
  const { session, engine, board } = setUp(level7);
  assert.deepEqual(drawn(engine), [0, 0]);
  const before = meshes(engine);
  for (let i = 0; i < level7.toys.length; i++) {
    board.look(session.look(i));
    assert.ok(meshes(engine) - before <= 2, `toy ${i}`);
    assert.ok(vertices(engine, 'look') + vertices(engine, 'look signs') > 0, `toy ${i} shows something`);
  }
  board.look(null);
  assert.equal(meshes(engine), before);
});

test('a new picture, a play and a new level take the look away', async () => {
  const { session, engine, board } = setUp(level7);
  const toy = session.canGo()[0];
  for (const clear of [
    () => board.show(session.position, session.canGo()),
    () => { board.play({ type: 'blocked', toy, by: toy, path: [] }); },
    () => board.load(level7, session.position, playroom),
  ]) {
    board.look(session.look(toy));
    assert.notDeepEqual(drawn(engine), [0, 0]);
    clear();
    assert.deepEqual(drawn(engine), [0, 0]);
  }
  board.dispose();
});

test('a look asks for a picture at once, also when it goes', () => {
  const { session, engine, board } = setUp(level7);
  for (let i = 0; i < 90; i++) board.update(1 / 60);
  assert.equal(board.lively, false);
  board.look(session.look(0));
  assert.equal(board.lively, true);
  for (let i = 0; i < 90; i++) board.update(1 / 60);
  assert.equal(board.lively, false, 'a look stands still');
  board.look(null);
  assert.equal(board.lively, true);
  assert.deepEqual(drawn(engine), [0, 0]);
});

test('every look of every level and draft fits in the two buffers', (t) => {
  const most = [0, 0];
  for (const level of [...LEVELS, ...draftLevels()]) {
    const { session, engine, board } = setUp(level);
    for (;;) {
      level.toys.forEach((_, i) => {
        board.look(session.look(i));
        drawn(engine).forEach((count, n) => { most[n] = Math.max(most[n], count); });
      });
      if (session.solved) break;
      session.tap(session.hint());
      board.show(session.position, session.canGo());
    }
    board.dispose();
  }
  t.diagnostic(`most vertices: ${most.join(' and ')}`);
  // A look that did not fit would end within one sign of the end.
  assert.ok(most[0] < ROOM.floor - 600, `${most[0]}`);
  assert.ok(most[1] < ROOM.top - 200, `${most[1]}`);
});

test('a road that skips, one that ends at a box and a clock: the rules of the later toys are drawn', () => {
  const level = {
    ...mat(5, 5, ['frog', 0, 0, 'R'], ['clock', 0, 4, 'U'], ['robot', 2, 2, 'R', { sleep: 1 }], ['music', 4, 4, 'U']),
    jacks: [{ at: [0, 2], up: true }],
  };
  const { session, engine, board } = setUp(level);
  const frog = session.look(0);
  assert.deepEqual(frog.roads[0].path.map(({ cell }) => cell), [[2, 0], [4, 0]]);
  const clock = session.look(1);
  assert.deepEqual([clock.roads[0].stop, clock.roads[0].jack], [[0, 2], 0]);
  for (const i of [0, 1, 3]) {
    board.look(session.look(i));
    assert.notDeepEqual(drawn(engine), [0, 0], `toy ${i}`);
  }
});
