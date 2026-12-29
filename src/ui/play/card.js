/**
 * @file The card after a level. An ordinary level gets a cheer and *Next*; an
 * achievement adds its toy (`earned.js`); a break or a used-up day adds its
 * words (`card-rest.js`). The buttons are in `card-actions.js`, and where the
 * card stands is in `card-place.js`. A tidied room has a calm end of its own
 * (`room-end.js`).
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { createActions } from './card-actions.js';
import { createAdded, createMoreTime } from 'pips-engine/ui/play/rest.js';
import { createRest } from './card-rest.js';
import { createEarned } from './earned.js';
import { createRoomEnd } from './room-end.js';

/**
 * @param {Parameters<import('../../contracts.js').PlayUi['solved']>[0]} result
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @param {(primary: HTMLElement) => void} [onMoreTime] the card has changed: a grown-up added time
 * @returns {{ node: HTMLElement, primary: HTMLElement }}
 */
export function createCard(result, callbacks, onMoreTime = () => {}) {
  const { earned, prize } = result;
  if (prize && earned && 'set' in earned) return createRoomEnd(result, callbacks, onMoreTime);
  const won = prize ? createEarned(earned, prize, callbacks) : null;
  const title = won?.title ?? t('play.hooray');

  /** What stands below the achievement, and changes when a grown-up adds time. */
  function lower(rest, added) {
    const { primary, below } = createActions({ ...result, rest }, callbacks);
    const nodes = [];
    if (rest) nodes.push(createRest(rest, callbacks));
    else if (added) nodes.push(createAdded());
    else if (result.last) nodes.push(el('p', { class: 'play-note', text: t('play.allDone') }));
    nodes.push(primary);
    if (below) nodes.push(below);
    if (rest === 'limit') nodes.push(createMoreTime(() => callbacks.onMoreTime(goOn)));
    return { nodes, primary };
  }

  let below = lower(result.rest, false);
  const head = [el('h2', { text: title }), ...(won ? [won.node] : [])];
  const look = `${won ? ' play-card--won' : ''}${result.choice && !result.last ? ' play-card--mats' : ''}`;
  const node = el('div', { class: `card play-card${look}`, role: 'dialog', 'aria-label': title }, [
    ...head, ...below.nodes,
  ]);

  /** The same card with Next back. The title and the toy stay as they are. */
  function goOn() {
    for (const old of below.nodes) old.remove();
    below = lower(null, true);
    node.append(...below.nodes);
    onMoreTime(below.primary);
  }

  return { node, primary: below.primary };
}
