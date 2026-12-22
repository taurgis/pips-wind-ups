/**
 * Levels 11 to 40 (package C4): what each room promises. The limits of every
 * level are in `npm run levels check`; these tests hold what the numbers there
 * do not say. They describe rooms rather than single layouts, so that one level
 * can be swapped for another without touching them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, play } from '../../src/core/rules.js';
import { createSession } from '../../src/core/session.js';
import { createSolver } from '../../src/core/solver.js';
import { LEVELS, levelById } from '../../src/levels/index.js';

const statsOf = (level) => createSolver(compile(level)).analyse();
/** The first page. Later pages come back to these rooms, with tests of their own. */
const PAGE = LEVELS.slice(0, 40);
const room = (number) => PAGE.filter((level) => level.room === number);
const firstOf = (number) => (number - 1) * 8 + 1;
const driversOf = (outcome) => (outcome.steps ?? []).filter((step) => step.kind === 'drive').flatMap((step) => step.drivers);
const NEW_SHAPE = { 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' };

test('the first page is five rooms of eight levels', () => {
  assert.equal(PAGE.length, 40);
  for (let number = 1; number <= 5; number++) assert.equal(room(number).length, 8, `room ${number}`);
});

test('every level of rooms 2 to 5 shows the new shape of its room', () => {
  for (const level of PAGE.slice(10)) {
    assert.ok(level.toys.some((toy) => toy.kind === NEW_SHAPE[level.room]), `level ${level.id} has no ${NEW_SHAPE[level.room]}`);
  }
});

test('levels 11 to 40 can all be finished by following the hint', () => {
  for (const level of PAGE.slice(10)) {
    const session = createSession(level);
    for (let taps = 0; !session.solved; taps++) {
      assert.ok(taps < level.toys.length, `level ${level.id} takes too long`);
      session.tap(session.hint());
    }
  }
});

test('the bathroom is about chains: every level has one of three or more', () => {
  for (const level of room(2)) assert.ok(statsOf(level).longestChain >= 3, `level ${level.id}`);
});

test('every kitchen level has a plate that turns a toy', () => {
  for (const level of room(3)) {
    const { lanes } = compile(level);
    const turned = level.toys.filter((toy, i) => lanes[i].some(({ dir }) => dir !== toy.dir));
    assert.ok(turned.length > 0, `level ${level.id}`);
  }
});

test('every garden level has friends', () => {
  for (const level of room(4)) assert.ok(level.toys.some((toy) => toy.pair !== undefined), `level ${level.id}`);
});

test('every attic level has a deep sleeper', () => {
  for (const level of room(5)) assert.ok(level.toys.some((toy) => toy.sleep === 2), `level ${level.id}`);
});

test('the first level of the kitchen, the garden and the attic shows its idea by hand and names it', () => {
  const lines = { 3: 'play.teach.plate', 4: 'play.teach.pair', 5: 'play.teach.deep' };
  for (const number of [3, 4, 5]) {
    const level = levelById(firstOf(number));
    assert.equal(level.teach, lines[number], `level ${level.id}`);
    assert.ok(level.hand.length > 0, `level ${level.id}`);
    const session = createSession(level);
    for (const toy of level.hand) {
      assert.equal(session.tap(toy).type, 'drive', `level ${level.id}: the hand points at a toy that cannot go`);
      assert.equal(session.stuck, false);
    }
  }
});

test('level 17: the hand drives a toy over a plate', () => {
  const level = levelById(17);
  const [toy] = level.hand;
  const [driver] = driversOf(createSession(level).tap(toy));
  assert.notEqual(driver.exit, level.toys[toy].dir);
});

test('level 25: the hand shows that friends leave together', () => {
  const level = levelById(25);
  const [toy] = level.hand;
  const drivers = driversOf(createSession(level).tap(toy));
  assert.deepEqual(drivers.map((driver) => driver.toy), [toy, level.toys[toy].pair]);
});

test('level 33: the hand knocks off the first cap, then wakes the deep sleeper', () => {
  const level = levelById(33);
  const deep = level.toys.findIndex((toy) => toy.sleep === 2);
  const [first, second] = level.hand;
  const session = createSession(level);
  const effect = (outcome) => driversOf(outcome).flatMap((driver) => driver.wakes).find((wake) => wake.toy === deep)?.effect;
  assert.equal(effect(session.tap(first)), 'cap');
  const outcome = session.tap(second);
  assert.equal(effect(outcome), 'awake');
  assert.ok(driversOf(outcome).some((driver) => driver.toy === deep), 'it drives off');
});

test('a level that can go wrong has a sleeper that can doze off', () => {
  for (const level of PAGE.slice(10).filter((one) => statsOf(one).randomWin < 1)) {
    const compiled = compile(level);
    const solver = createSolver(compiled);
    // Walk until the first dead end: it has to be one the child can see happen.
    const seen = new Set();
    const queue = [{ gone: 0, stirred: 0 }];
    let found = null;
    for (let at = 0; at < queue.length && !found; at++) {
      for (let toy = 0; toy < level.toys.length && !found; toy++) {
        const outcome = play(compiled, queue[at], toy);
        if (outcome.type !== 'drive') continue;
        const key = `${outcome.after.gone}.${outcome.after.stirred}`;
        if (!solver.isSolvable(outcome.after)) found = outcome;
        else if (!seen.has(key)) {
          seen.add(key);
          queue.push(outcome.after);
        }
      }
    }
    assert.ok(found?.steps.some((step) => step.kind === 'doze'), `level ${level.id}`);
  }
});

test('the last level of every room after the first is a treat with a long chain', () => {
  for (let number = 2; number <= 5; number++) {
    assert.ok(statsOf(levelById(number * 8)).longestChain >= 5, `level ${number * 8}`);
  }
  assert.equal(Math.max(...PAGE.map((level) => statsOf(level).longestChain)), statsOf(levelById(40)).longestChain);
});

test('no two levels after each other ask for the same: mat, toys and sleepers', () => {
  const summary = (level) => `${level.cols}x${level.rows} ${level.toys.length} ${level.toys.filter((toy) => toy.sleep).length} ${statsOf(level).longestChain}`;
  for (let id = 11; id <= 40; id++) assert.notEqual(summary(levelById(id)), summary(levelById(id - 1)), `levels ${id - 1} and ${id}`);
});
