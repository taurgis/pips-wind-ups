import test from 'node:test';
import assert from 'node:assert/strict';
import { addPlayTime, finishLevel, grantExtraTime } from '../../src/platform/play-limits.js';
import { EXTRA_MINUTES, limitReached, minutesToday } from '../../src/shared/play-time.js';

const NOON = new Date(2026, 11, 21, 12, 0);
const TOMORROW = new Date(2026, 11, 22, 0, 1);

/** Play second by second, keeping the counters. @returns how often the limit was crossed */
const play = (save, seconds, now = NOON) => {
  let crossed = 0;
  for (let second = 0; second < seconds; second += 1) {
    const before = limitReached(save, now);
    save.playToday = addPlayTime(save, 1, now);
    if (!before && limitReached(save, now)) crossed += 1;
  }
  return crossed;
};

const finish = (save, now = NOON) => {
  const { playToday, rest } = finishLevel(save, now);
  save.playToday = playToday;
  return rest;
};

test('without a limit nothing ever stops, but the time is counted', () => {
  const save = {};
  assert.equal(play(save, 7200), 0);
  assert.equal(limitReached(save, NOON), false);
  assert.equal(finish(save), null);
  assert.equal(minutesToday(save, NOON), 120);
});

test('the limit is crossed once, and more time can be given', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 }, playToday: {} };
  assert.equal(play(save, 15 * 60 + 30), 1);
  assert.equal(finish(save), 'limit');
  save.playToday = grantExtraTime(save, NOON);
  assert.equal(limitReached(save, NOON), false);
  assert.equal(play(save, EXTRA_MINUTES * 60), 1);
});

test('extra time counts from now when a long level left the day far over', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 }, playToday: {} };
  play(save, 40 * 60);
  save.playToday = grantExtraTime(save, NOON);
  assert.equal(limitReached(save, NOON), false);
  assert.equal(play(save, EXTRA_MINUTES * 60 - 1), 0);
  assert.equal(play(save, 1), 1);
});

test('a device that slept does not use up the day in one step', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 } };
  save.playToday = addPlayTime(save, 3600, NOON);
  save.playToday = addPlayTime(save, -100, NOON);
  assert.equal(save.playToday.seconds, 5);
});

test('a break follows every so many levels, and is offered once', () => {
  const save = { parental: { limitMin: 0, breakEvery: 3 } };
  const rests = [];
  for (let level = 0; level < 7; level += 1) rests.push(finish(save));
  assert.deepEqual(rests, [null, null, 'break', null, null, 'break', null]);
  assert.equal(save.playToday.levels, 7);
});

test('a new day starts again', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 } };
  play(save, 15 * 60);
  save.playToday = grantExtraTime(save, NOON);
  assert.equal(minutesToday(save, TOMORROW), 0);
  assert.equal(addPlayTime(save, 1, TOMORROW).bonus, 0);
});

test('nothing changes the save that is passed in', () => {
  const save = Object.freeze({
    parental: Object.freeze({ limitMin: 15, breakEvery: 1 }),
    playToday: Object.freeze({ day: '2026-12-21', seconds: 10, bonus: 0, levels: 0, sinceBreak: 0 }),
  });
  assert.equal(addPlayTime(save, 1, NOON).seconds, 11);
  assert.equal(finishLevel(save, NOON).playToday.levels, 1);
  assert.equal(grantExtraTime(save, NOON).bonus, EXTRA_MINUTES);
  assert.equal(save.playToday.seconds, 10);
});
