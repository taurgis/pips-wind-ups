import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { mat, reference } from './reference.mjs';

const START = { gone: 0, stirred: 0 };
const solverFor = (level) => createSolver(compile(level));

test('the hint keeps the level solvable and prefers to take a sleeper along', () => {
  // Draft 4: tap 0 is safe, taps 1 and 2 also take the sleeper along.
  assert.equal(solverFor(reference('draft-4')).hint(START), 1);
  // Draft 7: the train (toy 0) can go first, but that wastes the only wake-up.
  const solver = solverFor(reference('draft-7'));
  assert.notEqual(solver.hint(START), 0);
  assert.equal(solver.isSolvable({ gone: 0b1, stirred: 0 }), false);
  assert.equal(solver.hint({ gone: 0b1, stirred: 0 }), null);
});

test('the hint prefers a first nightcap to a tap that changes nothing else', () => {
  const solver = solverFor(mat(5, 4, ['robot', 4, 3, 'R'], ['robot', 0, 0, 'R'], ['robot', 0, 2, 'R'], ['mouse', 2, 1, 'D', { sleep: 2 }]));
  assert.equal(solver.hint(START), 1);
});

test('a level that cannot be solved says so', () => {
  const solver = solverFor(mat(4, 4, ['robot', 0, 0, 'R'], ['mouse', 3, 3, 'D', { sleep: 1 }]));
  assert.equal(solver.isSolvable(START), false);
  const stats = solver.analyse();
  assert.equal(stats.solvable, false);
  assert.equal(stats.randomWin, 0);
  assert.equal(stats.minTaps, Infinity);
});

/** The most positions a level can have: 16 toys on the largest mat that never block each other. */
function fullest(extra = () => ({})) {
  const edge = [];
  for (let r = 0; r < 7; r++) edge.push(['robot', 0, r, 'L', extra(edge.length)], ['robot', 4, r, 'R', extra(edge.length + 1)]);
  return mat(5, 7, ...edge, ['robot', 2, 0, 'U'], ['robot', 2, 6, 'D']);
}

/**
 * `move` reads `events` once for every tap that drives, so a getter counts the
 * solver's work. It gives up past the limit: a solver that forgets the positions
 * it has seen would otherwise run for hours.
 */
function counted(level, limit) {
  const compiled = compile(level);
  const { events } = compiled;
  const work = { moves: 0 };
  Object.defineProperty(compiled, 'events', {
    get() {
      work.moves += 1;
      assert.ok(work.moves <= limit, `more than ${limit} moves`);
      return events;
    },
  });
  return { work, solver: createSolver(compiled) };
}

test('the fullest level is solved by trying every position once', () => {
  const cases = {
    'sixteen toys that can all go': fullest(),
    'sixteen toys, one of them asleep': fullest((i) => (i === 13 ? { sleep: 1 } : {})),
  };
  // Every set of 16 toys, and from each the taps on the toys that still stand: half of them on average.
  const everyPositionOnce = 16 * 2 ** 15;
  const forTheHint = 1000;
  for (const [name, level] of Object.entries(cases)) {
    const { work, solver } = counted(level, everyPositionOnce + forTheHint);
    const started = performance.now();
    solver.analyse();
    solver.hint(START);
    const time = performance.now() - started;
    assert.ok(work.moves > 2 ** 16, `${name}: only ${work.moves} moves, so the count misses some`);
    // About 60 ms. The wide limit only notices a move that became many times
    // slower; shared CI machines vary too much for any (docs/architecture.md section 5).
    if (!process.env.CI) assert.ok(time < 1000, `${name}: ${time.toFixed(0)} ms`);
  }
  assert.equal(solverFor(fullest()).analyse().states, 2 ** 16 - 1);
});
