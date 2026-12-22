/** A wish from Pip: when it is open, granted and missed, and what stepping back has to reach. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { createWish } from '../../src/core/wish.js';
import { LEVELS, levelById } from '../../src/levels/index.js';
import { mat } from './reference.mjs';

/** Level 7: the yellow mouse (toy 4) waits behind the train (toy 5). Three keys. */
const LEVEL = levelById(7);
const MOUSE = { toy: 4, keys: 3 };

/** Taps in turn, and the trail of positions they leave. */
function playing(level, wish, taps = []) {
  const session = createSession(level);
  const judge = createWish(compile(level), wish);
  const trail = [session.position];
  for (const toy of taps) {
    assert.equal(session.tap(toy).type, 'drive', `toy ${toy} can go`);
    trail.push(session.position);
  }
  return { session, judge, trail };
}

test('a wish with keys is open, counts down and is granted when the toy is home in time', () => {
  const start = playing(LEVEL, MOUSE);
  assert.deepEqual(start.judge.judge(start.trail), { keys: 3, state: 'open' });
  assert.equal(start.judge.canGrant(start.trail), true);
  const one = playing(LEVEL, MOUSE, [1]);
  assert.deepEqual(one.judge.judge(one.trail), { keys: 2, state: 'open' });
  const done = playing(LEVEL, MOUSE, [1, 5, 4]);
  assert.deepEqual(done.judge.judge(done.trail), { keys: 0, state: 'granted' });
  // Nothing takes it away while the child plays on.
  done.session.tap(done.session.hint());
  done.trail.push(done.session.position);
  assert.equal(done.judge.judge(done.trail).state, 'granted');
});

test('a toy that is home on a mat that can no longer be emptied grants nothing', () => {
  const { session, judge, trail } = playing(LEVEL, MOUSE, [5, 4]);
  assert.equal(session.stuck, true);
  assert.deepEqual(judge.judge(trail), { keys: 1, state: 'open' });
  assert.equal(judge.canGrant(trail), false);
});

test('it is missed when the keys are gone, and stepping back finds a mat where it can still be done', () => {
  const { session, judge, trail } = playing(LEVEL, MOUSE, [6, 5, 4]);
  assert.deepEqual(judge.judge(trail), { keys: 0, state: 'missed' });
  assert.equal(judge.canGrant(trail), false);
  while (!judge.canGrant(trail)) {
    session.undo();
    trail.length = session.taps + 1;
  }
  assert.equal(judge.judge(trail).state, 'open');
});

test('a parade has no keys and is missed only when too few toys are left', () => {
  // A row of three that leaves at one tap: the first wakes the second, the second the third.
  const level = mat(4, 4,
    ['robot', 0, 0, 'R'], ['robot', 1, 1, 'R', { sleep: 1 }], ['robot', 2, 2, 'R', { sleep: 1 }], ['robot', 0, 3, 'D']);
  const open = playing(level, { parade: 3 });
  assert.deepEqual(open.judge.judge(open.trail), { keys: null, state: 'open' });
  const done = playing(level, { parade: 3 }, [3, 0]);
  assert.equal(done.judge.judge(done.trail).state, 'granted');
  const late = playing(level, { parade: 4 }, [3]);
  assert.deepEqual(late.judge.judge(late.trail), { keys: null, state: 'missed' });
});

/** One tap back in a search. Not `session.undo`, which from a dead end goes back further than one. */
function back(session, trail, taps) {
  taps.pop();
  session.restart();
  taps.forEach((toy) => session.tap(toy));
  trail.length = taps.length + 1;
}

/** The taps that grant the wish: the solver's way on wherever the wish can still come true. */
function granting(level) {
  const { session, judge, trail } = playing(level, level.wish);
  const taps = [];
  const search = () => session.canGo().some((toy) => {
    session.tap(toy);
    trail.push(session.position);
    taps.push(toy);
    if (judge.judge(trail).state === 'granted' || (judge.canGrant(trail) && search())) return true;
    back(session, trail, taps);
    return false;
  });
  assert.ok(search(), `level ${level.id}: the wish can be granted`);
  return taps;
}

/** Taps after which the wish is missed, or null for one that cannot be. */
function missing(level) {
  const { session, judge, trail } = playing(level, level.wish);
  const taps = [];
  const seen = new Set();
  const search = () => session.canGo().some((toy) => {
    session.tap(toy);
    trail.push(session.position);
    taps.push(toy);
    const { state } = judge.judge(trail);
    const key = `${JSON.stringify(session.position)} ${trail.length}`;
    if (state === 'missed') return true;
    if (state === 'open' && !seen.has(key)) {
      seen.add(key);
      if (search()) return true;
    }
    back(session, trail, taps);
    return false;
  });
  return search() ? taps : null;
}

test('every wish of the game can be granted, missed, taken back and granted again', () => {
  const wished = LEVELS.filter((level) => level.wish);
  // Without one: lessons and small mats of page 1, and from level 41 the Show and
  // Breather levels and those where no wish of three taps exists (66, 69).
  assert.deepEqual(LEVELS.filter((level) => !level.wish).map((level) => level.id), [
    1, 2, 4, 5, 6, 25,
    41, 45, 49, 55, 57, 61, 65, 66, 69, 71, 73, 77,
    81, 87, 89, 93, 97, 103, 105, 109, 113, 119,
    121, 125, 129, 135, 137, 141, 145, 151, 153, 156, 157,
    161, 169, 177, 185, 193, 199,
  ]);
  for (const level of wished) {
    const way = granting(level);
    const taps = missing(level);
    if (!taps) {
      // Only a parade that every way sends cannot be missed.
      assert.ok(level.wish.parade, `level ${level.id}: a wish with keys can be missed`);
      continue;
    }
    const { session, judge, trail } = playing(level, level.wish, taps);
    assert.equal(judge.judge(trail).state, 'missed', `level ${level.id}`);
    while (!judge.canGrant(trail)) {
      assert.ok(session.undo(), `level ${level.id}: a step back`);
      trail.length = session.taps + 1;
    }
    assert.equal(judge.judge(trail).state, 'open', `level ${level.id}`);
    assert.deepEqual(session.trail, trail, 'the session keeps the same trail');
    const again = playing(level, level.wish, way);
    assert.equal(again.judge.judge(again.trail).state, 'granted', `level ${level.id}`);
  }
});

test('the toy of a wish is in the game, and few guesses bring it home', () => {
  for (const level of LEVELS.filter((one) => one.wish?.toy !== undefined)) {
    assert.ok(level.toys[level.wish.toy], `level ${level.id}`);
    assert.ok(level.wish.keys === 3 || level.wish.keys === 4, `level ${level.id}: three or four keys`);
  }
});
