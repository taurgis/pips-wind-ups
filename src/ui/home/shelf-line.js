/**
 * @file What a toy of the shelf was for: a line that opens by the toy that was
 * tapped, with a tap on it to hear it.
 */

import { t } from '../../i18n/index.js';
import { el, nameToRead } from '../base/dom.js';
import { icon } from '../base/icons.js';

const GAP = 8;

/** @param {import('../../contracts.js').HomeCallbacks} callbacks */
export function createLine(callbacks) {
  const text = el('span', { 'aria-live': 'polite' });
  const speaker = icon('soundOn', 'home');
  const node = el('button', {
    class: 'card home-line', 'data-key': 'line',
    // Speech on iOS must start inside the tap itself.
    onClick: () => {
      if (callbacks.canReadAloud()) callbacks.onReadAloud(text.textContent);
    },
  }, [speaker, text]);
  node.hidden = true;

  return {
    node,
    /** Below the place of the toy, or above it when there is no room below. */
    show(line, place) {
      const readable = callbacks.canReadAloud();
      nameToRead(node, readable ? t('home.readAloud') : null);
      speaker.style.display = readable ? '' : 'none';
      text.textContent = line;
      node.hidden = false;
      const shelf = node.parentElement;
      if (!shelf) return;
      const base = shelf.getBoundingClientRect();
      const box = place.getBoundingClientRect();
      const below = box.bottom - base.top + GAP;
      const top = below + node.offsetHeight <= base.height ? below : box.top - base.top - node.offsetHeight - GAP;
      node.style.top = `${Math.max(0, Math.round(top))}px`;
      // Under the middle of the place, but whole on the page.
      const left = (box.left + box.right) / 2 - base.left - node.offsetWidth / 2;
      node.style.left = `${Math.round(Math.max(0, Math.min(left, base.width - node.offsetWidth)))}px`;
    },
    hide() {
      node.hidden = true;
    },
  };
}
