/** What today's counters say. Asking never changes the save. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIMIT_CHOICES, limitReached, localDay, minutesToday, today } from '../../src/shared/play-time.js';

const NOW = new Date(2027, 0, 5, 16, 0);
const frozen = (limitMin, playToday) => Object.freeze({
  parental: Object.freeze({ limitMin, breakEvery: 0 }),
  playToday: Object.freeze(playToday),
});

test('the day is the local one', () => {
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDay(NOW.getTime()), '2027-01-05');
});

test('the counters of another day count for nothing', () => {
  const save = frozen(15, { day: '2027-01-04', seconds: 4000, bonus: 15, levels: 9, sinceBreak: 9 });
  assert.deepEqual(today(save, NOW), { day: '2027-01-05', seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 });
  assert.equal(minutesToday(save, NOW), 0);
  assert.equal(limitReached(save, NOW), false);
});

test('minutes and "used up" for every limit, with and without extra time, leaving the save alone', () => {
  for (const limitMin of LIMIT_CHOICES) {
    for (const seconds of [0, 59, 899, 900, 1800, 4000]) {
      for (const bonus of [0, 15]) {
        // A frozen save: a change would throw.
        const save = frozen(limitMin, { day: localDay(NOW), seconds, bonus, levels: 2, sinceBreak: 2 });
        assert.equal(minutesToday(save, NOW), Math.floor(seconds / 60));
        assert.equal(limitReached(save, NOW), limitMin > 0 && seconds >= (limitMin + bonus) * 60);
      }
    }
  }
});

test('today() gives a copy', () => {
  const save = { playToday: { day: localDay(NOW), seconds: 1, bonus: 0, levels: 0, sinceBreak: 0 } };
  today(save, NOW).seconds = 99;
  assert.equal(save.playToday.seconds, 1);
});
