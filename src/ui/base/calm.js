/** Calm motion: the game's own switch or the system setting. */

const query = () => (typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);

/** @param {boolean} chosen the game's own switch @returns {boolean} whether motion is calm now */
export function applyCalm(chosen) {
  const calm = Boolean(chosen || query()?.matches);
  document.documentElement.classList.toggle('calm', calm);
  return calm;
}

/** @param {() => void} listener called when the system setting changes */
export function onSystemCalm(listener) {
  query()?.addEventListener('change', listener);
}
