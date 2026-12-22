/** Pip helps in three steps (docs/fun-plan.md, F2b). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoach, PASSING, QUIET, SHOWN, TRY_FIRST, UNTAPPED } from '../../../src/ui/play/coach.js';

const WAKE = { roads: [], marks: [], tiles: [[0, 0]] };
const WAY = { roads: [{ toy: 1 }], marks: [], tiles: [] };
const BLOCKED = { sleeper: 1, by: 0, wake: WAKE, way: WAY };
const FREE = { sleeper: 1, by: -1, wake: WAKE, way: WAY };

const toy = (extra = {}) => ({ kind: 'mouse', at: [0, 0], dir: 'R', ...extra });
const level = (extra = {}) => ({ id: 9, room: 2, cols: 4, rows: 4, toys: [toy(), toy(), toy()], ...extra });

/** A coach on an open level. `facts` can be changed while it runs; `hints` counts the hands. */
function open(data = level(), facts = BLOCKED) {
  const state = { facts, hints: 0 };
  const coach = createCoach({
    getHint() {
      state.hints += 1;
      return 2;
    },
    getHelp: () => state.facts,
  });
  coach.start(data);
  return { coach, state };
}

const wait = (coach, seconds) => {
  for (let i = 0; i < Math.round(seconds * 10); i++) coach.update(0.1);
};
const drive = (coach, inChest, stuck = false) => {
  coach.tapped(0, 'drive');
  coach.sync({ inChest, stuck });
};
const deadEnd = (coach) => {
  drive(coach, 1, true);
  coach.sync({ inChest: 0, stuck: false });
};

/** What the child sees: `[line, light, hand]`. */
const shows = (coach) => [
  coach.line?.key ?? null,
  coach.light === WAKE ? 'wake' : coach.light === WAY ? 'way' : null,
  coach.target?.toy ?? (coach.target?.undo ? 'undo' : null),
];
const NOTHING = [null, null, null];
const STEP_1 = ['play.askWake', 'wake', null];
const STEP_2 = ['play.askWay', 'way', null];
const STEP_3 = ['play.try', null, 2];

test('quiet brings one step at a time, and only the third is a hand', () => {
  const { coach, state } = open();
  wait(coach, QUIET - 1);
  assert.deepEqual(shows(coach), NOTHING);
  wait(coach, 1.2);
  assert.deepEqual(shows(coach), STEP_1);
  wait(coach, QUIET - 1);
  assert.deepEqual(shows(coach), STEP_1, 'the question stays');
  wait(coach, 1.2);
  assert.deepEqual(shows(coach), STEP_2);
  assert.equal(state.hints, 0, 'two questions cost nothing');
  wait(coach, QUIET + 0.2);
  assert.deepEqual(shows(coach), STEP_3);
  assert.equal(state.hints, 1);
  wait(coach, SHOWN + 0.2);
  assert.deepEqual(shows(coach), NOTHING, 'the hand leaves');
  wait(coach, QUIET * 2 + 0.2);
  assert.deepEqual(shows(coach), STEP_3, 'and comes back, later');
});

test('nothing in the way: the second question is left out', () => {
  const { coach } = open(level(), FREE);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_1);
  wait(coach, UNTAPPED + 0.1);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_3);
});

test('a box that is up is something in the way', () => {
  const { coach } = open(level(), { ...FREE, jack: 0 });
  coach.askPip();
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_2);
});

test('nobody to ask about: straight to the hand', () => {
  const { coach } = open(level(), null);
  wait(coach, QUIET + 0.2);
  assert.deepEqual(shows(coach), STEP_3);
});

test('a tap on Pip goes a step further, and brings no hand right after a tap', () => {
  const { coach, state } = open();
  coach.tapped(0, 'blocked');
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_1);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_2);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_2, 'too soon for the hand: the question again');
  assert.equal(state.hints, 0);
  wait(coach, UNTAPPED - 0.5);
  coach.askPip();
  assert.equal(state.hints, 0);
  wait(coach, 0.6);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_3);
});

test('with nobody to ask about, a tap on Pip waits for the same limit', () => {
  const { coach, state } = open(level(), null);
  coach.askPip();
  assert.deepEqual(shows(coach), NOTHING);
  assert.equal(state.hints, 0);
  wait(coach, UNTAPPED + 0.1);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_3);
});

test('after a dead end in this level the hand may come at once', () => {
  const { coach } = open();
  deadEnd(coach);
  coach.askPip();
  coach.askPip();
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_3);
});

test('a tap on Pip while the hand is up keeps it there', () => {
  const { coach, state } = open(level(), null);
  wait(coach, QUIET + 0.2);
  wait(coach, SHOWN - 1);
  coach.askPip();
  wait(coach, SHOWN - 1);
  assert.deepEqual(shows(coach), STEP_3);
  assert.equal(state.hints, 1);
});

test('at a dead end Pip says so again, and nothing else changes', () => {
  const { coach, state } = open();
  coach.askPip();
  drive(coach, 1, true);
  coach.askPip();
  assert.deepEqual(shows(coach), ['play.stuck', null, null]);
  wait(coach, QUIET + 0.2);
  assert.deepEqual(shows(coach), ['play.stuck', null, 'undo']);
  assert.equal(state.hints, 0);
});

test('each dead end after the first goes a step further', () => {
  const { coach } = open();
  deadEnd(coach);
  assert.deepEqual(shows(coach), NOTHING);
  deadEnd(coach);
  assert.deepEqual(shows(coach), STEP_1);
  deadEnd(coach);
  assert.deepEqual(shows(coach), STEP_2);
  deadEnd(coach);
  assert.deepEqual(shows(coach), STEP_3);
});

test('a dead end after a question goes on to the next, also the first one', () => {
  const { coach } = open();
  coach.askPip();
  deadEnd(coach);
  assert.deepEqual(shows(coach), STEP_2);
});

test('a toy that drives off starts again at the first question', () => {
  const { coach } = open();
  coach.askPip();
  coach.askPip();
  coach.tapped(2, 'drive');
  assert.deepEqual(shows(coach), NOTHING, 'out of date while it drives');
  coach.askPip();
  assert.deepEqual(shows(coach), NOTHING, 'and Pip waits for it');
  coach.sync({ inChest: 1, stuck: false });
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_1);
});

test('Step back without a dead end starts again too', () => {
  const { coach } = open();
  drive(coach, 1);
  coach.askPip();
  coach.askPip();
  coach.sync({ inChest: 0, stuck: false });
  assert.deepEqual(shows(coach), NOTHING);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_1);
});

test('a bump or a tap on a sleeper keeps the step', () => {
  const { coach } = open();
  coach.askPip();
  coach.tapped(0, 'blocked');
  coach.sync({ inChest: 0, stuck: false });
  assert.deepEqual(shows(coach), STEP_1);
  coach.tapped(1, 'asleep');
  assert.equal(coach.line.key, 'play.sleeper');
  assert.equal(coach.light, WAKE);
  wait(coach, PASSING + 0.2);
  assert.deepEqual(shows(coach), STEP_1);
});

test('looking with a finger is a sign of life', () => {
  const { coach } = open();
  wait(coach, QUIET - 1);
  coach.looking(true);
  wait(coach, QUIET * 3);
  assert.deepEqual(shows(coach), NOTHING, 'a resting finger holds Pip back');
  coach.looking(false);
  wait(coach, QUIET - 1);
  assert.deepEqual(shows(coach), NOTHING);
  wait(coach, 1.2);
  assert.deepEqual(shows(coach), STEP_1);
});

test('on a level with a lesson a tap on Pip says it again first', () => {
  const { coach } = open(level({ teach: 'play.teach.look' }));
  drive(coach, 1);
  assert.equal(coach.line, null);
  coach.askPip();
  assert.deepEqual(shows(coach), ['play.teach.look', null, null]);
  coach.askPip();
  assert.deepEqual(shows(coach), STEP_1);
});

test('a level that goes on where it was still has its lesson to ask for', () => {
  const coach = createCoach({ getHint: () => 2, getHelp: () => BLOCKED });
  coach.start(level({ teach: 'play.teach.look' }), true);
  assert.equal(coach.line, null, 'not introduced again');
  coach.askPip();
  assert.equal(coach.line.key, 'play.teach.look');
});

test('while the lesson’s hand is there, Pip only says the lesson', () => {
  const { coach, state } = open(level({ teach: 'play.teach.tap', hand: [1] }));
  coach.askPip();
  wait(coach, QUIET * 3);
  coach.askPip();
  assert.deepEqual(shows(coach), ['play.teach.tap', null, 1]);
  assert.equal(state.hints, 0);
});

test('Start over keeps the step after a dead end, not without one', () => {
  const data = level();
  const { coach } = open(data);
  coach.askPip();
  coach.start(data);
  assert.deepEqual(shows(coach), NOTHING);
  coach.askPip();
  drive(coach, 1, true);
  coach.start(data);
  assert.deepEqual(shows(coach), STEP_2, 'out of the dead end, one further');
});

test('another level forgets the steps', () => {
  const { coach } = open();
  coach.askPip();
  coach.start(level({ id: 10 }));
  assert.deepEqual(shows(coach), NOTHING);
});

test('a solved or closed level has nothing to ask', () => {
  const { coach } = open();
  coach.askPip();
  coach.solved();
  coach.askPip();
  assert.deepEqual(shows(coach), NOTHING);
  coach.stop();
  coach.askPip();
  assert.equal(coach.update(QUIET * 2), false);
});

test('a new idea from level 41 on: first try, then the hand and the line', () => {
  const { coach } = open(level({ id: 41, teach: 'play.teach.look', hand: [1] }));
  assert.deepEqual(shows(coach), NOTHING);
  wait(coach, TRY_FIRST - 0.5);
  assert.deepEqual(shows(coach), NOTHING);
  wait(coach, 0.6);
  assert.deepEqual(shows(coach), ['play.teach.look', null, 1]);
});

test('there the first tap brings the line, and the hand still waits', () => {
  const { coach } = open(level({ id: 41, teach: 'play.teach.look', hand: [1] }));
  coach.tapped(0, 'blocked');
  assert.deepEqual(shows(coach), ['play.teach.look', null, null]);
  wait(coach, TRY_FIRST + 0.1);
  assert.deepEqual(shows(coach), ['play.teach.look', null, 1]);
});

test('there a first tap that drives keeps the line for one drive', () => {
  const { coach } = open(level({ id: 41, teach: 'play.teach.look', hand: [1, 2] }));
  drive(coach, 1);
  assert.equal(coach.line.key, 'play.teach.look');
  drive(coach, 2);
  assert.equal(coach.line, null);
});

test('levels 1 to 40 keep their opening', () => {
  const { coach } = open(level({ id: 40, teach: 'play.teach.look', hand: [1] }));
  assert.deepEqual(shows(coach), ['play.teach.look', null, 1]);
});

test('a dead end with nobody asleep speaks of the road, not of a sleeper', () => {
  const { coach } = open();
  coach.tapped(0, 'drive');
  coach.sync({ inChest: 1, stuck: true, asleep: false });
  assert.deepEqual(coach.line, { key: 'play.stuckRoad', mood: 'oops' });
  coach.sync({ inChest: 0, stuck: false, asleep: false });
  coach.tapped(0, 'drive');
  coach.sync({ inChest: 1, stuck: true, asleep: true });
  assert.equal(coach.line.key, 'play.stuck');
});
