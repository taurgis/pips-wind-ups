/**
 * @file A wish from Pip (docs/fun-plan.md, F3): the toy with its party hat and
 * its keys, as the card shows it on Again, and the small strip beside Pip while
 * the wish is on. Each drive uses up a key. A parade has no keys: it shows its
 * hats and how many toys have to drive.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';

/** @typedef {import('../../contracts.js').WishOffer} WishOffer */

/** The message key of Pip's line for a wish, and what it fills in. @param {WishOffer} wish */
export const wishLine = (wish) => ({ key: `play.wish.${wish.kind}`, vars: { n: wish.count } });

/** A used key is only an outline, so it reads from shape as well as colour. */
const keyDrawing = (used) => icon('windkey', 'play', used ? 'play-key is-used' : 'play-key');

/**
 * The pictures of a wish: for a toy that goes first, itself and its keys; for a
 * parade, a row of hats and the number.
 *
 * @param {WishOffer} wish
 * @param {number} [left] keys that are left; all of them by default
 */
export function wishArt(wish, left = wish.count) {
  if (wish.kind === 'parade') {
    return el('span', { class: 'play-wish-art' }, [icon('parade', 'play'), el('span', { class: 'play-wish-count', dir: 'ltr', text: `${wish.count}` })]);
  }
  const keys = Array.from({ length: wish.count }, (_, i) => keyDrawing(i >= left));
  return el('span', { class: 'play-wish-art' }, [
    el('span', { class: 'play-wish-toy' }, [wish.picture ?? icon('hat', 'play')]),
    el('span', { class: 'play-wish-keys', dir: 'ltr' }, keys),
  ]);
}

/**
 * The strip beside Pip. A tap on it is a tap on Pip: he says the wish again.
 *
 * @param {() => void} onAsk
 */
export function createWishStrip(onAsk) {
  const node = el('button', { class: 'card play-wish', 'data-key': 'wish', onClick: onAsk });
  node.hidden = true;
  /** What the strip was drawn for, so that a new drawing comes only with a change. */
  let drawn = '';

  return {
    node,
    /** @param {import('../../contracts.js').WishView | null} wish */
    show(wish) {
      node.hidden = !wish;
      if (!wish) return;
      const state = `${wish.kind} ${wish.count} ${wish.left} ${wish.state}`;
      if (state === drawn) return;
      drawn = state;
      node.classList.toggle('is-granted', wish.state === 'granted');
      const { key, vars } = wishLine(wish);
      const keys = wish.left === null ? '' : ` ${t('play.wish.keys', { count: wish.left })}`;
      node.setAttribute('aria-label', `${t(key, vars)}${keys}`);
      node.replaceChildren(wishArt(wish, wish.left ?? undefined), ...(wish.state === 'granted' ? [icon('check', 'play')] : []));
    },
  };
}
