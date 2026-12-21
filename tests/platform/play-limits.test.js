import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXTRA_MINUTES, addPlayTime, grantExtraTime, limitReached, localDay,
  minutesToday, registerLevel, restKind,
} from '../../src/platform/play-limits.js';

const NOON = new Date(2026, 11, 21, 12, 0);
const TOMORROW = new Date(2026, 11, 22, 0, 1);

const play = (save, seconds, now = NOON) => {
  let crossed = 0;
  for (let second = 0; second < seconds; second += 1) crossed += addPlayTime(save, 1, now) ? 1 : 0;
  return crossed;
};

test('the day is the local one', () => {
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDay(NOON.getTime()), '2026-12-21');
});

test('without a limit nothing ever stops, but the time is counted', () => {
  const save = {};
  assert.equal(play(save, 7200), 0);
  assert.equal(limitReached(save, NOON), false);
  assert.equal(restKind(save, NOON), null);
  assert.equal(minutesToday(save, NOON), 120);
});

test('the limit is crossed once, and more time can be given', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 }, playToday: {} };
  assert.equal(play(save, 15 * 60 + 30), 1);
  assert.equal(restKind(save, NOON), 'limit');
  grantExtraTime(save, NOON);
  assert.equal(limitReached(save, NOON), false);
  assert.equal(play(save, EXTRA_MINUTES * 60), 1);
});

test('a device that slept does not use up the day in one step', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 } };
  addPlayTime(save, 3600, NOON);
  addPlayTime(save, -100, NOON);
  assert.equal(save.playToday.seconds, 5);
});

test('a break follows every so many levels, and is offered once', () => {
  const save = { parental: { limitMin: 0, breakEvery: 3 } };
  const rests = [];
  for (let level = 0; level < 7; level += 1) {
    registerLevel(save, NOON);
    rests.push(restKind(save, NOON));
  }
  assert.deepEqual(rests, [null, null, 'break', null, null, 'break', null]);
  assert.equal(save.playToday.levels, 7);
});

test('a new day starts again', () => {
  const save = { parental: { limitMin: 15, breakEvery: 0 } };
  play(save, 15 * 60);
  grantExtraTime(save, NOON);
  assert.equal(minutesToday(save, TOMORROW), 0);
  assert.equal(save.playToday.bonus, 0);
});
