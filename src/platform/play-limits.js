/**
 * @file Counting play time per local day, for the grown-ups corner.
 *
 * Time counts only while a level is open, and never leaves the device. A limit
 * never interrupts a level: `finishLevel()` says what follows a level that has
 * ended. Nothing is changed here: each function returns the new `playToday`,
 * and `app/state.js` keeps it. What today's counters say is in
 * `shared/play-time.js`.
 */

import { EXTRA_MINUTES, limitReached, today } from '../shared/play-time.js';

/**
 * Add played seconds. One step counts for at most 5, so that a sleeping device
 * does not use up the day.
 *
 * @returns {Object} the new `playToday`
 */
export function addPlayTime(save, seconds, now = new Date()) {
  const playToday = today(save, now);
  playToday.seconds += Math.max(0, Math.min(5, seconds));
  return playToday;
}

/**
 * Count one finished level, and say which rest follows it: `'limit'` needs a
 * grown-up to go on, `'break'` is a soft reminder and starts counting again
 * once given.
 *
 * @returns {{ playToday: Object, rest: 'limit'|'break'|null }}
 */
export function finishLevel(save, now = new Date()) {
  const playToday = today(save, now);
  playToday.levels += 1;
  playToday.sinceBreak += 1;
  if (limitReached({ ...save, playToday }, now)) return { playToday, rest: 'limit' };
  const every = save.parental?.breakEvery || 0;
  if (every > 0 && playToday.sinceBreak >= every) {
    playToday.sinceBreak = 0;
    return { playToday, rest: 'break' };
  }
  return { playToday, rest: null };
}

/**
 * A grown-up gives a little more time today. A level is never interrupted, so
 * the day can be far over its limit: the extra minutes count from now then.
 *
 * @returns {Object} the new `playToday`
 */
export function grantExtraTime(save, now = new Date()) {
  const playToday = today(save, now);
  const limit = save.parental?.limitMin || 0;
  const over = limit ? Math.floor(playToday.seconds / 60) - limit : 0;
  playToday.bonus = Math.max(playToday.bonus, over) + EXTRA_MINUTES;
  return playToday;
}
