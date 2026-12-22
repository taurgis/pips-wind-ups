/** Levels 1 to 10 are what a child tests first: one proof per lesson (design.md section 4). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cellsOf, compile, play } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { createSolver } from '../../src/core/solver.js';
import { LEVELS, levelById } from '../../src/levels/index.js';

const statsOf = (level) => createSolver(compile(level)).analyse();
const sleepersOf = (level) => level.toys.map((_, i) => i).filter((i) => level.toys[i].sleep);
const drivers = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);
const driven = (outcome) => drivers(outcome).map((driver) => driver.toy);
const dozes = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'doze');
/** Who woke `toy`, and how far along its road it was (-1: while still parked). */
const wakeOf = (outcome, toy) => drivers(outcome)
  .flatMap((driver) => driver.wakes.map((wake) => ({ ...wake, by: driver.toy })))
  .find((wake) => wake.toy === toy);
/** One tap on a fresh copy of the level. */
const first = (level, toy) => createSession(level).tap(toy);
const touches = (level, i, j) => cellsOf(level.toys[i])
  .some(([a, b]) => cellsOf(level.toys[j]).some(([x, y]) => Math.abs(a - x) + Math.abs(b - y) === 1));

/** Calls `visit` with the outcome of every tap from every position that can be reached. */
function everyTap(level, visit) {
  const compiled = compile(level);
  const solver = createSolver(compiled);
  const seen = new Set(['0.0']);
  const queue = [{ gone: 0, stirred: 0 }];
  for (let at = 0; at < queue.length; at++) {
    for (let toy = 0; toy < level.toys.length; toy++) {
      const outcome = play(compiled, queue[at], toy);
      if (outcome.type !== 'drive') continue;
      visit({ ...outcome, stuck: !solver.isSolvable(outcome.after) });
      const key = `${outcome.after.gone}.${outcome.after.stirred}`;
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(outcome.after);
      }
    }
  }
}

test('every level up to 10 has a line for Pip, and its hand only points at awake toys', () => {
  for (let id = 1; id <= 10; id++) {
    const level = levelById(id);
    assert.ok(level.teach, `level ${id} has no line`);
    for (const toy of level.hand ?? []) assert.ok(!level.toys[toy].sleep, `level ${id}: the hand points at a sleeper`);
  }
});

test('level 1: tap a toy with a chevron; three of the four can go', () => {
  const level = levelById(1);
  assert.equal(level.toys.length, 4);
  assert.equal(createSession(level).canGo().length, 3);
  assert.ok(level.toys.every((toy) => !toy.sleep && toy.kind !== 'train'));
  const outcome = first(level, level.hand[0]);
  assert.equal(outcome.type, 'drive');
  assert.ok(drivers(outcome)[0].path.length >= 2, 'the first drive is long enough to see');
});

test('level 2: the hand shows a train that bumps, then the toy that is in its way', () => {
  const level = levelById(2);
  const [train, blocker] = level.hand;
  assert.equal(level.toys[train].kind, 'train');
  const session = createSession(level);
  const bump = session.tap(train);
  assert.equal(bump.type, 'blocked');
  assert.equal(bump.by, blocker);
  assert.ok(bump.path.length >= 1, 'it drives a bit before it bumps');
  assert.equal(session.tap(blocker).type, 'drive');
  assert.equal(session.tap(train).type, 'drive');
});

test('level 3: only two toys can go, so look for them', () => {
  const level = levelById(3);
  assert.equal(createSession(level).canGo().length, 2);
  assert.equal(level.hand, undefined);
});

test('level 4: drive past the sleeper and it comes along', () => {
  const level = levelById(4);
  const [sleeper, ...others] = sleepersOf(level);
  assert.equal(others.length, 0);
  assert.equal(first(level, sleeper).type, 'asleep');
  // It stands alone, so it is clearly the driving past that wakes it.
  assert.ok(level.toys.every((_, i) => i === sleeper || !touches(level, i, sleeper)));
  const start = createSession(level).canGo();
  assert.equal(start.length, 3);
  const wakers = start.filter((toy) => driven(first(level, toy)).includes(sleeper));
  assert.equal(wakers.length, 2);
  assert.ok(wakers.includes(level.hand[0]));
  assert.ok(wakeOf(first(level, level.hand[0]), sleeper).at >= 1, 'it wakes while the toy drives past');
  everyTap(level, (outcome) => assert.equal(dozes(outcome).length, 0, 'nothing dozes off yet'));
});

test('level 5: the sleeper dozes off again, and another toy can still wake it', () => {
  const level = levelById(5);
  const [sleeper] = sleepersOf(level);
  const [tooEarly, inTheWay, waker] = level.hand;
  const session = createSession(level);

  const early = session.tap(tooEarly);
  assert.ok(wakeOf(early, sleeper).at >= 1);
  const [doze] = dozes(early);
  assert.equal(doze.toy, sleeper);
  assert.equal(doze.by, inTheWay);
  assert.ok(doze.path.length >= 1, 'there is room to see that the road is not clear');
  assert.equal(early.stuck, false);

  assert.deepEqual(driven(session.tap(inTheWay)), [inTheWay]);
  assert.deepEqual(driven(session.tap(waker)), [waker, sleeper]);
  assert.equal(statsOf(level).randomWin, 1);
});

test('level 6: two sleepers, and a first tap for each', () => {
  const level = levelById(6);
  const sleepers = sleepersOf(level);
  assert.equal(sleepers.length, 2);
  const start = createSession(level).canGo();
  for (const sleeper of sleepers) {
    assert.ok(start.some((toy) => driven(first(level, toy)).includes(sleeper)));
  }
  assert.equal(level.hand, undefined);
});

test('level 7: the train too early wastes the wake-up, and a step back helps', () => {
  const level = levelById(7);
  const [sleeper] = sleepersOf(level);
  const compiled = compile(level);
  const wakers = level.toys.map((_, i) => i).filter((i) => (compiled.wakes[i] >> sleeper) & 1);
  assert.equal(wakers.length, 1);
  const [train] = wakers;
  assert.equal(level.toys[train].kind, 'train');

  const session = createSession(level);
  const early = session.tap(train);
  assert.equal(early.stuck, true);
  const [doze] = dozes(early);
  assert.ok(doze.path.length >= 1);
  assert.deepEqual(session.undo(), { gone: 0, stirred: 0, lulled: 0, beat: 0 });
  assert.equal(session.tap(doze.by).stuck, false);
  assert.ok(driven(session.tap(train)).includes(sleeper));
  // Every other first tap is safe.
  for (const toy of createSession(level).canGo().filter((i) => i !== train)) {
    assert.equal(first(level, toy).stuck, false);
  }
});

test('level 8: the first tap is always safe, the dead end hides one tap later', () => {
  const level = levelById(8);
  let deadEnds = 0;
  for (const toy of createSession(level).canGo()) {
    const session = createSession(level);
    assert.equal(session.tap(toy).stuck, false);
    for (const next of session.canGo()) {
      const outcome = session.tap(next);
      if (outcome.stuck) {
        assert.ok(dozes(outcome).length, 'the child sees a toy fall asleep');
        deadEnds += 1;
      }
      session.undo();
    }
  }
  assert.ok(deadEnds > 0);
});

test('level 9: one tap, three toys', () => {
  const level = levelById(9);
  const outcome = first(level, level.hand[0]);
  const [tapped, second, third] = driven(outcome);
  assert.equal(tapped, level.hand[0]);
  assert.equal(driven(outcome).length, 3);
  assert.ok(level.toys[second].sleep && level.toys[third].sleep);
  assert.equal(wakeOf(outcome, second).by, tapped);
  assert.equal(wakeOf(outcome, third).by, second, 'a sleeper wakes the next sleeper');
  assert.equal(statsOf(level).randomWin, 1);
});

test('level 9 is the first chain of three', () => {
  for (const level of LEVELS.slice(0, 8)) assert.ok(statsOf(level).longestChain <= 2, `level ${level.id}`);
});

test('level 10: a chain and a dead end together', () => {
  const level = levelById(10);
  const chains = createSession(level).canGo().map((toy) => first(level, toy))
    .filter((outcome) => driven(outcome).length === 3 && !outcome.stuck);
  assert.ok(chains.length > 0, 'a chain of three can be made at once');
  let deadEnds = 0;
  everyTap(level, (outcome) => {
    if (outcome.stuck) deadEnds += 1;
  });
  assert.ok(deadEnds > 0);
});
