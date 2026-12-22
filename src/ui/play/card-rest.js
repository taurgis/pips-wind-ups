/** @file "Pip is tired": what the card says when the play time is up. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/** @param {import('../../contracts.js').PlayCallbacks} callbacks */
export function createRest(callbacks) {
  const text = t('play.tired');
  const row = [icon('moon', 'play'), el('p', { text })];
  if (callbacks.canReadAloud()) {
    row.push(el('button', {
      class: 'btn btn--small', 'data-key': 'read-aloud', 'aria-label': t('play.readAloud'),
      onClick: () => callbacks.onReadAloud(text),
    }, [icon('soundOn', 'play')]));
  }
  return el('div', { class: 'play-tired' }, row);
}
