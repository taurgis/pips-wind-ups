/** The rules of docs/design.md section 3. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, move, play, road } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { compile as refCompile, play as refPlay } from '../../docs/reference/rules.mjs';
import { randomFrom } from '../../tools/levels/find.mjs';
import { REFERENCE, mat, sampleLevels, toys } from './reference.mjs';

const START = { gone: 0, stirred: 0 };
/** A road that runs right along `row`, over these columns. */
const rightwards = (row, ...cols) => cols.map((c) => ({ cell: [c, row], dir: 'R' }));
const driversOf = (outcome) => outcome.steps.flatMap((step) => (step.kind === 'drive' ? step.drivers : []));

for (const level of REFERENCE) {
  test(`${level.name} gives the expected answers`, () => {
    const compiled = compile(level);
    assert.deepEqual(compiled.problems, []);
    const solver = createSolver(compiled);
    const stats = solver.analyse();
    assert.equal(stats.solvable, true);
    assert.equal(Number(stats.randomWin.toFixed(4)), level.expect.randomWin);
    assert.equal(stats.minTaps, level.expect.minTaps);
    assert.equal(stats.longestChain, level.expect.longestChain);

    const first = level.toys.map((_, tap) => ({ tap, outcome: play(compiled, START, tap) }))
      .filter(({ outcome }) => outcome.type === 'drive');
    assert.deepEqual(first.map(({ tap, outcome }) => ({
      tap,
      drives: driversOf(outcome).map((driver) => driver.toy).sort((a, b) => a - b),
      dozed: outcome.steps.filter((step) => step.kind === 'doze').map((step) => step.toy).sort((a, b) => a - b),
      stirred: toys(outcome.after.stirred),
      solvable: solver.isSolvable(outcome.after),
    })), level.expect.firstTaps.map((tap) => ({ ...tap, drives: [...tap.drives].sort((a, b) => a - b) })));

    let position = START;
    for (const tap of level.expect.solution) position = play(compiled, position, tap).after;
    assert.equal(position.gone, compiled.all);
  });
}

test('the port and the reference agree on every tap of many random games', () => {
  const random = randomFrom(11);
  let taps = 0;
  for (const level of sampleLevels(8)) {
    const compiled = compile(level);
    const original = refCompile(level);
    for (let game = 0; game < 10; game++) {
      let gone = 0;
      let stirred = 0;
      for (let turn = 0; turn < 60; turn++) {
        const i = Math.floor(random() * level.toys.length);
        const expected = refPlay(original, gone, stirred, i);
        const quick = move(compiled, gone, stirred, i);
        const steps = [];
        const told = move(compiled, gone, stirred, i, steps);
        if (!expected) {
          assert.equal(quick, null);
          continue;
        }
        const masks = { gone: expected.gone, stirred: expected.stirred, dozed: expected.dozed };
        assert.deepEqual(quick, masks);
        assert.deepEqual(told, masks);
        const drove = steps.flatMap((step) => step.drivers ?? []).map((driver) => driver.toy);
        assert.deepEqual([...drove].sort((a, b) => a - b), [...expected.drives].sort((a, b) => a - b));
        ({ gone, stirred } = expected);
        taps++;
      }
    }
  }
  assert.ok(taps > 1000, `${taps} taps compared`);
});

test('a blocked toy tells who is in the way and how far it gets', () => {
  const compiled = compile(mat(5, 3, ['mouse', 0, 1, 'R'], ['robot', 3, 1, 'D']));
  assert.deepEqual(play(compiled, START, 0), { type: 'blocked', toy: 0, by: 1, path: rightwards(1, 1, 2) });
  assert.deepEqual(road(compiled, 0b10, 0), { by: -1, path: rightwards(1, 1, 2, 3, 4) });
});

test('a sleeper cannot be tapped and shows the tiles where a toy must pass', () => {
  const compiled = compile(mat(3, 3, ['train', 0, 0, 'R', { sleep: 1 }], ['robot', 2, 2, 'L']));
  assert.deepEqual(play(compiled, START, 0), { type: 'asleep', toy: 0, tiles: [[0, 1], [2, 0], [1, 1]] });
  assert.equal(play(compiled, { gone: 0b10, stirred: 0 }, 1).type, 'ignored');
  assert.equal(play(compiled, START, 9).type, 'ignored');
});

test('a wake-up carries the moment it happens', () => {
  // The robot starts beside the first sleeper and passes the second further on.
  const compiled = compile(mat(5, 3,
    ['robot', 0, 1, 'R'], ['mouse', 0, 0, 'L', { sleep: 1 }], ['mouse', 3, 2, 'D', { sleep: 1 }]));
  const outcome = play(compiled, START, 0);
  assert.deepEqual(outcome.steps[0].drivers[0], {
    toy: 0,
    exit: 'R',
    path: [1, 2, 3, 4].map((c) => ({ cell: [c, 1], dir: 'R' })),
    wakes: [{ toy: 1, at: -1, effect: 'awake' }, { toy: 2, at: 2, effect: 'awake' }],
  });
  assert.deepEqual(outcome.steps.map((step) => step.drivers[0].toy), [0, 1, 2]);
  assert.equal(outcome.solved, true);
});

test('a woken sleeper with a blocked road dozes off again', () => {
  const compiled = compile(mat(4, 3, ['robot', 0, 2, 'R'], ['mouse', 1, 1, 'R', { sleep: 1 }], ['mouse', 3, 1, 'R']));
  const outcome = play(compiled, START, 0);
  assert.deepEqual(outcome.steps[1], { kind: 'doze', toy: 1, by: 2, path: rightwards(1, 2) });
  assert.deepEqual(outcome.after, { gone: 0b001, stirred: 0 });
});

test('a deep sleeper loses a cap first and wakes the second time', () => {
  const compiled = compile(mat(5, 3, ['robot', 0, 0, 'R'], ['robot', 0, 2, 'R'], ['mouse', 2, 1, 'D', { sleep: 2 }]));
  const first = play(compiled, START, 0);
  assert.deepEqual(first.steps[0].drivers[0].wakes, [{ toy: 2, at: 1, effect: 'cap' }]);
  assert.deepEqual(first.after, { gone: 0b001, stirred: 0b100 });
  const second = play(compiled, first.after, 1);
  assert.deepEqual(second.steps[0].drivers[0].wakes, [{ toy: 2, at: 1, effect: 'awake' }]);
  assert.deepEqual(second.after, { gone: 0b111, stirred: 0 });
});

test('friends drive together, and count as two passes for a deep sleeper', () => {
  const compiled = compile(mat(5, 3,
    ['robot', 0, 0, 'R', { pair: 1 }], ['robot', 0, 1, 'D', { pair: 0 }], ['mouse', 1, 1, 'R', { sleep: 2 }]));
  const outcome = play(compiled, START, 1);
  assert.deepEqual(outcome.steps[0].drivers.map((driver) => driver.toy), [1, 0]);
  assert.deepEqual(outcome.steps[0].drivers.map((driver) => driver.wakes.map((wake) => wake.effect)), [['cap'], ['awake']]);
  assert.equal(outcome.solved, true);
});

test('neither friend goes while one road is blocked, and the blocked one bumps', () => {
  const compiled = compile(mat(5, 3,
    ['robot', 0, 0, 'R', { pair: 1 }], ['robot', 0, 1, 'R', { pair: 0 }], ['mouse', 3, 1, 'D']));
  const bump = { type: 'blocked', toy: 1, by: 2, path: rightwards(1, 1, 2) };
  assert.deepEqual(play(compiled, START, 0), bump);
  assert.deepEqual(play(compiled, START, 1), bump);
});

test('a plate turns a toy, and the path says which way it leaves each cell', () => {
  const level = { ...mat(4, 4, ['robot', 0, 2, 'R']), plates: [{ at: [2, 2], dir: 'U' }] };
  const driver = play(compile(level), START, 0).steps[0].drivers[0];
  assert.deepEqual(driver.path, [
    { cell: [1, 2], dir: 'R' }, { cell: [2, 2], dir: 'U' }, { cell: [2, 1], dir: 'U' }, { cell: [2, 0], dir: 'U' },
  ]);
  assert.equal(driver.exit, 'U');
});

test('broken data is reported, not played', () => {
  const problems = (level) => compile(level).problems.join('; ');
  assert.match(problems(mat(6, 4, ['robot', 0, 0, 'R'])), /at most 5x7/);
  assert.match(problems(mat(4, 4, ['robot', 0, 0, 'N'])), /faces "N"/);
  assert.match(problems(mat(4, 4, ['robot', 4, 0, 'R'])), /off the mat/);
  assert.match(problems(mat(4, 4, ['train', 0, 0, 'R'], ['robot', 1, 0, 'D'])), /overlaps/);
  assert.match(problems(mat(4, 4, ['robot', 0, 0, 'R', { pair: 0 }])), /friend/);
  assert.match(problems({ ...mat(4, 4, ['robot', 0, 0, 'R']), plates: [{ at: [0, 0], dir: 'D' }] }), /parked on a plate/);
  assert.match(problems({ ...mat(4, 4, ['robot', 0, 0, 'R']), plates: [{ at: [2, 0], dir: 'L' }] }), /head-on/);
  const loop = [{ at: [2, 1], dir: 'D' }, { at: [2, 2], dir: 'L' }, { at: [1, 2], dir: 'U' }, { at: [1, 1], dir: 'R' }];
  assert.match(problems({ ...mat(4, 4, ['robot', 0, 1, 'R']), plates: loop }), /same cell twice/);
});

test('a path to a bump goes around the corner a plate makes, and says so', () => {
  const level = { ...mat(4, 4, ['robot', 0, 2, 'R'], ['mouse', 2, 0, 'L']), plates: [{ at: [2, 2], dir: 'U' }] };
  const compiled = compile(level);
  assert.deepEqual(play(compiled, START, 0), {
    type: 'blocked', toy: 0, by: 1, path: [{ cell: [1, 2], dir: 'R' }, { cell: [2, 2], dir: 'U' }, { cell: [2, 1], dir: 'U' }],
  });
});
