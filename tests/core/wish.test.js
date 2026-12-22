/** A wish from Pip: when it is open, granted and missed, and what stepping back has to reach. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { createWish } from '../../src/core/wish.js';
import { levelById } from '../../src/levels/index.js';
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
