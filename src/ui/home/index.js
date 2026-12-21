/**
 * @file STUB for package C1: the start screen with one large Play button.
 * C1 adds the rooms and the shelf.
 */

import './home.css';
import { registerMessages, t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import messages from './messages.js';

registerMessages('home', messages);

/**
 * @param {HTMLElement} root
 * @param {import('../../contracts.js').HomeCallbacks} callbacks
 * @returns {import('../../contracts.js').Screen}
 */
export function createHome(root, callbacks) {
  let node = null;

  function close() {
    node?.remove();
    node = null;
  }

  function open(name) {
    close();
    const { solved, muted, updateReady, levels } = callbacks.getState();
    const next = levels.find((level) => !solved.includes(level.id)) ?? levels[0];
    const play = el('button', { class: 'btn btn--primary', text: t('home.play'), onClick: () => callbacks.onPlay(next.id) });
    const row = [
      el('button', {
        class: 'btn', text: t(muted ? 'home.soundOn' : 'home.soundOff'),
        onClick: () => {
          callbacks.onSound(!muted);
          open(name);
        },
      }),
      el('button', { class: 'btn', text: t('home.settings'), onClick: callbacks.onSettings }),
    ];
    if (updateReady) row.push(el('button', { class: 'btn', text: t('home.update'), onClick: callbacks.onUpdate }));
    node = el('main', { class: 'home' }, [
      el('h1', { text: t('home.title') }),
      play,
      el('div', { class: 'home-row' }, row),
    ]);
    root.append(node);
    play.focus();
  }

  return { open, close };
}
