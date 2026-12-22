/** Frog, alarm clock, music box, jack-in-the-box and shaped mats: docs/research/level-variety.md section 5. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, play, START } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { createSession } from '../../src/core/session.js';
import { mat, toys } from './reference.mjs';

const driversOf = (outcome) => outcome.steps.flatMap((step) => (step.kind === 'drive' ? step.drivers : []));
const wakesOf = (outcome) => driversOf(outcome).flatMap((driver) => driver.wakes);
const gone = (outcome) => toys(outcome.after.gone);
/** The position after these taps, each of which has to drive. */
function after(compiled, ...taps) {
  return taps.reduce((position, i) => {
    const outcome = play(compiled, position, i);
    assert.equal(outcome.type, 'drive', `tap on toy ${i}`);
    return outcome.after;
  }, START);
}
const problemsOf = (level) => compile(level).problems.join('; ');

test('a frog jumps over what stands between, and lands on every second tile', () => {
  const compiled = compile(mat(5, 3, ['frog', 0, 1, 'R'], ['robot', 1, 1, 'U'], ['robot', 3, 1, 'D']));
  const [driver] = driversOf(play(compiled, START, 0));
  assert.deepEqual(driver.path, [{ cell: [2, 1], dir: 'R', hop: true }, { cell: [4, 1], dir: 'R', hop: true }]);
  assert.equal(driver.exit, 'R');
});

test('a toy where a frog would land is in the way', () => {
  const compiled = compile(mat(5, 3, ['frog', 0, 1, 'R'], ['robot', 4, 1, 'U']));
  assert.deepEqual(play(compiled, START, 0),
    { type: 'blocked', toy: 0, by: 1, path: [{ cell: [2, 1], dir: 'R', hop: true }] });
});

test('a frog wakes beside its own tile and where it lands, not beside what it skips', () => {
  // Toy 1 sleeps beside the skipped tile 1,1; toy 2 beside the landing tile 2,1.
  const compiled = compile(mat(5, 3, ['frog', 0, 1, 'R'], ['mouse', 1, 0, 'U', { sleep: 1 }], ['mouse', 2, 2, 'D', { sleep: 1 }]));
  assert.deepEqual(wakesOf(play(compiled, START, 0)), [{ toy: 2, at: 0, effect: 'awake' }]);
  const asleep = compile(mat(5, 3, ['frog', 0, 1, 'R', { sleep: 1 }], ['robot', 0, 2, 'R']));
  assert.deepEqual(gone(play(asleep, START, 1)), [0, 1]);
});

test('a plate turns a frog that lands on it, and does nothing when it is skipped', () => {
  const level = mat(5, 5, ['frog', 0, 2, 'R']);
  const turned = compile({ ...level, plates: [{ at: [2, 2], dir: 'U' }] });
  assert.deepEqual(turned.lanes[0], [{ cell: [2, 2], dir: 'U', hop: true }, { cell: [2, 0], dir: 'U', hop: true }]);
  const skipped = compile({ ...level, plates: [{ at: [1, 2], dir: 'U' }] });
  assert.deepEqual(skipped.lanes[0].map(({ cell }) => cell), [[2, 2], [4, 2]]);
});

test('an alarm clock wakes every sleeper as it leaves, and knocks off one cap', () => {
  // The deep sleeper also stands beside the road of the clock: that is still one cap.
  const compiled = compile(mat(5, 5,
    ['clock', 0, 0, 'R'], ['mouse', 4, 4, 'R', { sleep: 1 }], ['mouse', 2, 1, 'R', { sleep: 2 }]));
  const outcome = play(compiled, START, 0);
  assert.deepEqual(wakesOf(outcome), [{ toy: 1, at: -1, effect: 'awake' }, { toy: 2, at: -1, effect: 'cap' }]);
  assert.deepEqual(gone(outcome), [0, 1]);
  assert.equal(outcome.after.stirred, 0b100);
});

/** The music box drives past toys 1 and 2. Toy 3 passes only toy 1, and toy 2 stands in the road of toy 1. */
const SONG = mat(5, 4,
  ['music', 0, 0, 'R'], ['robot', 1, 1, 'R'], ['robot', 3, 1, 'D'], ['robot', 2, 2, 'L']);

test('the music box wakes nobody and puts the toys it passes to sleep', () => {
  const compiled = compile(SONG);
  const outcome = play(compiled, START, 0);
  assert.deepEqual(wakesOf(outcome), [{ toy: 1, at: 0, effect: 'lull' }, { toy: 2, at: 2, effect: 'lull' }]);
  assert.deepEqual(gone(outcome), [0]);
  assert.equal(outcome.after.lulled, 0b0110);
  assert.equal(play(compiled, outcome.after, 1).type, 'asleep');
  // Nobody passes toy 2 any more: a dead end that the song made.
  assert.equal(createSolver(compiled).isSolvable(outcome.after), false);
});

test('a toy put to sleep is an ordinary sleeper: it wakes, and dozes again when it cannot leave', () => {
  const compiled = compile(SONG);
  const lulled = after(compiled, 0);
  const outcome = play(compiled, lulled, 3);
  assert.deepEqual(wakesOf(outcome), [{ toy: 1, at: 0, effect: 'awake' }]);
  // Toy 1 is blocked by toy 2, which still sleeps: it stays lulled.
  assert.deepEqual(outcome.steps[1], { kind: 'doze', toy: 1, by: 2, path: [{ cell: [2, 1], dir: 'R' }] });
  assert.deepEqual(outcome.after, { gone: 0b1001, stirred: 0, lulled: 0b0110, beat: 0 });

  // With the road free it leaves, and is no longer lulled.
  const open = compile(mat(5, 4, ['music', 0, 0, 'R'], ['robot', 1, 1, 'R'], ['robot', 0, 2, 'R']));
  assert.deepEqual(after(open, 0, 2), { gone: 0b111, stirred: 0, lulled: 0, beat: 0 });
});

test('the music box leaves sleepers as they are, and a clock it lulled still rings', () => {
  const compiled = compile(mat(5, 5,
    ['music', 0, 0, 'R'], ['clock', 2, 1, 'D'], ['mouse', 4, 4, 'R', { sleep: 1 }], ['robot', 0, 2, 'R'],
    ['mouse', 3, 1, 'D', { sleep: 1 }]));
  const lulled = after(compiled, 0);
  assert.equal(lulled.lulled, 0b00010);
  const outcome = play(compiled, lulled, 3);
  assert.deepEqual(outcome.steps.map((step) => step.drivers?.[0].toy), [3, 1, 4, 2]);
  assert.equal(outcome.solved, true);
});

/** A box on 2,1, up, across the road of the mouse. */
const BOXED = { ...mat(4, 4, ['mouse', 0, 1, 'R'], ['robot', 0, 3, 'R']), jacks: [{ at: [2, 1], up: true }] };

test('a box that is up closes the road, and all boxes change after a tap that drives', () => {
  const compiled = compile({ ...BOXED, jacks: [...BOXED.jacks, { at: [3, 0], up: false }] });
  const bump = { type: 'blocked', toy: 0, by: -1, jack: 0, path: [{ cell: [1, 1], dir: 'R' }] };
  assert.deepEqual(play(compiled, START, 0), bump);
  const outcome = play(compiled, START, 1);
  assert.equal(outcome.beat, true);
  assert.equal(outcome.after.beat, 1);
  const next = play(compiled, outcome.after, 0);
  assert.equal(next.type, 'drive');
  assert.equal(next.after.beat, 0);
  assert.equal(next.solved, true, 'the boxes stay on the mat');
});

test('a level without boxes never changes its beat', () => {
  const outcome = play(compile(mat(4, 4, ['robot', 0, 0, 'R'])), START, 0);
  assert.equal('beat' in outcome, false);
  assert.equal(outcome.after.beat, 0);
});

test('the boxes wait until the whole chain has ended, and a toy can doze off against one', () => {
  const level = { ...mat(5, 4, ['robot', 0, 0, 'R'], ['mouse', 1, 1, 'R', { sleep: 1 }]), jacks: [{ at: [3, 1], up: true }] };
  const outcome = play(compile(level), START, 0);
  assert.deepEqual(outcome.steps[1], { kind: 'doze', toy: 1, by: -1, jack: 0, path: [{ cell: [2, 1], dir: 'R' }] });
  assert.equal(outcome.after.beat, 1);
});

test('with a box, the last toy can stand awake before a closed road', () => {
  const session = createSession(BOXED);
  assert.deepEqual(session.canGo(), [1]);
  session.tap(1);
  assert.deepEqual(session.canGo(), [0]);
  // The other way round: the box is down at the start and up after one tap.
  const trap = createSession({ ...BOXED, jacks: [{ at: [2, 1], up: false }] });
  assert.equal(trap.tap(1).stuck, true);
  assert.deepEqual(trap.canGo(), []);
  trap.undo();
  trap.tap(0);
  assert.equal(trap.stuck, false);
});

test('on a shaped mat a road ends at the first missing tile, and nothing is beside it', () => {
  const level = { ...mat(5, 3, ['robot', 0, 1, 'R'], ['robot', 3, 1, 'D'], ['mouse', 3, 0, 'L', { sleep: 1 }]), holes: [[2, 1]] };
  const compiled = compile(level);
  const outcome = play(compiled, START, 0);
  assert.deepEqual(driversOf(outcome)[0].path, [{ cell: [1, 1], dir: 'R' }]);
  assert.deepEqual(wakesOf(outcome), []);
  assert.deepEqual(play(compiled, START, 2).tiles, [[4, 0], [2, 0], [3, 1]]);
  const frog = compile({ ...mat(5, 3, ['frog', 0, 1, 'R'], ['robot', 4, 1, 'D']), holes: [[2, 1]] });
  assert.deepEqual(frog.lanes[0], [], 'a frog that would land on a missing tile is off the mat');
});

test('the new things that may not be in a level are reported', () => {
  const box = (...list) => ({ ...mat(4, 4, ...list), jacks: [{ at: [2, 2], up: false }] });
  assert.match(problemsOf(box(['robot', 2, 2, 'R'])), /parked on a box/);
  assert.match(problemsOf({ ...box(['robot', 0, 0, 'R']), plates: [{ at: [2, 2], dir: 'U' }] }), /plate and a box/);
  assert.match(problemsOf({ ...box(['robot', 0, 0, 'R']), holes: [[2, 2]] }), /box is off the mat/);
  assert.match(problemsOf({ ...box(['robot', 0, 0, 'R']), jacks: [{ at: [2, 2] }] }), /box has up/);
  assert.match(problemsOf({ ...mat(4, 4, ['robot', 0, 0, 'R']), holes: [[0, 0]] }), /toy 0 is off the mat/);
  assert.match(problemsOf({ ...mat(4, 4, ['robot', 0, 0, 'R']), holes: [[4, 0]] }), /missing tile is off the mat/);
  for (const [kind, name] of [['clock', 'alarm clock'], ['music', 'music box']]) {
    assert.match(problemsOf(mat(4, 4, [kind, 0, 0, 'R'], [kind, 0, 2, 'R'])), new RegExp(`more than one ${name}`));
    assert.match(problemsOf(mat(4, 4, [kind, 0, 0, 'R', { sleep: 1 }])), /asleep/);
    assert.match(problemsOf(mat(4, 4, [kind, 0, 0, 'R', { pair: 1 }], ['robot', 0, 1, 'R', { pair: 0 }])), /a friend/);
  }
  const friends = mat(5, 4, ['music', 0, 0, 'R'], ['robot', 2, 1, 'D', { pair: 2 }], ['robot', 2, 2, 'D', { pair: 1 }]);
  assert.match(problemsOf(friends), /friend 1 stands next to the road of the music box/);
});

test('the solver keeps positions apart that differ only in who is lulled or in the beat', () => {
  // Nobody passes toy 1 after the music box has put it to sleep.
  const compiled = compile(mat(5, 4, ['music', 0, 0, 'R'], ['robot', 1, 1, 'D'], ['robot', 3, 3, 'R']));
  const solver = createSolver(compiled);
  const awake = { ...START, gone: 0b001 };
  assert.equal(solver.isSolvable(awake), true);
  assert.equal(solver.isSolvable({ ...awake, lulled: 0b010 }), false);
  // The box is up before the mouse, and only the robot can change it.
  const boxed = createSolver(compile(BOXED));
  const left = { ...START, gone: 0b10 };
  assert.equal(boxed.isSolvable(left), false);
  assert.equal(boxed.isSolvable({ ...left, beat: 1 }), true);
});
