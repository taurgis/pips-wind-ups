/** @file Apply the saved choices to the page, the sound and the board. */

import { isExtraClear } from 'pips-engine/ui/base/contrast.js';
import { detectLocale, setLocale } from '../i18n/index.js';
import { applyCalm, isCalm } from '../ui/base/calm.js';

/**
 * @param {Object} save
 * @param {Object|null} previous the save these parts got last, null at the start
 * @param {{ audio: import('../contracts.js').Audio, board: import('../contracts.js').Board | null }} parts
 *   `board` is null until it is made, after the start screen is drawn
 */
export function applyPreferences(save, previous, { audio, board }) {
  setLocale(save.localeChosen ? save.locale : detectLocale());
  applyCalm(save.calm);
  document.documentElement.classList.toggle('left-handed', Boolean(save.leftHanded));
  audio.setVolumes(save.mix);
  audio.setMuted(save.muted);
  if (board) applyToBoard(save, board, previous);
}

/**
 * The choices the board needs; also for one that is made after they were applied.
 *
 * @param {Object} save
 * @param {import('../contracts.js').Board} board
 * @param {Object|null} [previous] the save this board got last, none for a new one
 */
export function applyToBoard(save, board, previous = null) {
  board.setCalm(isCalm());
  board.setExtraClear(isExtraClear(save.extraClear));
  // Only a change is passed on: setting 'auto' again would undo a step down. At
  // the start the engine has picked a quality itself, which is what 'auto' means.
  if (save.quality !== (previous?.quality ?? 'auto')) board.setQuality(save.quality);
}
