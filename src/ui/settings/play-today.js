/**
 * @file What the grown-ups corner shows about play time. `ui/` may not import
 * `platform/`, so the choices and the sum over `save.playToday` are repeated
 * here; `tests/ui/settings/play-today.test.js` holds them to `play-limits.js`.
 */

export const LIMITS = [0, 15, 30, 45, 60];
export const BREAKS = [0, 3, 5, 10];
export const MORE_MINUTES = 15;

/** @returns {string} the local day as YYYY-MM-DD */
function localDay(now) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * @param {Object} save
 * @param {Date} [now]
 * @returns {{ minutes: number, usedUp: boolean }} whole minutes played today, and whether Play is closed
 */
export function playToday(save, now = new Date()) {
  // Counters of an earlier day count for nothing.
  const today = save.playToday?.day === localDay(now) ? save.playToday : { seconds: 0, bonus: 0 };
  const limit = save.parental?.limitMin || 0;
  return {
    minutes: Math.floor(today.seconds / 60),
    usedUp: limit > 0 && today.seconds >= (limit + today.bonus) * 60,
  };
}
