/** When Pip helps (docs/design.md section 5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoach, PASSING, QUIET, SHOWN } from '../../../src/ui/play/coach.js';

const toy = (extra = {}) => ({ kind: 'mouse', at: [0, 0], dir: 'R', ...extra });
const level = (extra = {}) => ({ id: 1, room: 1, cols: 4, rows: 4, toys: [toy(), toy(), toy()], ...extra });
const open = (data = level(), hint = () => 2) => {
  const coach = createCoach({ getHint: hint });
  coach.start(data);
  return coach;
};
/** Run the clock in frame-sized steps. */
const wait = (coach, seconds) => {
  for (let i = 0; i < Math.round(seconds * 10); i++) coach.update(0.1);
};
/** One dead end and the Step back that leaves it. */
const deadEnd = (coach) => {
  coach.sync({ inChest: 1, stuck: true });
  coach.sync({ inChest: 0, stuck: false });
};

test('a hand points at the first tap of something new and leaves at the right tap', () => {
  const coach = open(level({ teach: 'play.teach.tap', hand: [1] }));
  assert.deepEqual(coach.target, { toy: 1 });
  assert.equal(coach.line.key, 'play.teach.tap');
  coach.tapped(0, 'blocked');
  assert.deepEqual(coach.target, { toy: 1 });
  coach.tapped(1, 'drive');
  assert.equal(coach.target, null);
  assert.equal(coach.line, null, 'the line goes when a toy drives');
});

test('the hand walks through its toys, and a friend counts for its pair', () => {
  const toys = [toy({ pair: 1 }), toy({ pair: 0 }), toy()];
  const coach = open(level({ toys, hand: [1, 2] }));
  coach.tapped(0, 'drive');
  assert.deepEqual(coach.target, { toy: 2 });
  coach.tapped(2, 'blocked');
  assert.equal(coach.target, null);
});

test('a lesson that was followed does not come back on a replay', () => {
  const data = level({ hand: [1] });
  const coach = open(data);
  coach.tapped(1, 'drive');
  coach.solved();
  coach.start(data);
  assert.equal(coach.target, null);
});

test('Start over shows a lesson again when it was not followed to the end', () => {
  const data = level({ teach: 'play.teach.look', hand: [1, 2] });
  const coach = open(data);
  coach.tapped(1, 'drive');
  coach.start(data);
  assert.deepEqual(coach.target, { toy: 1 });
  assert.equal(coach.line.key, 'play.teach.look');
});

test('Step back in the middle of a lesson ends the hand', () => {
  const coach = open(level({ hand: [1, 2] }));
  coach.tapped(1, 'drive');
  coach.sync({ inChest: 1, stuck: false });
  coach.sync({ inChest: 0, stuck: false });
  assert.equal(coach.target, null);
});

test('in a dead end Pip says so and the hand is gone', () => {
  const coach = open(level({ hand: [1, 2] }));
  coach.sync({ inChest: 1, stuck: true });
  assert.deepEqual(coach.line, { key: 'play.stuck', mood: 'oops' });
  assert.equal(coach.stuck, true);
  assert.equal(coach.target, null);
});

test('Pip helps after the second dead end, not after the first', () => {
  const coach = open();
  deadEnd(coach);
  assert.equal(coach.target, null);
  deadEnd(coach);
  assert.deepEqual(coach.target, { toy: 2 });
  assert.equal(coach.line.key, 'play.try');
});

test('a second sync of the same dead end does not count twice', () => {
  const coach = open();
  coach.sync({ inChest: 1, stuck: true });
  coach.sync({ inChest: 1, stuck: true });
  coach.sync({ inChest: 0, stuck: false });
  assert.equal(coach.target, null);
});

test('Start over keeps the count of dead ends', () => {
  const data = level();
  const coach = open(data);
  deadEnd(coach);
  coach.sync({ inChest: 1, stuck: true });
  coach.start(data);
  assert.deepEqual(coach.target, { toy: 2 });
});

test('another level starts the count again', () => {
  const coach = open();
  deadEnd(coach);
  coach.start(level({ id: 2 }));
  deadEnd(coach);
  assert.equal(coach.target, null);
});

test('after an ignored hand Pip waits for more dead ends', () => {
  const coach = open();
  deadEnd(coach);
  deadEnd(coach);
  coach.tapped(0, 'blocked');
  assert.equal(coach.target, null);
  deadEnd(coach);
  assert.equal(coach.target, null);
  deadEnd(coach);
  assert.deepEqual(coach.target, { toy: 2 });
});

test('Pip helps after 25 quiet seconds', () => {
  const coach = open();
  wait(coach, QUIET - 1);
  assert.equal(coach.target, null);
  wait(coach, 1.2);
  assert.deepEqual(coach.target, { toy: 2 });
});

test('a tap starts the quiet time again', () => {
  const coach = open();
  wait(coach, QUIET - 1);
  coach.tapped(0, 'blocked');
  wait(coach, QUIET - 1);
  assert.equal(coach.target, null);
});

test('Pip waits longer each time he is ignored, and not after he was followed', () => {
  const coach = open();
  wait(coach, QUIET + 0.1);
  wait(coach, SHOWN + 0.1);
  assert.equal(coach.target, null, 'the hand leaves');
  wait(coach, QUIET * 2 - 1);
  assert.equal(coach.target, null);
  wait(coach, 1.2);
  assert.deepEqual(coach.target, { toy: 2 });
  wait(coach, SHOWN + 0.1);
  wait(coach, QUIET * 3 - 1);
  assert.equal(coach.target, null);
  wait(coach, 1.2);
  coach.tapped(2, 'drive');
  wait(coach, QUIET + 0.1);
  assert.deepEqual(coach.target, { toy: 2 });
});

test('in a quiet dead end the hand points at Step back', () => {
  const coach = open();
  coach.sync({ inChest: 1, stuck: true });
  wait(coach, QUIET + 0.1);
  assert.deepEqual(coach.target, { undo: true });
  assert.equal(coach.line.key, 'play.stuck');
  coach.sync({ inChest: 0, stuck: false });
  assert.equal(coach.target, null);
});

test('without a hint there is no hand', () => {
  const coach = open(level(), () => null);
  wait(coach, QUIET + 1);
  assert.equal(coach.target, null);
  assert.equal(coach.line, null);
});

test('tapping a sleeper gets a short line that passes', () => {
  const coach = open(level({ teach: 'play.teach.wake' }));
  coach.tapped(0, 'asleep');
  assert.equal(coach.line.key, 'play.sleeper');
  wait(coach, PASSING + 0.1);
  assert.equal(coach.line.key, 'play.teach.wake');
});

test('a solved or closed level is quiet', () => {
  const coach = open(level({ teach: 'play.teach.tap', hand: [1] }));
  coach.solved();
  assert.equal(coach.line, null);
  assert.equal(coach.target, null);
  assert.equal(coach.update(QUIET * 2), false);
  coach.start(level({ id: 2 }));
  coach.stop();
  assert.equal(coach.update(QUIET * 2), false);
  assert.equal(coach.target, null);
});

test('a line that can wait comes after the lesson’s line, and only once', () => {
  const coach = open(level({ teach: 'play.teach.tap', hand: [1] }));
  coach.sayAfter('play.lastOne', 'tired');
  wait(coach, 1);
  assert.equal(coach.line.key, 'play.teach.tap');
  coach.tapped(1, 'drive');
  wait(coach, 0.1);
  assert.deepEqual(coach.line, { key: 'play.lastOne', mood: 'tired' });
  wait(coach, PASSING + 0.2);
  assert.equal(coach.line, null);
});

test('a line that can wait comes after a dead end, also after Start over', () => {
  const data = level();
  const coach = open(data);
  coach.sync({ inChest: 1, stuck: true });
  coach.sayAfter('play.lastOne', 'tired');
  wait(coach, 1);
  assert.equal(coach.line.key, 'play.stuck');
  coach.start(data);
  wait(coach, 0.1);
  assert.equal(coach.line.key, 'play.lastOne');
});

test('a line that can wait is dropped with its level', () => {
  const coach = open();
  coach.sayAfter('play.lastOne', 'tired');
  coach.solved();
  coach.start(level({ id: 2 }));
  wait(coach, 1);
  assert.equal(coach.line, null);
});
