/**
 * @file Counts the time a level is open, for the limit in the grown-ups corner,
 * and keeps it in the save without writing every frame.
 */

import { addPlayTime, finishLevel } from '../platform/play-limits.js';
import { limitReached } from '../shared/play-time.js';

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
    /**
     * @param {number} dt seconds that a level was open
     * @returns {boolean} true the one time that today's limit is passed
     */
    add(dt) {
      const before = limitReached(state().save);
      state().keep({ playToday: addPlayTime(state().save, dt) });
      unstored += dt;
      if (unstored >= STORE_EVERY_S) store();
      return !before && limitReached(state().save);
    },
    /** Count a solved level. @returns {import('../contracts.js').Rest} what follows it */
    levelDone() {
      const { playToday, rest } = finishLevel(state().save);
      state().keep({ playToday });
      store();
      return rest;
    },
  };
}
