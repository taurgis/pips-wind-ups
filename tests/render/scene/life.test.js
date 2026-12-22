/** V-C: the crouch and stretch of a drive, its dust, the flat landing and the hop at rest. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import { HOP_AFTER } from '../../../src/render/scene/cast.js';
import { MAX_DUST } from '../../../src/render/scene/effects.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { finish, makeBoard, object, step, toysOf } from './fake-engine.js';

/** Two robots that can go, a train that cannot, and a sleeper. */
const LEVEL = {
  id: 2, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'train', at: [0, 1], dir: 'R' },
    { kind: 'robot', at: [3, 1], dir: 'D' },
    { kind: 'mouse', at: [1, 3], dir: 'L', sleep: 1 },
    { kind: 'robot', at: [0, 0], dir: 'U' },
  ],
};
/** The mouse drives past both sleepers. */
const CHAIN = {
  id: 9, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'mouse', at: [0, 2], dir: 'R' },
    { kind: 'robot', at: [1, 1], dir: 'U', sleep: 1 },
    { kind: 'robot', at: [2, 3], dir: 'D', sleep: 1 },
  ],
};

function board(level, calm = false) {
  const session = createSession(level);
  const made = makeBoard(level);
  made.board.setCalm(calm);
  made.board.show(session.position, session.canGo());
  return { session, ...made, toys: toysOf(made.engine), dust: object(made.engine, 'dust') };
}

/** Which toys are off the mat on any frame, one entry per hop. */
async function hops(made, seconds) {
  const seen = [];
  let last = -1;
  for (let time = 0; time < seconds; time += 1 / 60) {
    await step(made.board, 1 / 120);
    const up = made.toys.map((toy, i) => (toy.y > 0 ? i : -1)).filter((i) => i >= 0);
    assert.ok(up.length <= 1, `${up} hop at once`);
    if (up.length && up[0] !== last) seen.push(up[0]);
    // Two bounces touch the mat between them, so a hop ends when the board has rested.
    if (up.length) last = up[0];
    else if (!made.board.lively) last = -1;
  }
  return seen;
}

test('at rest one free toy hops now and then, each in its turn, never a sleeper', async () => {
  const made = board(LEVEL);
  assert.deepEqual(made.session.canGo(), [1, 3]);
  await step(made.board, HOP_AFTER - 0.2);
  assert.ok(made.toys.every((toy) => toy.y === 0), 'not right away');
  assert.deepEqual(await hops(made, 3 * (HOP_AFTER + 0.6)), [1, 3, 1]);
});

test('the board draws every frame for a hop, and rests again after it', async () => {
  const made = board(LEVEL);
  await step(made.board, HOP_AFTER - 0.2);
  assert.equal(made.board.lively, false);
  await step(made.board, 0.4);
  assert.equal(made.board.lively, true);
  await step(made.board, 0.6);
  assert.equal(made.board.lively, false);
  assert.ok(made.toys.every((toy) => toy.y === 0));
});

test('with calm motion nothing crouches, hops or raises dust', async () => {
  const made = board(CHAIN, true);
  await step(made.board, HOP_AFTER * 2);
  assert.equal(made.board.lively, false);
  assert.ok(made.toys.every((toy) => toy.y === 0 && toy.squash === 0));
  await finish(made.board, made.board.play(made.session.tap(0)), () => {
    assert.equal(made.dust.visible, false);
    assert.ok(made.toys.every((toy) => toy.squash === 0));
  });
});

test('a finger on a toy stops the hop until it lifts', async () => {
  const made = board(LEVEL);
  await step(made.board, HOP_AFTER + 0.15);
  assert.ok(made.toys[1].y > 0);
  made.board.look(made.session.look(3));
  assert.equal(made.toys[1].y, 0);
  assert.deepEqual(await hops(made, HOP_AFTER * 2), []);
  made.board.look(null);
  assert.equal((await hops(made, HOP_AFTER + 0.6)).length, 1);
});

test('a tap on the hopping toy, or on the toy in its way, takes it from the mat level', async () => {
  for (const tap of [1, 0]) {
    const made = board(LEVEL);
    await step(made.board, HOP_AFTER + 0.15);
    assert.ok(made.toys[1].y > 0, 'the robot is in the air');
    const playing = made.board.play(made.session.tap(tap));
    if (tap === 0) assert.equal(made.toys[1].y, 0, 'the train bumps into a robot that stands');
    await finish(made.board, playing);
  }
});

test('a toy crouches, stretches as it speeds up, and is flat for a moment in the chest', async () => {
  const made = board(CHAIN);
  const squash = [];
  await finish(made.board, made.board.play(made.session.tap(0)), () => squash.push(made.toys[0].squash));
  assert.ok(Math.max(...squash.slice(0, 9)) > 0.15, 'crouched first');
  assert.ok(Math.min(...squash) < -0.1, 'then tall');
});

test('it is flat for a moment as it lands in the chest, also when the board has snapped to the new position', async () => {
  const made = board({ ...LEVEL, toys: [{ kind: 'mouse', at: [0, 0], dir: 'R' }] });
  await finish(made.board, made.board.play(made.session.tap(0)));
  made.board.show(made.session.position, made.session.canGo());
  assert.equal(made.board.lively, true);
  const flat = [];
  for (let frame = 0; frame < 12; frame++) {
    await step(made.board, 1 / 120);
    flat.push(made.toys[0].squash);
  }
  assert.ok(Math.max(...flat) > 0.1, 'it lands');
  assert.equal(flat.at(-1), 0);
});

test('the landing does not hold back the next tap', async () => {
  const made = board({ ...LEVEL, toys: [{ kind: 'mouse', at: [0, 0], dir: 'R' }] });
  const cues = [];
  let frame = 0;
  let landed = 0;
  await finish(made.board, made.board.play(made.session.tap(0), (cue) => {
    cues.push(cue);
    if (cue === 'chest') landed = frame;
  }), () => { frame += 1; });
  assert.deepEqual(cues, ['wind', 'drive', 'chest']);
  assert.ok(frame - landed <= 1, 'play resolves as the toy lands');
});

test('dust follows a driving toy and is gone soon after', async () => {
  const made = board(CHAIN);
  assert.equal(made.dust.visible, false);
  let most = 0;
  await finish(made.board, made.board.play(made.session.tap(0)), () => {
    most = Math.max(most, made.dust.count);
  });
  assert.ok(most >= 5 && most <= MAX_DUST, `${most} puffs`);
  await step(made.board, 1);
  assert.equal(made.dust.visible, false);
});

test('Step back, Start over and another level in the middle of a drive leave no dust and no crooked toy', async () => {
  for (const after of [0.05, 0.2, 0.35, 0.6, 1]) {
    for (const leave of ['back', 'load']) {
      const made = board(CHAIN);
      made.board.play(made.session.tap(0));
      await step(made.board, after);
      if (leave === 'load') made.board.load(CHAIN, { gone: 0, stirred: 0 }, playroom);
      else {
        made.session.undo();
        made.board.show(made.session.position, made.session.canGo());
      }
      await step(made.board, 0.05);
      assert.equal(made.dust.visible, false, `${leave} at ${after}s: dust`);
      for (const toy of toysOf(made.engine)) {
        assert.equal(toy.y, 0, `${leave} at ${after}s`);
        assert.equal(toy.roll, 0);
        assert.ok(Math.abs(toy.squash) <= 0.03, `squash ${toy.squash}`);
        assert.equal(toy.scale, 1);
      }
      made.board.dispose();
    }
  }
});
