/** @file What a child and an adult see when the game cannot start. */

import { showNotice } from '../ui/base/notice.js';

/** @param {unknown} error */
export function showStartupError(error) {
  console.error('Pip’s Wind-Ups could not start', error);
  document.getElementById('loading')?.classList.add('is-hidden');
  showNotice('base.startupError');
}
