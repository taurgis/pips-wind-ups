/** Calm motion, calling a move off half way, and what a child gets to see. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { createSession } from '../../../src/core/session.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { finish, makeBoard, object, step, toysOf } from './fake-engine.js';

/** One tap, three toys: the mouse wakes both sleepers. */
const CHAIN = {
  id: 9, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'mouse', at: [0, 2], dir: 'R' },
    { kind: 'robot', at: [1, 1], dir: 'U', sleep: 1 },
    { kind: 'robot', at: [2, 3], dir: 'D', sleep: 1 },
  ],
};
const BLOCKED = {
  id: 2, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'train', at: [0, 1], dir: 'R' },
    { kind: 'robot', at: [3, 1], dir: 'D' },
    { kind: 'mouse', at: [1, 3], dir: 'L', sleep: 1 },
  ],
};

const snapshot = (engine) => JSON.stringify(toysOf(engine).map((t) => [t.x, t.y, t.z, t.turn, t.roll, t.scale, t.visible, t.eyesOpen, t.caps, t.loose]));

test('with calm motion nothing hops, sways or flies around', async () => {
  for (const level of [CHAIN, BLOCKED]) {
    for (let tap = 0; tap < level.toys.length; tap++) {
      const session = createSession(level);
      const { engine, board } = makeBoard(level);
      board.setCalm(true);
      board.show(session.position, session.canGo());
      const pip = object(engine, 'pip').parent;
      const floor = pip.position.y;
      const still = () => {
        for (const toy of toysOf(engine)) {
          // On the mat, or set down in the chest.
          assert.ok(toy.y === 0 || toy.z > level.rows / 2 + 0.7, `toy at height ${toy.y}`);
          assert.equal(toy.roll, 0);
          assert.equal(toy.squash, 0);
        }
        assert.equal(object(engine, 'sparks').visible, false);
        assert.equal(pip.position.y, floor);
      };
      await finish(board, board.play(session.tap(tap)), still);
      await step(board, 0.5);
      still();
    }
  }
});

test('calling off a chain half way and undoing leaves no toy in the wrong place', async () => {
  for (const after of [0.05, 0.2, 0.45, 0.7, 1.1]) {
    const session = createSession(CHAIN);
    const { engine, board } = makeBoard(CHAIN);
    board.show(session.position, session.canGo());
    const clean = snapshot(engine);
    const outcome = session.tap(0);
    const cues = [];
    let resolved = false;
    board.play(outcome, (cue) => cues.push(cue)).then(() => { resolved = true; });
    await step(board, after);
    session.undo();
    board.show(session.position, session.canGo());
    const heard = cues.length;
    await step(board, 0.05);
    assert.ok(resolved, `play resolves, ${after}s in`);
    assert.equal(snapshot(engine), clean, `${after}s in`);
    await step(board, 2);
    assert.equal(snapshot(engine), clean, 'and nothing moves later');
    assert.equal(cues.length, heard, 'no sound after it was called off');
    assert.equal(object(engine, 'chevrons').count, session.canGo().length);
    board.dispose();
  }
});

test('loading another level in the middle of a move calls it off', async () => {
  const session = createSession(CHAIN);
  const { engine, board } = makeBoard(CHAIN);
  let resolved = false;
  board.play(session.tap(0)).then(() => { resolved = true; });
  await step(board, 0.3);
  board.load(BLOCKED, { gone: 0, stirred: 0 }, playroom);
  await step(board, 1);
  assert.ok(resolved);
  assert.equal(toysOf(engine).length, 3);
  assert.ok(toysOf(engine).every((toy) => toy.visible && toy.y === 0));
});

test('a chevron stands in front of every toy that can go, and none while toys drive', async () => {
  const session = createSession(CHAIN);
  const { engine, board } = makeBoard(CHAIN);
  board.show(session.position, session.canGo());
  const chevrons = object(engine, 'chevrons');
  assert.deepEqual(session.canGo(), [0]);
  assert.equal(chevrons.count, 1);
  const playing = board.play(session.tap(0));
  assert.equal(chevrons.visible, false);
  await finish(board, playing);
});

test('a tap on a sleeper lights the tiles to drive over', async () => {
  const session = createSession(CHAIN);
  const { engine, board } = makeBoard(CHAIN);
  board.show(session.position, session.canGo());
  const outcome = session.tap(1);
  assert.equal(outcome.type, 'asleep');
  await finish(board, board.play(outcome));
  assert.equal(object(engine, 'tile lights').count, outcome.tiles.length);
  await step(board, 2.5);
  assert.equal(object(engine, 'tile lights').count, 0);
});

test('a drive takes at most 0.9 seconds before the toy is off the mat', async () => {
  const level = { id: 1, room: 1, cols: 5, rows: 7, toys: [{ kind: 'train', at: [0, 0], dir: 'D' }] };
  const session = createSession(level);
  const { engine, board } = makeBoard(level);
  let time = 0;
  let left = 0;
  await finish(board, board.play(session.tap(0)), () => {
    time += 1 / 60;
    if (!left && toysOf(engine)[0].z > 3.6) left = time;
  });
  assert.ok(left > 0 && left <= 0.9, `${left}s`);
});

test('friends carry their ribbon off together and a plate turns a toy', async () => {
  const level = {
    id: 1, room: 3, cols: 4, rows: 4,
    toys: [
      { kind: 'robot', at: [1, 1], dir: 'L', pair: 1 },
      { kind: 'mouse', at: [2, 1], dir: 'R', pair: 0 },
      { kind: 'train', at: [0, 3], dir: 'R' },
    ],
    plates: [{ at: [3, 3], dir: 'U' }],
  };
  const session = createSession(level);
  const { engine, board } = makeBoard(level);
  board.show(session.position, session.canGo());
  assert.ok(object(engine, 'ribbons').count > 0);
  assert.equal(object(engine, 'plates').count, 1);
  await finish(board, board.play(session.tap(0)));
  board.update(0);
  assert.equal(object(engine, 'ribbons').visible, false);
  let turned = false;
  await finish(board, board.play(session.tap(2)), () => {
    // Facing away from the child, on its way up from the plate.
    if (Math.cos(toysOf(engine)[2].turn) < -0.99) turned = true;
  });
  assert.ok(turned);
});

test('a key spins as far on a screen of 120 pictures a second as on one of 60', async () => {
  const turned = [];
  for (const rate of [60, 120]) {
    const session = createSession(CHAIN);
    const { engine, board } = makeBoard(CHAIN);
    board.show(session.position, session.canGo());
    const playing = board.play(session.tap(0));
    for (let frame = 0; frame < rate * 0.25; frame++) {
      await new Promise((resolve) => setImmediate(resolve));
      board.update(1 / rate);
    }
    turned.push(toysOf(engine)[0].keyTurn);
    board.show(session.position, session.canGo());
    await playing;
  }
  assert.ok(Math.abs(turned[0] - turned[1]) < 1, `${turned[0]} and ${turned[1]}`);
});

test('at a dead end the sleepers that are left light up and stir', async () => {
  const level = {
    id: 3, room: 1, cols: 4, rows: 4,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'R' },
      { kind: 'robot', at: [1, 3], dir: 'L', sleep: 1 },
    ],
  };
  const session = createSession(level);
  const { engine, board } = makeBoard(level);
  board.show(session.position, session.canGo());
  const outcome = session.tap(0);
  assert.equal(outcome.stuck, true);
  let leaned = 0;
  await finish(board, board.play(outcome), () => {
    leaned = Math.max(leaned, Math.abs(toysOf(engine)[1].roll));
  });
  assert.ok(leaned > 0.05, 'it wobbles');
  board.show(session.position, session.canGo());
  assert.equal(toysOf(engine)[1].roll, 0);
  const light = new Matrix4();
  object(engine, 'tile lights').getMatrixAt(0, light);
  assert.equal(object(engine, 'tile lights').visible, true, 'and its tile stays lit for a moment');
  assert.ok(new Vector3().setFromMatrixPosition(light).y > 0.065, 'above the cushion');
  session.undo();
  board.show(session.position, session.canGo());
  assert.equal(object(engine, 'tile lights').visible, false, 'Step back takes the light away');
});

/** A full mat: sixteen toys, so the wave has to close its ranks. */
const FULL = {
  id: 4, room: 1, cols: 4, rows: 4,
  toys: Array.from({ length: 16 }, (_, i) => ({ kind: 'robot', at: [i % 4, Math.floor(i / 4)], dir: 'U' })),
};

const allStand = (engine) => toysOf(engine).every((toy) => toy.visible && toy.scale === 1);

/** A board that just loaded `level`, with the session that goes with it. */
function opened(level) {
  const session = createSession(level);
  const { engine, board } = makeBoard(level);
  board.show(session.position, session.canGo());
  return { session, engine, board };
}

test('the toys of a new level pop up one after another, and all stand within 0.45 s', async () => {
  for (const level of [CHAIN, FULL]) {
    const { engine, board } = opened(level);
    let over = false;
    board.arrive().then(() => { over = true; });
    assert.ok(toysOf(engine).every((toy) => !toy.visible), 'the mat is empty at first');
    assert.equal(object(engine, 'chevrons').visible, false, 'no arrow for a toy that is not there');
    assert.equal(board.lively, true);
    let past = 0;
    let time = 0;
    const firstSeen = level.toys.map(() => 0);
    while (!over) {
      await new Promise((resolve) => setImmediate(resolve));
      board.update(1 / 60);
      time += 1 / 60;
      assert.ok(time < 0.5, 'still arriving');
      toysOf(engine).forEach((toy, i) => {
        past = Math.max(past, toy.scale);
        if (toy.visible && !firstSeen[i]) firstSeen[i] = time;
      });
    }
    assert.ok(past > 1.04 && past < 1.15, `a slight overshoot, not ${past}`);
    assert.ok(new Set(firstSeen).size > 2, 'a wave, not all at once');
    assert.ok(firstSeen[0] < firstSeen[level.toys.length - 1], 'the far left corner first');
    assert.ok(allStand(engine));
    assert.equal(object(engine, 'chevrons').visible, true);
    board.dispose();
  }
});

test('a tap while the toys arrive counts, and they stand at once', async () => {
  const { session, engine, board } = opened(CHAIN);
  let over = false;
  board.arrive().then(() => { over = true; });
  await step(board, 0.05);
  const playing = board.play(session.tap(0));
  assert.ok(allStand(engine));
  await finish(board, playing);
  assert.ok(over, 'and the arrival is over');
});

test('Step back and Start over end the wave and never start one', async () => {
  const { session, engine, board } = opened(CHAIN);
  let over = false;
  board.arrive().then(() => { over = true; });
  await step(board, 0.05);
  board.show(session.position, session.canGo());
  assert.ok(allStand(engine));
  assert.equal(object(engine, 'chevrons').count, session.canGo().length);
  await step(board, 0.05);
  assert.ok(over);
  board.show(session.position, session.canGo());
  assert.ok(allStand(engine));
});

test('a toy that is in the chest already does not arrive again', () => {
  const session = createSession(CHAIN);
  session.tap(0);
  const { engine, board } = makeBoard(CHAIN);
  board.show(session.position, session.canGo());
  const boxed = toysOf(engine).map((toy, i) => ((session.position.gone >> i) & 1 ? toy.scale : null));
  board.arrive();
  toysOf(engine).forEach((toy, i) => {
    if (boxed[i] !== null) assert.equal(toy.scale, boxed[i]);
  });
});

test('with calm motion the toys are simply there', async () => {
  const { engine, board } = opened(CHAIN);
  const pip = object(engine, 'pip').parent;
  const floor = pip.position.y;
  board.setCalm(true);
  const over = board.arrive(true);
  assert.ok(allStand(engine));
  await finish(board, over);
  await step(board, 0.3);
  assert.equal(pip.position.y, floor);
});

test('in a new room Pip hops once', async () => {
  for (const newRoom of [true, false]) {
    const { engine, board } = opened(CHAIN);
    board.update(0);
    const pip = object(engine, 'pip');
    const height = () => pip.getWorldPosition(new Vector3()).y + pip.children[0].position.y;
    const before = height();
    board.arrive(newRoom);
    let high = before;
    for (let n = 0; n < 40; n++) {
      await step(board, 1 / 60);
      engine.scene.updateMatrixWorld(true);
      high = Math.max(high, height());
    }
    assert.equal(high - before > 0.15, newRoom, `new room ${newRoom}: rose ${high - before}`);
    board.dispose();
  }
});
