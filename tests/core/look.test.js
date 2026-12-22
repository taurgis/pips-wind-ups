/** What a finger shows is what the tap then does, as far as the first drive. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cellsOf, compile, play } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { wakesAll } from '../../src/core/toys.js';
import { LEVELS } from '../../src/levels/index.js';
import { draftLevels, mat, reference } from './reference.mjs';

/** Look at every toy in every position of one solution, and compare with the rules. */
function checkSolution(level, seen) {
  const compiled = compile(level);
  const session = createSession(level);
  for (;;) {
    level.toys.forEach((_, i) => {
      const where = `level ${level.id}, toy ${i}, gone ${session.position.gone}`;
      const view = session.look(i);
      const outcome = play(compiled, session.position, i);
      seen[outcome.type] += 1;
      if (outcome.type === 'ignored') {
        assert.equal(view, null, where);
      } else if (outcome.type === 'asleep') {
        assert.deepEqual([view.roads, view.tiles], [[], outcome.tiles], where);
        assert.equal(view.marks[0].toy, i, where);
      } else {
        assert.equal(view.roads[0].toy, i, where);
        assert.deepEqual(view.tiles, [], where);
        for (const road of view.roads) {
          if (!road.stop) continue;
          const there = road.by >= 0 ? cellsOf(level.toys[road.by]) : [level.jacks[road.jack].at];
          assert.ok(there.some((cell) => cell.join() === road.stop.join()), `${where}: something stands on the stop`);
        }
        if (outcome.type === 'blocked') {
          const road = view.roads.find((each) => each.toy === outcome.toy);
          assert.deepEqual([road.path, road.by, road.jack], [outcome.path, outcome.by, outcome.jack], where);
          assert.ok(road.stop, where);
          assert.deepEqual(view.marks, [], where);
        } else {
          checkDrive(level, view, outcome, where);
        }
      }
    });
    if (session.solved) return;
    session.tap(session.hint());
  }
}

function checkDrive(level, view, outcome, where) {
  const { drivers } = outcome.steps[0];
  for (const driver of drivers) {
    const road = view.roads.find((each) => each.toy === driver.toy && !each.sleeper);
    assert.deepEqual([road.path, road.exit, road.stop], [driver.path, driver.exit, undefined], where);
  }
  const wakes = new Map();
  for (const { toy, effect } of drivers.flatMap((driver) => driver.wakes)) {
    if (wakes.get(toy) !== 'awake') wakes.set(toy, effect);
  }
  assert.deepEqual(new Map(view.marks.map(({ toy, effect }) => [toy, effect])), wakes, where);

  const clock = drivers.some(({ toy }) => wakesAll(level.toys[toy].kind));
  const awake = [...wakes].filter(([, effect]) => effect === 'awake').map(([toy]) => toy);
  const sleepers = view.roads.filter((road) => road.sleeper);
  assert.deepEqual(sleepers.map((road) => road.toy), clock ? [] : awake, where);
  const driven = new Set(outcome.steps.flatMap((step) => (step.kind === 'drive' ? step.drivers.map((d) => d.toy) : [])));
  for (const road of sleepers) {
    // A clear road drives it; a taken one may still be freed by a later toy.
    if (!road.stop) assert.ok(driven.has(road.toy), `${where}: sleeper ${road.toy} leaves`);
  }
}

test('a look matches the first drive of the tap, in every position of a solution, levels and drafts', () => {
  const seen = { ignored: 0, asleep: 0, blocked: 0, drive: 0 };
  for (const level of [...LEVELS, ...draftLevels()]) checkSolution(level, seen);
  assert.ok(Object.values(seen).every((count) => count > 100), JSON.stringify(seen));
});

test('a look changes nothing', () => {
  const session = createSession(reference('draft-7'));
  const before = { ...session.position };
  session.level.toys.forEach((_, i) => session.look(i));
  assert.deepEqual(session.position, before);
  assert.equal(session.taps, 0);
});

test('a deep sleeper under the finger shows whether one pass wakes it', () => {
  const session = createSession(mat(3, 3, ['robot', 0, 0, 'R'], ['mouse', 1, 1, 'D', { sleep: 2 }]));
  assert.deepEqual(session.look(1).marks, [{ toy: 1, effect: 'cap' }]);
  assert.deepEqual(session.look(0).marks, [{ toy: 1, effect: 'cap' }], 'and so does the toy that would pass');
  assert.equal(session.look(0).roads.length, 1, 'a cap is not a wake: no road of its own');
});

test('friends show both roads, also when only the friend is stopped', () => {
  const session = createSession(mat(3, 3, ['robot', 0, 0, 'L', { pair: 1 }], ['mouse', 0, 2, 'R', { pair: 0 }], ['duck', 2, 2, 'D']));
  const { roads } = session.look(0);
  assert.deepEqual(roads.map((road) => [road.toy, road.stop]), [[0, undefined], [1, [2, 2]]]);
});
