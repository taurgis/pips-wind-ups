/**
 * @file The save as it is now, and what has to hear about a change. Only this
 * file stores it (`platform/store.js` itself writes a reset and an import).
 * Another tab may store it too: its save is taken over, never written over.
 */

import { earn } from '../core/feats.js';
import { cleanMat } from '../core/mats.js';
import { loadStore, readStored, saveStore, watchStore } from '../platform/store.js';
import { LEVELS_PER_SET, levelAt, setOf } from '../shared/campaign.js';
import { connectCrashReports } from './crash.js';
import { mergeSaves } from './merge-saves.js';
import { applyPreferences } from 'pips-engine/app/preferences.js';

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
  let save = loadStore();
  /** What storage held when this tab last read or wrote it: the text, and the save. */
  let seen = readStored().text;
  let base = save;
  /** The save as the page, the sound and the board last got it. */
  let applied = null;
  /** Something was kept that is not stored yet. */
  let unstored = false;
  const crash = connectCrashReports(() => save, onCrash);

  function apply() {
    applyPreferences(save, applied, parts);
    applied = save;
    crash.apply();
    onApplied(save);
  }

  /** Note what storage holds now, after a write by this tab. */
  function written(fallback) {
    const stored = readStored();
    seen = stored.text;
    base = stored.save ?? fallback;
  }

  /** Take in what another tab has stored since. @returns {boolean} whether it did */
  function catchUp() {
    const stored = readStored();
    if (stored.text === seen || !stored.save) return false;
    save = mergeSaves(base, save, stored.save);
    seen = stored.text;
    base = stored.save;
    return true;
  }

  /** @returns {boolean} another tab's save came in on the way */
  function write() {
    const takenOver = catchUp();
    unstored = false;
    // A write that fails keeps `base`, so that a later merge still sees what is not stored.
    if (saveStore(save)) written(save);
    return takenOver;
  }

  function takeOver() {
    apply();
    onTakenOver?.();
  }

  /** Store these fields and apply them at once. */
  function change(patch) {
    save = { ...save, ...patch };
    if (write()) takeOver();
    else apply();
  }

  watchStore(() => {
    if (catchUp()) takeOver();
  });

  return {
    get save() { return save; },
    apply,
    change,
    /**
     * A level is solved: store that, and the one thing it brings.
     *
     * @param {number} levelId
     * @param {string[]} moments what `core/feats.js` saw in this visit
     * @returns {{ isNew: boolean, earned: import('../contracts.js').Earned | null }}
     */
    solved(levelId, moments) {
      // Another tab may have solved the rest of the set, or had the moment already.
      if (catchUp()) takeOver();
      const isNew = !save.solved.includes(levelId);
      const earned = earn({ set: completedSet(save.solved, levelId), moments, feats: save.feats });
      const patch = {};
      if (isNew) patch.solved = [...save.solved, levelId];
      if (earned && 'feat' in earned) patch.feats = [...save.feats, earned.feat];
      if (earned) patch.newest = earned;
      if (Object.keys(patch).length) change(patch);
      return { isNew, earned };
    },
    /**
     * A mat of the child's own is emptied: no level number, only what it may bring.
     *
     * @param {string[]} moments from a visit made with `own`
     * @returns {{ earned: import('../contracts.js').Earned | null }}
     */
    emptiedOwn(moments) {
      if (catchUp()) takeOver();
      const earned = earn({ set: null, moments, feats: save.feats });
      if (earned) change({ feats: [...save.feats, earned.feat], newest: earned });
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
      change({ mats: save.mats.map((kept, i) => (i === place ? clean : kept)) });
      return true;
    },
    /** The half-played level: written at once, for the app may be closed any moment. No screen shows it. */
    keepHalfway(halfway) {
      save = { ...save, halfway };
      if (write()) takeOver();
    },
    /** Hold these fields until `store()`: for what changes often and shows nowhere by itself. */
    keep(patch) {
      save = { ...save, ...patch };
      unstored = true;
    },
    /** Write what was kept, if anything. */
    store() {
      if (unstored && write()) takeOver();
    },
    /** A save that the store has already written: reset or import. */
    replace(next) {
      save = next;
      unstored = false;
      written(next);
      apply();
    },
  };
}
