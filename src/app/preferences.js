/** @file Apply the saved choices to the page, the sound and the board. */

import { detectLocale, setLocale } from '../i18n/index.js';
import { applyCalm } from '../ui/base/calm.js';

/**
 * @param {Object} save
 * @param {Object|null} previous the save these parts got last, null at the start
 * @param {{ audio: import('../contracts.js').Audio, board: import('../contracts.js').Board }} parts
 */
export function applyPreferences(save, previous, { audio, board }) {
  setLocale(save.localeChosen ? save.locale : detectLocale());
  board.setCalm(applyCalm(save.calm));
  document.documentElement.classList.toggle('left-handed', Boolean(save.leftHanded));
  audio.setVolumes(save.volumes);
  audio.setMuted(save.muted);
  // Only a change is passed on: setting 'auto' again would undo a step down. At
  // the start the engine has picked a quality itself, which is what 'auto' means.
  if (save.quality !== (previous?.quality ?? 'auto')) board.setQuality(save.quality);
}
