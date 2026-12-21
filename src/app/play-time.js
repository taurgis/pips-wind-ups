/**
 * @file Counts the time a level is open, for the limit in the grown-ups corner,
 * and keeps it in the save without writing every frame.
 */

import { addPlayTime, registerLevel, restKind } from '../platform/play-limits.js';
import { saveStore } from '../platform/store.js';

const STORE_EVERY_S = 10;

/** @param {() => Object} getSave the save as it is now */
export function createPlayTime(getSave) {
  let unstored = 0;

  function store() {
    if (!unstored) return;
    unstored = 0;
    saveStore(getSave());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) store();
  });
  window.addEventListener('pagehide', store);

  return {
    store,
    /** @param {number} dt seconds that a level was open */
    add(dt) {
      addPlayTime(getSave(), dt);
      unstored += dt;
      if (unstored >= STORE_EVERY_S) store();
    },
    /** Count a solved level. @returns {boolean} whether Pip is tired now */
    levelDone() {
      registerLevel(getSave());
      const rest = restKind(getSave()) !== null;
      saveStore(getSave());
      return rest;
    },
  };
}
