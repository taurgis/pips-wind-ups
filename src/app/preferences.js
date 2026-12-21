/** @file Apply the saved choices to the page, the sound and the board. */

import { detectLocale, setLocale } from '../i18n/index.js';
import { applyCalm } from '../ui/base/calm.js';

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
  if (save.quality !== 'auto') board.setQuality(save.quality);
}
