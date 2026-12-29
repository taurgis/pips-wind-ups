/**
 * @file The save as it is now, what solving a level brings, and the mats of the
 * child's own. Only this file stores it (`platform/store.js` itself writes a
 * reset and an import). What has to hear about a change, and another tab's save,
 * are pips-engine's.
 */

import { createLevels } from 'pips-engine/app/levels.js';
import { applyPreferences } from 'pips-engine/app/preferences.js';
import { createState as createSaveState } from 'pips-engine/app/state.js';
import { earn } from '../core/feats.js';
import { cleanMat } from '../core/mats.js';
import { loadStore, readStored, saveStore, watchStore } from '../platform/store.js';
import { LEVELS_PER_SET, levelAt, setOf } from '../shared/campaign.js';
import { connectCrashReports } from './crash.js';
import { mergeSaves } from './merge-saves.js';

/** The set that solving `levelId` completes, or null. A level may have been passed over. */
function completedSet(solved, levelId) {
  const set = setOf(levelId);
  const done = (place) => {
    const id = levelAt(set, place);
    return id === levelId || solved.includes(id);
  };
  if (solved.includes(levelId)) return null;
  return Array.from({ length: LEVELS_PER_SET }, (_, place) => done(place)).every(Boolean) ? set : null;
}

/**
 * @param {Parameters<typeof applyPreferences>[2]} parts
 * @param {{ onApplied(save: Object): void, onCrash(): void, onTakenOver?(): void }} hooks
 *   `onCrash` runs once, when the game crashed while reports are off.
 *   `onTakenOver` runs after `onApplied` when another tab's save came in
 */
export function createState(parts, { onApplied, onCrash, onTakenOver }) {
  const state = createSaveState({
    store: { loadStore, readStored, saveStore, watchStore },
    merge: mergeSaves,
    prefer: (save, previous) => applyPreferences(save, previous, parts),
    crash: (getSave) => connectCrashReports(getSave, onCrash),
    onApplied,
    onTakenOver,
  });
  // A finished set is what this game earns where the others have a part.
  const levels = createLevels(state, { earn: ({ part, moments, feats }) => earn({ set: part, moments, feats }), completed: completedSet });
  return Object.assign(levels, {
    /**
     * A mat of the child's own is emptied: no level number, only what it may bring.
     *
     * @param {string[]} moments from a visit made with `own`
     * @returns {{ earned: import('../contracts.js').Earned | null }}
     */
    emptiedOwn(moments) {
      state.fresh();
      const earned = earn({ set: null, moments, feats: state.save.feats });
      if (earned) state.change({ feats: [...state.save.feats, earned.feat], newest: earned });
      return { earned };
    },
    /**
     * Keep a mat in one of the places; null, or a mat without a toy, empties it.
     *
     * @param {number} place from 0
     * @returns {boolean} false for a mat that `cleanMat` refuses: the place keeps what it had
     */
    keepMat(place, mat) {
      const clean = cleanMat(mat);
      if (!clean && mat?.toys.length) return false;
      state.change({ mats: state.save.mats.map((kept, i) => (i === place ? clean : kept)) });
      return true;
    },
  });
}
