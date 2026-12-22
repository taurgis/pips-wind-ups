import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { compile, START } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { randomFrom } from '../../tools/levels/find.mjs';
import { draftLevels, mat, reference, sampleLevels } from './reference.mjs';


test('bumps and sleepers change nothing and are not counted', () => {
  const session = createSession(reference('draft-4'));
  assert.equal(session.tap(5).type, 'asleep');
  const bump = session.level.toys.map((_, i) => i).find((i) => i !== 5 && !session.canGo().includes(i));
  assert.equal(session.tap(bump).type, 'blocked');
  assert.equal(session.taps, 0);
  assert.equal(session.undo(), null);
});

test('a level is played from start to finish with the hint', () => {
  const session = createSession(reference('draft-10'));
  while (!session.solved) assert.equal(session.tap(session.hint()).type, 'drive');
  assert.equal(session.hint(), null);
  assert.equal(session.stuck, false);
  assert.deepEqual(session.canGo(), []);
  assert.equal(session.tap(0).type, 'ignored');
  session.restart();
  assert.deepEqual(session.position, START);
  assert.equal(session.taps, 0);
  assert.equal(session.undo(), null);
});

test('after a dead end, undo goes back to the last position that can be solved', () => {
  // The train wastes the wake-up of draft 7; later taps do not repair that.
  const session = createSession(reference('draft-7'));
  session.tap(2);
  const good = session.position;
  assert.equal(session.tap(0).stuck, true);
  session.tap(session.canGo()[0]);
  session.tap(session.canGo()[0]);
  assert.equal(session.stuck, true);
  assert.equal(session.taps, 4);
  assert.deepEqual(session.undo(), good);
  assert.equal(session.stuck, false);
  assert.deepEqual(session.undo(), START);
});

/**
 * Play `games` random games with steps back in between, and hold every undo to
 * the exact position of before. Returns what the games went through.
 */
function playAndUndo(levels, games, seed) {
  const random = randomFrom(seed);
  const met = { deadEnds: 0, lulled: 0, beat: 0 };
  for (let game = 0; game < games; game++) {
    const level = levels[game % levels.length];
    const session = createSession(level);
    const solver = createSolver(compile(level));
    const trail = []; // the positions before each move
    const undoOnce = () => {
      if (!solver.isSolvable(session.position)) {
        met.deadEnds++;
        while (trail.length > 1 && !solver.isSolvable(trail[trail.length - 1])) trail.pop();
      }
      assert.deepEqual(session.undo(), trail.pop());
    };
    for (let turn = 0; turn < 40 && !session.solved; turn++) {
      const before = session.position;
      if (random() < 0.15 && trail.length) undoOnce();
      else if (session.tap(Math.floor(random() * level.toys.length)).type === 'drive') trail.push(before);
      else assert.deepEqual(session.position, before);
      if (session.position.lulled) met.lulled++;
      if (session.position.beat) met.beat++;
      assert.equal(session.taps, trail.length);
    }
    while (trail.length) undoOnce();
    assert.deepEqual(session.position, START);
    assert.equal(session.undo(), null);
  }
  return met;
}

test('undo returns to the exact earlier position in 1,000 random games', () => {
  const { deadEnds } = playAndUndo(sampleLevels(10), 1000, 3);
  assert.ok(deadEnds > 100, `${deadEnds} dead ends were undone`);
});

test('and in 1,000 random games with the new toys and shaped mats', () => {
  const kinds = ['frog', 'clock', 'music'];
  const levels = draftLevels().filter((level) => level.jacks || level.holes || level.toys.some((toy) => kinds.includes(toy.kind)));
  for (const kind of kinds) assert.ok(levels.some((level) => level.toys.some((toy) => toy.kind === kind)), kind);
  assert.ok(levels.some((level) => level.jacks) && levels.some((level) => level.holes));
  const { deadEnds, lulled, beat } = playAndUndo(levels, 1000, 4);
  assert.ok(deadEnds > 100 && lulled > 100 && beat > 100, `${deadEnds} dead ends, ${lulled} lulled, ${beat} changed boxes`);
});

test('a session refuses a broken level', () => {
  assert.throws(() => createSession(mat(4, 4, ['robot', 9, 9, 'R'])), /off the mat/);
});
