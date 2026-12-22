/**
 * @file The save as it is now, and what has to hear about a change. Only this
 * file stores it (`platform/store.js` itself writes a reset and an import).
 */

import { loadStore, saveStore } from '../platform/store.js';
import { connectCrashReports } from './crash.js';
import { applyPreferences } from './preferences.js';

/**
 * @param {Parameters<typeof applyPreferences>[2]} parts
 * @param {{ onApplied(save: Object): void, onCrash(): void }} hooks
 *   `onCrash` runs once, when the game crashed while reports are off
 */
export function createState(parts, { onApplied, onCrash }) {
  let save = loadStore();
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

  function write() {
    unstored = false;
    saveStore(save);
  }

  return {
    get save() { return save; },
    apply,
    /** Store these fields and apply them at once. */
    change(patch) {
      save = { ...save, ...patch };
      write();
      apply();
    },
    /** Hold these fields until `store()`: for what changes often and shows nowhere by itself. */
    keep(patch) {
      save = { ...save, ...patch };
      unstored = true;
    },
    /** Write what was kept, if anything. */
    store() {
      if (unstored) write();
    },
    /** A save that the store has already written: reset or import. */
    replace(next) {
      save = next;
      unstored = false;
      apply();
    },
  };
}
