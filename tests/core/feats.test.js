/** What a child achieved in one visit, held against the research (docs/reference/kids-fun/feats.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { levels, run } from '../../docs/reference/kids-fun/feats.mjs';
import { rnd } from '../../docs/reference/level-variety/search.mjs';
import { createVisit, earn, FEATS } from '../../src/core/feats.js';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';

/** What the research calls a moment, and the name the game gives it. */
const SAME = { jackNoStuck: 'jack', musicNobodySleeps: 'hush', noStuck3: 'plan', noStuck2: 'think', backAndDone: 'again' };

test('the game and the research see the same moments on levels 1 to 40, and on the drafts', () => {
  const met = new Set();
  for (const slip of [1, 0.25, 0]) {
    const R = rnd(7);
    for (const entry of levels) {
      for (let career = 0; career < (entry.id <= 40 ? 40 : 4); career++) {
        // A draft has no dots of its own, and the research has no hand.
        const visit = createVisit({ ...entry.level, hand: undefined, dots: entry.dots });
        const got = run(entry, slip, R, (outcome) => visit.tapped(outcome));
        const expected = FEATS.filter((name) => Object.entries(SAME).some(([their, ours]) => ours === name && got.has(their)));
        assert.deepEqual(visit.moments(), expected, `level ${entry.id}, slip ${slip}`);
        expected.forEach((name) => met.add(name));
      }
    }
  }
  assert.deepEqual([...met].sort(), ['again', 'hush', 'jack', 'plan', 'think']);
});

test('the dots of the game are the ones the research counts with', () => {
  for (const { id, dots } of levels.slice(0, 40)) assert.equal(LEVELS[id - 1].dots, dots, `level ${id}`);
});

/** Play `level` to the end with the solver, after `before` has had its way. */
function solve(level, visit, before = () => {}) {
  const session = createSession(level);
  before(session);
  while (!session.solved) visit.tapped(session.tap(session.hint()));
}

/** The first level with this many dots that has a tap which leaves it without a solution. */
function trap(dots) {
  for (const level of LEVELS.filter((l) => l.dots === dots)) {
    const wrong = createSession(level).canGo().find((toy) => {
      const trial = createSession(level);
      trial.tap(toy);
      return trial.stuck;
    });
    if (wrong !== undefined) return { level, wrong };
  }
  return null;
}

for (const [dots, clever] of [[2, 'think'], [3, 'plan']]) {
  test(`${clever}: a mat with ${dots} dots, emptied without a dead end`, () => {
    const { level, wrong } = trap(dots);
    const clean = createVisit(level);
    solve(level, clean);
    assert.deepEqual(clean.moments(), [clever]);

    const stuck = createVisit(level);
    solve(level, stuck, (session) => {
      stuck.tapped(session.tap(wrong));
      session.undo();
    });
    assert.deepEqual(stuck.moments(), ['again']);

    const helped = createVisit(level);
    helped.pointed();
    solve(level, helped);
    assert.deepEqual(helped.moments(), [], 'Pip’s hand pointed the way');
  });
}

test('a mat that cannot go wrong has no clever moment, and neither has one with a lesson’s hand', () => {
  for (const level of [LEVELS[0], { ...trap(2).level, hand: [0] }]) {
    const visit = createVisit(level);
    solve(level, visit);
    assert.deepEqual(visit.moments(), []);
  }
});

test('own: a mat the child made, with a sleeper on it', () => {
  const level = LEVELS[3];
  const made = createVisit(level, { own: true });
  solve(level, made);
  assert.deepEqual(made.moments(), ['own']);
  // Also after a dead end, a mat of one's own brings nothing else.
  const { level: tricky, wrong } = trap(2);
  const back = createVisit({ ...tricky, toys: tricky.toys.map((toy) => ({ ...toy })) }, { own: true });
  solve(tricky, back, (session) => {
    back.tapped(session.tap(wrong));
    session.undo();
  });
  assert.deepEqual(back.moments(), tricky.toys.some((toy) => toy.sleep) ? ['own'] : []);
  const awake = createVisit(LEVELS[0], { own: true });
  solve(LEVELS[0], awake);
  assert.deepEqual(awake.moments(), []);
});

test('one thing after a level: the set, else the first moment that is new', () => {
  const moments = ['plan', 'again'];
  assert.deepEqual(earn({ set: 2, moments, feats: [] }), { set: 2 });
  assert.deepEqual(earn({ set: null, moments, feats: [] }), { feat: 'plan' });
  assert.deepEqual(earn({ set: null, moments, feats: ['plan'] }), { feat: 'again' });
  assert.equal(earn({ set: null, moments, feats: ['again', 'plan'] }), null);
  assert.equal(earn({ set: null, moments: [], feats: [] }), null);
});

test('a granted wish is a moment of its visit, before the thinking ones, and each counts once', () => {
  const level = LEVELS[6];
  const visit = createVisit(level);
  visit.granted('wish');
  assert.deepEqual(visit.moments(), ['wish', 'think']);
  visit.granted('parade');
  assert.deepEqual(visit.moments(), ['parade', 'wish', 'think']);
  assert.deepEqual(earn({ set: null, moments: visit.moments(), feats: ['parade'] }), { feat: 'wish' });
  assert.deepEqual(earn({ set: null, moments: ['wish'], feats: ['wish'] }), null);
});
