/**
 * @file The buttons of the card after a level: one large one, and below it Again.
 * With two mats open (docs/fun-plan.md, F4) both are shown in small: the next
 * one on the large button, the other one beside Again. Where the level has a
 * wish (F3), Again shows the toy with a party hat and its keys.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { dotsWord, matName, miniMat } from '../base/mini-mat.js';
import { wishArt, wishLine } from './wish.js';

/**
 * @param {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} result
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {{ primary: HTMLElement, below: HTMLElement | null }}
 */
export function createActions({ prize, last, rest, choice, wish, own }, callbacks) {
  const button = (name, drawing, onClick, extra, mat) => el('button', { class: `btn ${extra}`, 'data-key': name, onClick }, [
    ...(mat ? [miniMat(mat)] : []),
    icon(drawing, 'play'),
    el('span', { text: t(`play.${name}`) }),
  ]);
  // After the last level there is nothing next: the child goes to see the shelf.
  const over = rest === 'limit';
  const two = over || last ? null : choice ?? null;
  let primary;
  if (over) primary = button('home', 'home', callbacks.onHome, 'btn--primary');
  // A mat of the child's own: once more, or back to making it.
  else if (own) primary = button('again', 'again', callbacks.onAgain, 'btn--primary');
  else if (last) primary = button('shelf', 'shelf', callbacks.onShelf, 'btn--primary');
  // After a tidied room, Next shows the drawing of the room that comes.
  else primary = button('next', prize?.nextRoom ? `room${prize.nextRoom}` : 'next', callbacks.onNext, 'btn--primary', two?.next);
  // Home alone when the day is used up. A break leaves the rest: playing on is allowed.
  if (over) return { primary, below: null };
  if (own) return { primary, below: button('change', 'pencil', callbacks.onChange, 'btn--small play-again') };
  const again = button('again', 'again', callbacks.onAgain, 'btn--small play-again');
  if (wish) offerWish(again, wish);
  if (!two) return { primary, below: again };

  primary.setAttribute('aria-label', `${t('play.next')}: ${matName(two.next)}`);
  const other = el('button', {
    class: 'btn btn--small play-other', 'data-key': 'other', 'aria-label': matName(two.other), onClick: callbacks.onOther,
  }, [miniMat(two.other), el('span', { text: dotsWord(two.other) })]);
  return { primary, below: el('div', { class: 'play-others' }, [other, again]) };
}

/** Pip's wish on Again: its pictures above the drawing and the word. */
function offerWish(again, wish) {
  const { key, vars } = wishLine(wish);
  again.classList.add('play-again--wish');
  // The name starts with what is seen: the number of a parade, then the word.
  const seen = wish.kind === 'parade' ? `${wish.count} ${t('play.again')}` : t('play.again');
  again.setAttribute('aria-label', `${seen}: ${t(key, vars)}`);
  const word = el('span', { class: 'play-again-word' }, [...again.children]);
  again.replaceChildren(wishArt(wish), word);
}
