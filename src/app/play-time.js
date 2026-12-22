/**
 * @file Counts the time a level is open, for the limit in the grown-ups corner,
 * and keeps it in the save without writing every frame.
 */

import { addPlayTime, finishLevel } from '../platform/play-limits.js';

const STORE_EVERY_S = 10;

/** @param {() => ReturnType<typeof import('./state.js').createState>} state */
export function createPlayTime(state) {
  let unstored = 0;

  function store() {
    unstored = 0;
    state().store();
  }

  // Seconds counted here mean that the state is there.
  const storeCounted = () => {
    if (unstored) store();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) storeCounted();
  });
  window.addEventListener('pagehide', storeCounted);

  return {
    store: storeCounted,
    /** @param {number} dt seconds that a level was open */
    add(dt) {
      state().keep({ playToday: addPlayTime(state().save, dt) });
      unstored += dt;
      if (unstored >= STORE_EVERY_S) store();
    },
    /** Count a solved level. @returns {boolean} whether Pip is tired now */
    levelDone() {
      const { playToday, rest } = finishLevel(state().save);
      state().keep({ playToday });
      store();
      return rest !== null;
    },
  };
}
