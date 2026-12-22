/** @file The buttons of the card after a level. */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/**
 * @param {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} result
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {{ primary: HTMLElement, again: HTMLElement | null }}
 */
export function createActions({ prize, last, rest }, callbacks) {
  const button = (name, drawing, onClick, extra) => el('button', { class: `btn ${extra}`, 'data-key': name, onClick }, [
    icon(drawing, 'play'),
    el('span', { text: t(`play.${name}`) }),
  ]);
  // After the last level there is nothing next: the child goes to see the shelf.
  const over = rest === 'limit';
  let primary;
  if (over) primary = button('home', 'home', callbacks.onHome, 'btn--primary');
  else if (last) primary = button('shelf', 'shelf', callbacks.onShelf, 'btn--primary');
  // After a tidied room, Next shows the drawing of the room that comes.
  else primary = button('next', prize?.nextRoom ? `room${prize.nextRoom}` : 'next', callbacks.onNext, 'btn--primary');
  // No Again when the day is used up. A break leaves both: playing on is allowed.
  return { primary, again: over ? null : button('again', 'restart', callbacks.onAgain, 'btn--small play-again') };
}
