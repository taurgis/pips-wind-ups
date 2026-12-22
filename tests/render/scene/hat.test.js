/** The party hat of a wish on the board: on a head, up in the air and gone, or kept on with calm. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../../src/levels/index.js';
import { createSession } from '../../../src/core/session.js';
import { finish, makeBoard, object, step, toysOf } from './fake-engine.js';

const LEVEL = levelById(7);
const MOUSE = 4;

function board() {
  const session = createSession(LEVEL);
  const made = makeBoard(LEVEL, session.position);
  made.board.show(session.position, session.canGo());
  return { ...made, session, hats: () => object(made.engine, 'hats') };
}

const shown = async (at) => {
  await step(at.board, 0.02);
  return at.hats().visible ? at.hats().count : 0;
};

test('one hat, on the toy the game names, and it goes along into the chest', async () => {
  const at = board();
  assert.equal(await shown(at), 0);
  at.board.hat(MOUSE);
  assert.equal(await shown(at), 1);
  for (const toy of [1, 5, 4]) await finish(at.board, at.board.play(at.session.tap(toy)));
  assert.equal(await shown(at), 1);
  at.board.hat(-1);
  assert.equal(await shown(at), 0);
});

test('a tossed hat flies up and is gone, and the board is lively that long', async () => {
  const at = board();
  at.board.hat(MOUSE);
  at.board.hat(-1);
  at.board.tossHat(MOUSE);
  assert.equal(await shown(at), 1);
  assert.equal(at.board.lively, true);
  await step(at.board, 1.3);
  assert.equal(await shown(at), 0);
  assert.equal(toysOf(at.engine)[MOUSE].toss, 0);
});

test('with calm the hat stays on its toy', async () => {
  const at = board();
  at.board.setCalm(true);
  at.board.tossHat(MOUSE);
  await step(at.board, 2);
  assert.equal(await shown(at), 1);
  assert.equal(toysOf(at.engine)[MOUSE].toss, 0);
});

test('a new level has no hat, and a sleeper wears its hat beside the nightcap', async () => {
  const at = board();
  const sleeper = LEVEL.toys.findIndex((toy) => toy.sleep);
  at.board.hat(sleeper);
  assert.equal(await shown(at), 1);
  assert.equal(toysOf(at.engine)[sleeper].caps, 1);
  at.board.load(levelById(8), createSession(levelById(8)).position, (await import('../../../src/render/rooms/playroom.js')).default);
  assert.equal(await shown(at), 0);
});
