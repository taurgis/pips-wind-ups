/** A step that fails is dropped, and the board can snap back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/index.js';
import { createTimeline } from '../../../src/render/scene/timeline.js';
import { finish, makeBoard, toysOf } from './fake-engine.js';

test('a step that throws rejects its tween once and leaves the others running', async () => {
  const timeline = createTimeline();
  let calls = 0;
  const broken = timeline.tween(1, () => {
    calls += 1;
    throw new Error('boom');
  });
  const sound = timeline.tween(0.2);
  const failed = assert.rejects(broken, /boom/);
  assert.doesNotThrow(() => timeline.update(0.1));
  timeline.update(0.1);
  await failed;
  assert.equal(calls, 1);
  assert.equal(await sound, true);
});

test('a board whose animation fails rejects the play, and show() puts the toys right', async () => {
  const level = LEVELS[0];
  const session = createSession(level);
  const { engine, board } = makeBoard(level);
  board.show(session.position, session.canGo());
  const toy = session.hint();
  const moving = toysOf(engine)[toy];
  const home = { x: moving.x, z: moving.z };
  // The key of the driving toy breaks: the first frame of its wind-up throws.
  let turn = moving.keyTurn;
  let broken = true;
  Object.defineProperty(moving, 'keyTurn', {
    get: () => turn,
    set(next) {
      if (broken) throw new Error('boom');
      turn = next;
    },
  });
  const outcome = session.tap(toy);
  const play = board.play(outcome);
  const failed = assert.rejects(play, /boom/);
  for (let frame = 0; frame < 5; frame++) board.update(1 / 60);
  await failed;
  broken = false;

  session.undo();
  board.show(session.position, session.canGo());
  assert.deepEqual({ x: moving.x, z: moving.z }, home);
  await finish(board, board.play(session.tap(toy)));
  assert.notDeepEqual({ x: moving.x, z: moving.z }, home, 'the next tap drives');
  board.dispose();
});
