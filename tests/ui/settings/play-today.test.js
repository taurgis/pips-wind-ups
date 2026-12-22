/** `ui/` may not import `platform/`: these hold the repeated play-time facts to the real ones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as platform from '../../../src/platform/play-limits.js';
import { BREAKS, LIMITS, MORE_MINUTES, playToday } from '../../../src/ui/settings/play-today.js';

test('the choices are the ones the save accepts', () => {
  assert.deepEqual(LIMITS, platform.LIMIT_CHOICES);
  assert.deepEqual(BREAKS, platform.BREAK_CHOICES);
  assert.equal(MORE_MINUTES, platform.EXTRA_MINUTES);
});

test('minutes and "used up" agree with the game', () => {
  const now = new Date(2027, 0, 5, 16, 0);
  for (const limitMin of LIMITS) {
    for (const seconds of [0, 59, 899, 900, 1800, 4000]) {
      for (const bonus of [0, 15]) {
        for (const day of [platform.localDay(now), '2027-01-04']) {
          const save = { parental: { limitMin, breakEvery: 0 }, playToday: { day, seconds, bonus, levels: 0, sinceBreak: 0 } };
          const shown = playToday(save, now);
          // The platform functions start a new day in place: give them a copy.
          const copy = () => structuredClone(save);
          assert.equal(shown.minutes, platform.minutesToday(copy(), now));
          assert.equal(shown.usedUp, platform.limitReached(copy(), now));
        }
      }
    }
  }
});
