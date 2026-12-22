/**
 * @file The card after a level: the toy for the shelf and what comes next, or
 * "Pip is tired" when the play time is up.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/**
 * @param {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} result
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {{ node: HTMLElement, primary: HTMLElement }}
 */
export function createCard({ picture, isNew, last, rest }, callbacks) {
  const button = (name, drawing, onClick, extra) => el('button', { class: `btn ${extra}`, 'data-key': name, onClick }, [
    icon(drawing, 'play'),
    el('span', { text: t(`play.${name}`) }),
  ]);
  // After the last level there is nothing next: the child goes to see the full shelf.
  let primary;
  if (rest) primary = button('home', 'home', callbacks.onHome, 'btn--primary');
  else if (last) primary = button('shelf', 'shelf', callbacks.onShelf, 'btn--primary');
  else primary = button('next', 'next', callbacks.onNext, 'btn--primary');

  const children = [el('h2', { text: t('play.hooray') })];
  children.push(el('div', { class: 'play-picture' }, [picture ?? icon('key', 'play')]));
  if (isNew) children.push(el('p', { text: t('play.newToy') }));
  if (rest) {
    const text = t('play.tired');
    const row = [icon('moon', 'play'), el('p', { text })];
    if (callbacks.canReadAloud()) {
      row.push(el('button', {
        class: 'btn btn--small', 'data-key': 'read-aloud', 'aria-label': t('play.readAloud'),
        onClick: () => callbacks.onReadAloud(text),
      }, [icon('soundOn', 'play')]));
    }
    children.push(el('div', { class: 'play-tired' }, row));
  } else if (last) {
    children.push(el('p', { text: t('play.allDone') }));
  }
  children.push(primary);
  // No Again when it is time to rest.
  if (!rest) children.push(button('again', 'restart', callbacks.onAgain, 'btn--small play-again'));

  const node = el('div', { class: 'card play-card', role: 'dialog', 'aria-label': t('play.hooray') }, children);
  return { node, primary };
}
