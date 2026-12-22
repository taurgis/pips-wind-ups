/** What Pip says of a mat a child made, on 1,000 mats without a plan and on the fullest ones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { rnd } from '../../docs/reference/level-variety/search.mjs';
import { cleanMat, MAT_SIZES, MAT_TURNS, turnsOf, withToy } from '../../src/core/mats.js';
import { advise } from '../../src/core/repair.js';
import { cellsOf, compile, START } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';

const R = rnd(11);
const int = (from, to) => from + Math.floor(R() * (to - from + 1));

const solvable = (mat) => createSolver(compile(mat)).isSolvable(START);
const robot = (at, dir, more = {}) => ({ kind: 'robot', at, dir, ...more });
const mat = (...toys) => ({ cols: 4, rows: 5, toys });

/** Toys put down without a plan; `sleepers` of them asleep. */
function scatter([cols, rows], count, sleepers) {
  const taken = new Set();
  const toys = [];
  while (toys.length < count) {
    const kind = ['robot', 'mouse', 'train'][R() < 0.25 ? 2 : int(0, 1)];
    const toy = { kind, at: [int(0, cols - 1), int(0, rows - 1)], dir: MAT_TURNS[int(0, 3)] };
    const cells = cellsOf(toy);
    if (cells.some(([c, r]) => c < 0 || r < 0 || c >= cols || r >= rows || taken.has(`${c},${r}`))) continue;
    cells.forEach((cell) => taken.add(cell.join()));
    toys.push(toy);
  }
  for (let i = 0; i < sleepers; i++) toys[i].sleep = 1;
  return { cols, rows, toys };
}

/** Do what Pip says, until he says it works or has nothing to say. */
function follow(start) {
  let at = start;
  const steps = [];
  for (let step = 0; step <= start.toys.length; step++) {
    const advice = advise(at);
    if (advice === null || advice.ok) return { end: at, advice, steps };
    if ('remove' in advice) {
      assert.ok(at.toys[advice.remove], 'a toy that is there');
      at = { ...at, toys: at.toys.filter((_, i) => i !== advice.remove) };
    } else {
      const { turn, at: rear, dir } = advice;
      // A child can get there by tapping that toy.
      const way = turnsOf(at, turn).find((toy) => toy.dir === dir && toy.at.join() === rear.join());
      assert.ok(way, 'turning reaches what is advised');
      at = withToy(at, turn, way);
    }
    steps.push(advice);
    assert.ok(cleanMat(at) || !at.toys.length, 'still a mat');
  }
  return assert.fail('the advice does not end');
}

test('an empty mat gives no advice, and a mat that works is left alone', () => {
  assert.equal(advise(mat()), null);
  assert.deepEqual(advise(mat(robot([0, 0], 'U'))), { ok: true });
});

test('turning comes first', () => {
  // Two robots that face each other: turning either is enough, and the last one put down is asked.
  const facing = mat(robot([0, 0], 'R'), robot([1, 0], 'L'));
  const advice = advise(facing);
  assert.equal(advice.turn, 1);
  assert.ok(solvable(withToy(facing, 1, robot(advice.at, advice.dir))));
});

test('a sleeper that no turn can help is taken away', () => {
  // Alone in a corner with a toy that drives away from it, whichever way either faces.
  const far = { cols: 5, rows: 6, toys: [robot([0, 0], 'U', { sleep: 1 }), robot([4, 5], 'D')] };
  assert.deepEqual(advise(far), { remove: 0 });
});

test('a mat on which everyone sleeps is taken apart', () => {
  const { end, advice, steps } = follow(mat(robot([0, 0], 'U', { sleep: 1 }), robot([2, 2], 'U', { sleep: 1 })));
  assert.equal(advice, null);
  assert.equal(end.toys.length, 0);
  assert.equal(steps.length, 2);
});

test('1,000 mats that cannot be solved get advice, and following it ends in one that can', () => {
  let done = 0;
  const said = { turn: 0, remove: 0 };
  while (done < 1000) {
    const size = MAT_SIZES[int(0, 1)];
    const count = int(2, 10);
    const start = scatter(size, count, int(0, Math.min(3, count - 1)));
    if (solvable(start)) continue;
    done += 1;
    const { end, advice, steps } = follow(start);
    assert.ok(steps.length, JSON.stringify(start));
    said['remove' in steps[0] ? 'remove' : 'turn'] += 1;
    assert.deepEqual(advice, { ok: true }, JSON.stringify(start));
    assert.ok(end.toys.length && solvable(end));
  }
  assert.ok(said.turn > said.remove && said.remove > 0, JSON.stringify(said));
});

test('advice for the fullest mat takes under 50 ms', () => {
  const full = Array.from({ length: 300 }, () => scatter(MAT_SIZES[1], 10, 3));
  // The best of three, so that a pause of a busy machine does not count.
  const slowest = Math.max(...full.map((start) => Math.min(...[0, 1, 2].map(() => {
    const before = performance.now();
    advise(start);
    return performance.now() - before;
  }))));
  assert.ok(slowest < 50, `${slowest.toFixed(1)} ms`);
});
