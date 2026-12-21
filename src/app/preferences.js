/** @file Apply the saved choices to the page, the sound and the board. */

import { detectLocale, setLocale } from '../i18n/index.js';
import { applyCalm } from '../ui/base/calm.js';

/** The quality last given to each board: setting 'auto' again would undo a step down. */
const applied = new WeakMap();

/**
 * @param {Object} save
 * @param {{ audio: import('../contracts.js').Audio, board: import('../contracts.js').Board }} parts
 */
export function applyPreferences(save, { audio, board }) {
  setLocale(save.localeChosen ? save.locale : detectLocale());
  board.setCalm(applyCalm(save.calm));
  document.documentElement.classList.toggle('left-handed', Boolean(save.leftHanded));
  audio.setVolumes(save.volumes);
  audio.setMuted(save.muted);
  if (applied.get(board) !== save.quality) {
    // At the start the engine has picked one itself, which is what 'auto' means.
    if (applied.has(board) || save.quality !== 'auto') board.setQuality(save.quality);
    applied.set(board, save.quality);
  }
}
