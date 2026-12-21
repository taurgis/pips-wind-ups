/**
 * @file The save as it is now, and what has to hear about a change.
 */

import { loadStore, saveStore } from '../platform/store.js';
import { connectCrashReports } from './crash.js';
import { applyPreferences } from './preferences.js';

/**
 * @param {Parameters<typeof applyPreferences>[1]} parts
 * @param {{ onApplied(save: Object): void, onCrash(): void }} hooks
 *   `onCrash` runs once, when the game crashed while reports are off
 */
export function createState(parts, { onApplied, onCrash }) {
  let save = loadStore();
  const crash = connectCrashReports(() => save, onCrash);

  function apply() {
    applyPreferences(save, parts);
    crash.apply();
    onApplied(save);
  }

  return {
    get save() { return save; },
    apply,
    /** Store these fields and apply them at once. */
    change(patch) {
      save = { ...save, ...patch };
      saveStore(save);
      apply();
    },
    /** A save that the store has already written: reset or import. */
    replace(next) {
      save = next;
      apply();
    },
  };
}
