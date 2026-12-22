/** What Pip can ask about (docs/fun-plan.md, F2b). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { compile, move, START } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { LEVELS } from '../../src/levels/index.js';
import { draftLevels, reference } from './reference.mjs';

/** The sleepers and lulled toys that are still on the mat, as a mask. */
const asleepIn = (compiled, position) => (compiled.sleepers | position.lulled) & ~position.gone;

/** Every solvable position of a level: the taps to it, and whether a tap from it leads to a dead end. */
function positions(level) {
  const compiled = compile(level);
  const solver = createSolver(compiled);
  const seen = new Set();
  const list = [];
  const walk = (position, taps) => {
    const key = [position.gone, position.stirred, position.lulled, position.beat].join();
    if (seen.has(key) || position.gone === compiled.all) return;
    seen.add(key);
    let wrong = false;
    const on = [];
    for (let i = 0; i < level.toys.length; i++) {
      const next = move(compiled, position, i);
      if (!next) continue;
      if (solver.isSolvable(next)) on.push([next, [...taps, i]]);
      else wrong = true;
    }
    list.push({ taps, wrong });
    for (const [next, to] of on) walk(next, to);
  };
  walk({ ...START }, []);
  return { compiled, list };
}

function sessionAfter(level, taps) {
  const session = createSession(level);
  for (const toy of taps) session.tap(toy);
  return session;
}

/** The first of the sleepers of now that leaves when the hints are followed, read apart from core/help.js. */
function firstAway(level, taps) {
  const session = sessionAfter(level, taps);
  const asleep = asleepIn(compile(level), session.position);
  while (!session.solved) {
    const outcome = session.tap(session.hint());
    for (const step of outcome.steps) {
      const driver = step.kind === 'drive' && step.drivers.find(({ toy }) => (asleep >> toy) & 1);
      if (driver) return driver.toy;
    }
  }
  return -1;
}

test('in every position with a wrong choice and somebody asleep (always, in levels 1 to 40), there is a sleeper to ask about', () => {
  let asked = 0;
  for (const level of LEVELS) {
    const { compiled, list } = positions(level);
    for (const { taps, wrong } of list) {
      if (!wrong) continue;
      const session = sessionAfter(level, taps);
      // With the later toys a choice can be wrong while nobody sleeps: nothing to ask about then.
      if (level.id > 40 && !asleepIn(compiled, session.position)) continue;
      asked += 1;
      const facts = session.help();
      assert.ok(facts, `level ${level.id} after ${taps}: nothing to ask`);
      assert.ok((asleepIn(compiled, session.position) >> facts.sleeper) & 1, `level ${level.id}: toy ${facts.sleeper} does not sleep`);
    }
  }
  assert.ok(asked > 100, `${asked} positions`);
});

test('the sleeper is the first that the way out sends off, and the two looks show it', () => {
  const met = { blocked: 0, free: 0, lulled: 0, box: 0 };
  for (const level of [...LEVELS, ...draftLevels()]) {
    const compiled = compile(level);
    const taps = [];
    const session = createSession(level);
    while (!session.solved) {
      const facts = session.help();
      if (facts) {
        const { sleeper, by, jack, wake, way } = facts;
        const where = `level ${level.id} after ${taps}`;
        assert.equal(sleeper, firstAway(level, taps), where);
        assert.deepEqual(wake, session.look(sleeper), `${where}: the first look is the finger’s`);
        assert.equal(way.roads.length, 1);
        assert.equal(way.roads[0].toy, sleeper);
        assert.equal(way.roads[0].sleeper, true);
        assert.equal(way.roads[0].by, by);
        assert.equal(way.roads[0].jack, jack);
        const blocked = by >= 0 || jack !== undefined;
        assert.equal(Boolean(way.roads[0].stop), blocked, `${where}: something in the way has a stop`);
        assert.deepEqual(way.tiles, []);
        met[blocked ? 'blocked' : 'free'] += 1;
        if (jack !== undefined) met.box += 1;
        if ((session.position.lulled >> sleeper) & 1 && !((compiled.sleepers >> sleeper) & 1)) met.lulled += 1;
      }
      taps.push(session.hint());
      session.tap(taps.at(-1));
    }
  }
  for (const [what, count] of Object.entries(met)) assert.ok(count > 0, `never met: ${what}`);
});

test('nothing to ask without a sleeper, in a dead end or on a solved mat', () => {
  assert.equal(createSession(reference('draft-1')).help(), null);
  const session = createSession(reference('draft-7'));
  session.tap(2);
  assert.ok(session.help());
  session.tap(0);
  assert.equal(session.stuck, true);
  assert.equal(session.help(), null);
  session.undo();
  while (!session.solved) session.tap(session.hint());
  assert.equal(session.help(), null);
});
