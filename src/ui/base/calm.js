/** Calm motion: the game's own switch or the system setting. */

const query = () => (typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);

/** The device's own wish for less motion, which the game follows whatever the switch says. */
export const deviceIsCalm = () => Boolean(query()?.matches);

/** What applies now. */
export const isCalm = () => document.documentElement.classList.contains('calm');

/** @param {boolean} chosen the game's own switch @returns {boolean} whether motion is calm now */
export function applyCalm(chosen) {
  const calm = Boolean(chosen || deviceIsCalm());
  document.documentElement.classList.toggle('calm', calm);
  return calm;
}

/** @param {() => void} listener called when the system setting changes */
export function onSystemCalm(listener) {
  query()?.addEventListener('change', listener);
}
