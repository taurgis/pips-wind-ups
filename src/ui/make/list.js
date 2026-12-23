/**
 * @file The six places for a mat of one's own: a kept mat in small, or "New
 * mat". A kept one can be emptied, and taken back until the child leaves this
 * screen.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { drawMat } from '../base/mini-mat.js';

function place(mat, at, emptied, callbacks) {
  const n = at + 1;
  const open = el('button', {
    class: `btn make-open${mat ? '' : ' is-empty'}`, 'data-key': `place-${at}`,
    'aria-label': mat ? t('make.mat', { n }) : `${t('make.empty')} ${n}`,
    onClick: () => callbacks.onOpen(at),
  }, mat ? [el('span', { class: 'mini-mat' }, [drawMat(mat)])] : [icon('mats', 'make'), el('span', { text: t('make.empty') })]);
  const side = (name, drawing, label, onClick) => el('button', {
    class: 'btn btn--small make-side', 'data-key': `${name}-${at}`, 'aria-label': t(label, { n }), onClick,
  }, [icon(drawing, 'make')]);
  const nodes = [open];
  if (mat) nodes.push(side('clear', 'bin', 'make.clear', () => callbacks.onEmpty(at)));
  else if (emptied) nodes.push(side('takeback', 'undo', 'make.takeBack', () => callbacks.onTakeBack(at)));
  return el('div', { class: 'make-place' }, nodes);
}

/**
 * @param {Object} shown
 * @param {(import('../../contracts-mats.js').Mat | null)[]} shown.mats one to each place
 * @param {number[]} shown.taken the places that can be taken back
 * @param {number} shown.focus the place the child comes from, or has just changed
 * @param {Object} callbacks
 * @returns {{ node: HTMLElement, focus: HTMLElement }}
 */
export function createList({ mats, taken, focus }, callbacks) {
  const places = mats.map((mat, at) => place(mat, at, taken.includes(at), callbacks));
  const back = el('button', {
    class: 'btn make-back', 'data-key': 'back', 'aria-label': t('make.back'), onClick: callbacks.onBack,
  }, [icon('back', 'make')]);
  const node = el('main', { class: 'make-list' }, [
    el('header', { class: 'make-head' }, [back, el('h1', { text: t('make.title') })]),
    el('div', { class: 'make-places' }, places),
  ]);
  return { node, focus: /** @type {HTMLElement} */ (places[focus].children[0]) };
}
