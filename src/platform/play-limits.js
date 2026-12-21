/**
 * @file Play time per local day, for the grown-ups corner.
 *
 * Time counts only while a level is open, and never leaves the device. A limit
 * never interrupts a level: callers ask `restKind()` when a level has ended.
 * The functions change `save.playToday`; storing the save is up to the caller.
 */

export const LIMIT_CHOICES = [0, 15, 30, 45, 60];
export const BREAK_CHOICES = [0, 3, 5, 10];
/** Minutes a grown-up can add once the daily limit is reached. */
export const EXTRA_MINUTES = 15;

/** @returns {string} the local day as YYYY-MM-DD */
export function localDay(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's counters; a new day starts them again. */
function rollDay(save, now = new Date()) {
  const day = localDay(now);
  if (save.playToday?.day !== day) {
    save.playToday = { day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 };
  }
  return save.playToday;
}

/** Seconds allowed today, extra time included; 0 = no limit. */
function allowedSeconds(save, now) {
  const limit = save.parental?.limitMin || 0;
  return limit ? (limit + rollDay(save, now).bonus) * 60 : 0;
}

/**
 * Add played seconds. One step counts for at most 5, so that a sleeping device
 * does not use up the day.
 *
 * @returns {boolean} true the moment the limit is crossed
 */
export function addPlayTime(save, seconds, now = new Date()) {
  const today = rollDay(save, now);
  const allowed = allowedSeconds(save, now);
  const before = today.seconds;
  today.seconds += Math.max(0, Math.min(5, seconds));
  return allowed > 0 && before < allowed && today.seconds >= allowed;
}

/** @returns {boolean} true when today's time is used up */
export function limitReached(save, now = new Date()) {
  const allowed = allowedSeconds(save, now);
  return allowed > 0 && rollDay(save, now).seconds >= allowed;
}

/** Count one finished level. */
export function registerLevel(save, now = new Date()) {
  const today = rollDay(save, now);
  today.levels += 1;
  today.sinceBreak += 1;
}

/**
 * The rest that follows the level that just ended: `'limit'` needs a grown-up to
 * go on, `'break'` is a soft reminder and starts counting again once given.
 *
 * @returns {'limit'|'break'|null}
 */
export function restKind(save, now = new Date()) {
  if (limitReached(save, now)) return 'limit';
  const every = save.parental?.breakEvery || 0;
  const today = rollDay(save, now);
  if (every > 0 && today.sinceBreak >= every) {
    today.sinceBreak = 0;
    return 'break';
  }
  return null;
}

/** A grown-up gives a little more time today. */
export function grantExtraTime(save, now = new Date()) {
  rollDay(save, now).bonus += EXTRA_MINUTES;
}

/** Whole minutes played today. */
export function minutesToday(save, now = new Date()) {
  return Math.floor(rollDay(save, now).seconds / 60);
}
