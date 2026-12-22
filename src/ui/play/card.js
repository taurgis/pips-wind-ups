/**
 * @file The card after a level. An ordinary level gets a cheer and *Next*; an
 * achievement adds its toy (`earned.js`); "Pip is tired" takes over when the
 * play time is up (`card-rest.js`). The buttons are in `card-actions.js`, and
 * where the card stands is in `card-place.js`.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { createActions } from './card-actions.js';
import { createRest } from './card-rest.js';
import { createEarned } from './earned.js';

/**
 * @param {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} result
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {{ node: HTMLElement, primary: HTMLElement }}
 */
export function createCard(result, callbacks) {
  const { earned, prize, last, rest } = result;
  const won = prize ? createEarned(earned, prize, callbacks) : null;
  const { primary, again } = createActions(result, callbacks);
  const title = won?.title ?? t('play.hooray');

  const children = [el('h2', { text: title })];
  if (won) children.push(won.node);
  if (rest) children.push(createRest(callbacks));
  else if (last) children.push(el('p', { class: 'play-note', text: t('play.allDone') }));
  children.push(primary);
  if (again) children.push(again);

  const node = el('div', { class: `card play-card${won ? ' play-card--won' : ''}`, role: 'dialog', 'aria-label': title }, children);
  return { node, primary };
}
