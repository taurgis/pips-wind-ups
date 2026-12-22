/**
 * @file The save as it is now, and what has to hear about a change. Only this
 * file stores it (`platform/store.js` itself writes a reset and an import).
 * Another tab may store it too: its save is taken over, never written over.
 */

import { loadStore, readStored, saveStore, watchStore } from '../platform/store.js';
import { connectCrashReports } from './crash.js';
import { mergeSaves } from './merge-saves.js';
import { applyPreferences } from './preferences.js';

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

  watchStore(() => {
    if (catchUp()) takeOver();
  });

  return {
    get save() { return save; },
    apply,
    /** Store these fields and apply them at once. */
    change(patch) {
      save = { ...save, ...patch };
      if (write()) takeOver();
      else apply();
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
