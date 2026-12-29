/**
 * @file The calm end of a tidied room (docs/fun-plan.md, F5). The board shows the
 * evening and the sleeping toy, so the card holds only the line about the room
 * and two ways on, as large and as quiet as each other: stopping is as easy as
 * going on. Neither is yellow, and the focus starts on the card, not on a button.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { createAdded, createMoreTime } from 'pips-engine/ui/play/rest.js';
import { createRest } from './card-rest.js';
import { createLine } from './earned.js';

/**
 * @param {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} result
 *   with a tidied room in `earned`
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {(card: HTMLElement) => void} [onMoreTime] the card has changed: a grown-up added time
 * @returns {{ node: HTMLElement, primary: HTMLElement }} `primary` takes the focus: the card itself
 */
export function createRoomEnd(result, callbacks, onMoreTime = () => {}) {
  const { prize, last } = result;
  const line = t(prize.line);
  const node = el('div', { class: 'card play-card play-end', role: 'dialog', 'aria-label': line, tabindex: '-1' }, []);
  let shown = [];

  const choice = (key, drawing, text, onClick) => el('button', { class: 'btn', 'data-key': key, onClick }, [
    icon(drawing, 'play'), el('span', { text: t(text) }),
  ]);

  /** Next room, or the shelf after the last one. Nothing when the day is used up. */
  function onward(rest) {
    if (rest === 'limit') return [];
    if (!prize.nextRoom) return [choice('shelf', 'shelf', 'play.shelf', callbacks.onShelf)];
    return [choice('next', `room${prize.nextRoom}`, 'play.nextRoom', callbacks.onNext)];
  }

  function fill(rest, added) {
    const nodes = [createLine(line, callbacks)];
    if (rest) nodes.push(createRest(rest, callbacks));
    else if (added) nodes.push(createAdded());
    else if (last) nodes.push(el('p', { class: 'play-note', text: t('play.allDone') }));
    nodes.push(el('div', { class: 'play-choices' }, [
      choice('enough', 'moon', 'play.enough', callbacks.onHome), ...onward(rest),
    ]));
    if (rest === 'limit') nodes.push(createMoreTime(() => callbacks.onMoreTime(goOn)));
    for (const old of shown) old.remove();
    shown = nodes;
    node.append(...nodes);
  }

  /** After the sum: the same card with the next room back. */
  function goOn() {
    fill(null, true);
    onMoreTime(node);
  }

  fill(result.rest, false);
  return { node, primary: node };
}
