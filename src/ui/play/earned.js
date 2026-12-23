/**
 * @file The part of the card that only an achievement has (docs/fun-plan.md,
 * DS4): its toy, the small picture of a clever moment, and one line that says
 * what the child did.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { sign } from '../base/signs.js';

/** @param {import('../../contracts.js').Earned} earned */
function titleOf(earned) {
  if ('set' in earned) return t('play.earned.room');
  return t(earned.feat === 'again' ? 'play.earned.again' : 'play.earned.think');
}

/** The line is read aloud by a tap on it, like Pip's bubble. */
export function createLine(text, callbacks) {
  if (!callbacks.canReadAloud()) return el('p', { class: 'play-line', text });
  return el('button', {
    class: 'play-line play-line--read', 'data-key': 'read-line', title: t('play.readAloud'),
    onClick: () => callbacks.onReadAloud(text),
  }, [icon('soundOn', 'play'), el('span', { text })]);
}

/**
 * @param {import('../../contracts.js').Earned} earned
 * @param {import('../../contracts.js').Prize} prize
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {{ title: string, node: HTMLElement }}
 */
export function createEarned(earned, prize, callbacks) {
  /** @type {HTMLElement[]} */
  const picture = [el('div', { class: 'play-toy' }, [prize.picture ?? icon('key', 'play')])];
  if ('feat' in earned) picture.push(sign(earned.feat));
  const node = el('div', { class: 'play-earned' }, [
    el('div', { class: 'play-picture' }, picture),
    createLine(t(prize.line), callbacks),
  ]);
  return { title: titleOf(earned), node };
}
