/**
 * Package L4: the frog, the alarm clock, the music box, the jack-in-the-box and
 * shaped mats on the board. Every level and draft ends as the rules say after each
 * tap, and Step back in the middle of a chain leaves boxes and nightcaps right.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { createSession } from '../../../src/core/session.js';
import { compile } from '../../../src/core/rules.js';
import { BOXED, capsOf } from '../../../src/render/scene/cast.js';
import { chevronSpots } from '../../../src/render/scene/chevrons.js';
import { isUp } from '../../../src/render/scene/extras/jacks.js';
import { homeOf, spotOf } from '../../../src/render/scene/grid.js';
import { overGap } from '../../../src/render/scene/rim.js';
import { TURN } from '../../../src/render/toys/palette.js';
import { draftLevels } from '../../core/reference.mjs';
import { ALL_LEVELS } from '../../helpers/all-levels.js';
import { makeBoard, object, toysOf } from './fake-engine.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

const near = (a, b) => Math.abs(a - b) < 1e-6;
const sameTurn = (a, b) => near(Math.cos(a), Math.cos(b)) && near(Math.sin(a), Math.sin(b));
const FRAME = 1 / 30;
/** Longer than any toy takes from the mat along its edge into the chest. */
const ON_THE_WAY = 1.6;

/** Frames until `promise` resolves. @returns {Promise<number>} the seconds it took */
async function run(board, promise, each) {
  let done = false;
  promise.then(() => { done = true; });
  for (let frame = 0; frame < 600; frame++) {
    await new Promise((resolve) => setImmediate(resolve));
    if (done) return frame * FRAME;
    board.update(FRAME);
    each?.(frame * FRAME);
  }
  throw new Error('the board never came to rest');
}

async function rest(board, seconds) {
  for (let time = 0; time < seconds; time += FRAME) {
    await new Promise((resolve) => setImmediate(resolve));
    board.update(FRAME);
  }
}

/** The mesh of the boxes that stand out; the group around it has the same name. */
const figures = (engine) => object(engine, 'jacks')?.children.find((child) => child.name === 'jacks');

/** The boxes that the board draws as standing out. */
function boxesOut(engine) {
  const mesh = figures(engine);
  if (!mesh?.visible) return [];
  const matrix = new Matrix4();
  const at = new Vector3();
  return Array.from({ length: mesh.count }, (_, n) => {
    mesh.getMatrixAt(n, matrix);
    at.setFromMatrixPosition(matrix);
    return `${at.x},${at.z}`;
  }).sort();
}

/** Every toy and box on the screen is where `position` puts it. */
function assertMatches(engine, level, position, where) {
  toysOf(engine).forEach((toy, i) => {
    const def = level.toys[i];
    if ((position.gone >> i) & 1) {
      assert.ok(toy.visible && near(toy.scale, BOXED) && toy.z > level.rows / 2 + 0.7 && !toy.zzz, `${where}: toy ${i} is not in the chest`);
      return;
    }
    const home = homeOf(level, i);
    const lulled = (position.lulled >> i) & 1;
    const asleep = Boolean(def.sleep) || Boolean(lulled);
    assert.ok(toy.visible && near(toy.x, home.x) && near(toy.z, home.z) && near(toy.y, 0), `${where}: toy ${i} at ${toy.x},${toy.y},${toy.z}`);
    assert.ok(sameTurn(toy.turn, TURN[def.dir]) && near(toy.roll, 0) && near(toy.scale, 1), `${where}: toy ${i} turned, leans or shrank`);
    assert.equal(toy.eyesOpen, !asleep, `${where}: toy ${i} eyes`);
    assert.equal(toy.zzz, asleep, `${where}: toy ${i} zzz`);
    assert.equal(toy.caps, capsOf(def, (position.stirred >> i) & 1, lulled), `${where}: toy ${i} caps`);
    assert.equal(toy.loose, 0, `${where}: toy ${i} cap in the air`);
    assert.equal(Boolean(toy.cushion), asleep, `${where}: toy ${i} cushion`);
  });
  const up = (level.jacks ?? []).filter((jack) => isUp(jack, position.beat))
    .map((jack) => spotOf(level, jack.at)).map(({ x, z }) => `${x},${z}`).sort();
  assert.deepEqual(boxesOut(engine), up, `${where}: the boxes`);
}

function setUp(level, calm = false) {
  const session = createSession(level);
  const { engine, board } = makeBoard(level, session.position);
  board.setCalm(calm);
  board.show(session.position, session.canGo());
  return { session, engine, board };
}

/** Solve a level with Pip's own hint, and hold the board against the rules after each tap. */
async function playThrough(level, calm) {
  const { session, engine, board } = setUp(level, calm);
  for (let taps = 0; !session.solved; taps++) {
    assert.ok(taps <= level.toys.length, `level ${level.id} has no end`);
    const outcome = session.tap(session.hint());
    assert.equal(outcome.type, 'drive', `level ${level.id}`);
    await run(board, board.play(outcome));
    await rest(board, ON_THE_WAY);
    assertMatches(engine, level, session.position, `level ${level.id} after tap ${taps + 1}${calm ? ', calm' : ''}`);
    board.show(session.position, session.canGo());
    assertMatches(engine, level, session.position, `level ${level.id} shown after tap ${taps + 1}`);
  }
  board.dispose();
}

/** From level 41 on: where the new toys and the shaped mats are. */
const later = ALL_LEVELS.slice(40);
const hasNew = (level) => level.jacks?.length || level.holes?.length || level.toys.some(({ kind }) => ['frog', 'clock', 'music'].includes(kind));

test('every level, also those not in the game yet, ends as the rules say after each tap', async () => {
  assert.equal(ALL_LEVELS.length, 200);
  for (const level of casesOf(import.meta.url, ALL_LEVELS)) await playThrough(level, false);
});

test('the same with calm motion, for every level with something new', async () => {
  for (const level of casesOf(import.meta.url, ALL_LEVELS.filter(hasNew))) await playThrough(level, true);
});

test('every draft ends as the rules say after each tap', async () => {
  const drafts = draftLevels();
  assert.equal(drafts.length, 160);
  for (const level of casesOf(import.meta.url, drafts)) await playThrough(level, false);
});

test('a tap on any toy at the start leaves the picture as the rules have it', async () => {
  for (const level of casesOf(import.meta.url, later.filter(hasNew))) {
    for (let i = 0; i < level.toys.length; i++) {
      const { session, engine, board } = setUp(level);
      const outcome = session.tap(i);
      await run(board, board.play(outcome));
      await rest(board, ON_THE_WAY);
      assertMatches(engine, level, session.position, `level ${level.id}, first tap ${i} (${outcome.type})`);
      board.dispose();
    }
  }
});

/** A music box passes the mouse, and both boxes change when it has gone. */
const TUNE = {
  id: 1, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'music', at: [0, 1], dir: 'R' },
    { kind: 'mouse', at: [1, 0], dir: 'U' },
    // It drives past the mouse later, so the tune is no dead end.
    { kind: 'robot', at: [0, 3], dir: 'U' },
  ],
  jacks: [{ at: [2, 3], up: false }, { at: [3, 0], up: true }],
};

test('Step back in the middle of a chain leaves the boxes and nightcaps right', async () => {
  for (const after of [0.1, 0.3, 0.6, 0.75, 0.95, 1.2]) {
    const { session, engine, board } = setUp(TUNE);
    const before = session.position;
    const playing = board.play(session.tap(0));
    await rest(board, after);
    session.undo();
    board.show(before, session.canGo());
    await run(board, playing);
    assertMatches(engine, TUNE, session.position, `Step back after ${after} s`);
    await rest(board, ON_THE_WAY);
    assertMatches(engine, TUNE, session.position, `and a while after ${after} s`);
    board.dispose();
  }
});

test('the music box sends a note, and the toy it passes gets a cushion and a nightcap', async () => {
  const { session, engine, board } = setUp(TUNE);
  const mouse = toysOf(engine)[1];
  let notes = false;
  await run(board, board.play(session.tap(0)), () => {
    const marks = object(engine, 'bangs');
    notes ||= marks.visible;
  });
  assert.ok(notes, 'a note flew');
  assert.ok(mouse.zzz && !mouse.eyesOpen && mouse.caps === 1 && mouse.cushion);
  board.dispose();
});

test('a box changes on its own clock: the next tap does not wait, and showing does not cut it short', async () => {
  const { session, engine, board } = setUp(TUNE);
  const took = await run(board, board.play(session.tap(0)));
  assert.ok(board.lively, 'the boxes still move when the next tap can be played');
  board.show(session.position, session.canGo());
  await rest(board, 3 * FRAME);
  const out = figures(engine);
  const matrix = new Matrix4();
  out.getMatrixAt(0, matrix);
  assert.ok(out.visible && Math.abs(matrix.elements[5] - 1) > 0.01, `still on its way (${matrix.elements[5]}) after ${took} s`);
  await rest(board, 0.5);
  assertMatches(engine, TUNE, session.position, 'at the end of the change');
  board.dispose();
});

/** Once the mouse has gone the box is up, and the robot has no road left. */
const SHUT = {
  id: 2, room: 1, cols: 4, rows: 2,
  toys: [{ kind: 'mouse', at: [0, 0], dir: 'U' }, { kind: 'robot', at: [0, 1], dir: 'R' }],
  jacks: [{ at: [2, 1], up: false }],
};

for (const calm of [false, true]) {
  test(`a dead end without a sleeper: the box that is up is lit${calm ? '' : ' and wobbles'}`, async () => {
    const { session, engine, board } = setUp(SHUT, calm);
    const outcome = session.tap(0);
    assert.ok(outcome.stuck);
    await run(board, board.play(outcome));
    board.show(session.position, session.canGo());
    const lit = object(engine, 'tile lights');
    assert.equal(lit.visible, true);
    let leaned = 0;
    for (let n = 0; n < 12; n++) {
      await rest(board, FRAME);
      const matrix = new Matrix4();
      const boxes = figures(engine);
      if (!boxes.visible) continue;
      boxes.getMatrixAt(0, matrix);
      leaned = Math.max(leaned, Math.abs(matrix.elements[1]));
    }
    if (calm) assert.equal(leaned, 0);
    else assert.ok(leaned > 0.05, `${leaned}`);
    board.dispose();
  });
}

test('a toy that bumps into a box says so, for its own sound', async () => {
  const { session, board } = setUp(SHUT);
  await run(board, board.play(session.tap(0)));
  const cues = [];
  await run(board, board.play(session.tap(1), (cue, detail) => cues.push({ cue, ...detail })));
  assert.deepEqual(cues, [{ cue: 'bump', toy: 1, kind: 'jack' }]);
  board.dispose();
});

/** The frog lands on the second, fourth and sixth tile; toys stand between. */
const LEAPS = {
  id: 3, room: 1, cols: 5, rows: 7,
  toys: [
    { kind: 'frog', at: [2, 6], dir: 'U' },
    { kind: 'robot', at: [2, 5], dir: 'L' }, { kind: 'robot', at: [2, 3], dir: 'L' }, { kind: 'robot', at: [2, 1], dir: 'R' },
  ],
};

for (const calm of [false, true]) {
  test(`the frog goes over the toys, not through them, within 0.9 s${calm ? ', calm' : ''}`, async () => {
    const { session, engine, board } = setUp(LEAPS, calm);
    const frog = toysOf(engine)[0];
    let lowest = Infinity;
    const took = await run(board, board.play(session.tap(0)), () => {
      for (const i of [1, 2, 3]) {
        const robot = toysOf(engine)[i];
        if (Math.abs(frog.z - robot.z) < 0.25) lowest = Math.min(lowest, frog.y);
      }
    });
    assert.ok(lowest > 0.8, `over at ${lowest}`);
    // With calm motion the toy still has to shrink here and grow in the chest, as every toy does.
    if (!calm) assert.ok(took <= 0.9, `${took} s`);
    board.dispose();
  });
}

test('a frog that cannot leave jumps into what is in the way and comes back', async () => {
  const level = { ...LEAPS, toys: [LEAPS.toys[0], { kind: 'robot', at: [2, 2], dir: 'L' }] };
  const { session, engine, board } = setUp(level);
  const outcome = session.tap(0);
  assert.equal(outcome.type, 'blocked');
  let high = 0;
  await run(board, board.play(outcome), () => { high = Math.max(high, toysOf(engine)[0].y); });
  assert.ok(high > 0.8, `${high}`);
  assertMatches(engine, level, session.position, 'after the bump');
  board.dispose();
});

test('the chevron of a frog lies on the tile where it lands, or just past the edge', () => {
  const toys = [
    { kind: 'frog', at: [0, 0], dir: 'R' }, { kind: 'frog', at: [4, 2], dir: 'R' },
    { kind: 'frog', at: [3, 4], dir: 'R' }, { kind: 'frog', at: [1, 6], dir: 'U' },
  ];
  const level = { cols: 5, rows: 7, toys };
  const ahead = chevronSpots(level, [0, 1, 2, 3]).map((spot, i) => Math.hypot(spot.x - homeOf(level, i).x, spot.z - homeOf(level, i).z));
  assert.deepEqual(ahead.map((value) => Math.round(value * 100) / 100), [2, 0.62, 1.62, 2]);
});

/** A clock below, sleepers far and near, one of them deep and one shut in. */
const RINGS = {
  id: 4, room: 1, cols: 5, rows: 5,
  toys: [
    { kind: 'clock', at: [0, 4], dir: 'D' },
    { kind: 'robot', at: [0, 3], dir: 'L', sleep: 1 },
    { kind: 'robot', at: [4, 0], dir: 'U', sleep: 1 },
    { kind: 'robot', at: [2, 2], dir: 'U', sleep: 2 },
    // It passes the deep sleeper later, so the clock's tap is no dead end.
    { kind: 'robot', at: [3, 4], dir: 'U' },
  ],
};

test('the alarm clock wakes the whole mat in a quick wave, from near to far', async () => {
  const { session, engine, board } = setUp(RINGS);
  const woke = [];
  let time = 0;
  const [, one, two, deep] = toysOf(engine);
  const seen = new Set();
  const outcome = session.tap(0);
  assert.ok(!outcome.stuck);
  await run(board, board.play(outcome, (cue, detail) => {
    if (cue === 'wake' || cue === 'cap') woke.push([detail.toy, time]);
  }), (now) => {
    time = now;
    for (const toy of [one, two]) if (toy.eyesOpen) seen.add(toy);
  });
  assert.deepEqual(woke.map(([toy]) => toy), [1, 3, 2]);
  assert.ok(woke[0][1] < woke[1][1] && woke[1][1] < woke[2][1], `${woke}`);
  assert.equal(seen.size, 2);
  assert.equal(deep.caps, 1);
  assert.ok(woke[2][1] <= 0.35, `the last wakes after ${woke[2][1]} s`);
  board.dispose();
});

test('no toy takes longer than 0.9 seconds to leave the mat', async () => {
  let slowest = 0;
  for (const level of casesOf(import.meta.url, later)) {
    const { session, engine, board } = setUp(level);
    while (!session.solved) {
      const outcome = session.tap(session.hint());
      const starts = new Map();
      let time = 0;
      const cast = toysOf(engine);
      await run(board, board.play(outcome, (cue, detail) => {
        if (cue === 'wind') starts.set(detail.toy, time);
      }), (now) => {
        time = now;
        // A toy on the edge of the mat has left it.
        for (const [i, start] of starts) {
          if (Math.abs(cast[i].x) > level.cols / 2 || Math.abs(cast[i].z) > level.rows / 2 || cast[i].scale < 0.99) {
            slowest = Math.max(slowest, now - start);
            starts.delete(i);
          }
        }
      });
      board.show(session.position, session.canGo());
    }
    board.dispose();
  }
  assert.ok(slowest > 0.4 && slowest <= 0.9, `${slowest} s`);
});

test('a toy on the edge hops over a notch of a shaped mat', () => {
  const mat = { cols: 4, rows: 4, holes: [[3, 1]] };
  assert.equal(overGap(mat, { x: 2.17, z: -1.5 }), 0);
  assert.ok(overGap(mat, { x: 2.17, z: -0.5 }) > 0.25);
  assert.equal(overGap(mat, { x: -2.17, z: -0.5 }), 0);
  assert.equal(overGap({ cols: 4, rows: 4 }, { x: 2.17, z: -0.5 }), 0);
});

test('the rules compile for every level played here', () => {
  for (const level of ALL_LEVELS) assert.deepEqual(compile(level).problems, [], `level ${level.id}`);
});
