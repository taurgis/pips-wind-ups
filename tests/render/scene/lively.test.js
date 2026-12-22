/** When the board asks for every frame, and when it may rest. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { finish, INSETS, makeBoard, step, toysOf } from './fake-engine.js';

/** The robot can drive, the train is blocked by it and the mouse sleeps. */
const LEVEL = {
  id: 2, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'train', at: [0, 1], dir: 'R' },
    { kind: 'robot', at: [3, 1], dir: 'D' },
    { kind: 'mouse', at: [1, 3], dir: 'L', sleep: 1 },
  ],
};

/**
 * A board at rest. No toy is given as free, unless asked: a free one hops after a
 * while, which has tests of its own (life.test.js).
 */
async function resting(calm = false, free = false) {
  const session = createSession(LEVEL);
  const { engine, board } = makeBoard(LEVEL);
  board.setCalm(calm);
  board.show(session.position, free ? session.canGo() : []);
  await step(board, 1.2);
  assert.equal(board.lively, false);
  return { session, engine, board };
}

/** Lively now, and at rest again after this long at most. */
async function assertSettles(board, what, seconds = 1.1) {
  assert.equal(board.lively, true, `${what}: drawn`);
  await step(board, seconds);
  assert.equal(board.lively, false, `${what}: rests`);
}

for (const calm of [false, true]) {
  test(`whatever changes the picture is drawn for a moment${calm ? ', also with calm motion' : ''}`, async () => {
    const { session, board } = await resting(calm);
    const changes = {
      load: () => board.load(LEVEL, session.position, playroom),
      show: () => board.show(session.position, []),
      mark: () => board.mark([1, 0]),
      'mark off': () => board.mark(null),
      'rotation': () => board.setInsets({ ...INSETS, bottom: 0, right: 120 }),
      'a resize that keeps the size': () => board.setInsets({ ...INSETS, bottom: 0, right: 120 }),
      quality: () => board.setQuality('saver'),
      'calm switched': () => board.setCalm(calm),
      stir: () => board.stir(),
    };
    for (const [what, change] of Object.entries(changes)) {
      change();
      await assertSettles(board, what);
    }
  });

  test(`Pip's moods for the play screen are drawn while they last${calm ? ', calm' : ''}`, async () => {
    const { board } = await resting(calm);
    board.pipMood('point');
    await step(board, 2);
    assert.equal(board.lively, true, 'still pointing');
    await step(board, 1); // with calm motion he fades back to rest first
    assert.equal(board.lively, false);
    board.pipMood('tired');
    await assertSettles(board, 'tired lasts, but it is a slow nod');
  });

  test(`a drive, a bump and a snore are drawn to their end${calm ? ', calm' : ''}`, async () => {
    for (const toy of [0, 2, 1]) {
      const { session, board } = await resting(calm);
      const outcome = session.tap(toy);
      const play = board.play(outcome);
      await finish(board, play, () => assert.equal(board.lively, true, outcome.type));
      board.show(session.position, []);
      // The tile lights and Pip's pose outlast the move itself.
      await step(board, 4.5);
      assert.equal(board.lively, false, outcome.type);
    }
  });
}

test('toys that breathe and keys that turn are no reason to draw every frame', async () => {
  const { engine, board } = await resting(false, true);
  const before = toysOf(engine).map((toy) => toy.keyTurn);
  // Just short of the first hop.
  await step(board, 2.5);
  assert.notDeepEqual(toysOf(engine).map((toy) => toy.keyTurn), before, 'they do move');
  assert.equal(board.lively, false);
});

test('any other movement asks for its own time', async () => {
  const { board } = await resting();
  board.stir(3);
  await step(board, 2.5);
  assert.equal(board.lively, true);
  await step(board, 0.6);
  assert.equal(board.lively, false);
});

test('Pip cheers over a full chest at full rate for a while, not at all in calm motion', async () => {
  for (const calm of [false, true]) {
    const level = { ...LEVEL, toys: [{ kind: 'mouse', at: [0, 0], dir: 'R' }] };
    const session = createSession(level);
    const { board } = makeBoard(level);
    board.setCalm(calm);
    board.show(session.position, session.canGo());
    await finish(board, board.play(session.tap(0)));
    board.show(session.position, session.canGo());
    await step(board, 2);
    assert.equal(board.lively, !calm);
    await step(board, 2.5);
    assert.equal(board.lively, false, 'by now the card covers him');
    board.load(level, createSession(level).position, playroom);
    await assertSettles(board, 'the next level', 1.1);
  }
});

test('a move that fails does not keep the board awake', async () => {
  const { session, engine, board } = await resting();
  const toy = 1;
  Object.defineProperty(toysOf(engine)[toy], 'keyTurn', { get: () => 0, set: () => { throw new Error('boom'); } });
  const failed = assert.rejects(board.play(session.tap(toy)), /boom/);
  for (let frame = 0; frame < 5; frame++) {
    try {
      board.update(1 / 60);
    } catch {
      // The resting toys hit the broken key too; the tween is what is tested.
    }
  }
  await failed;
  Object.defineProperty(toysOf(engine)[toy], 'keyTurn', { value: 0, writable: true });
  await step(board, 1.5);
  assert.equal(board.lively, false);
});
