/** A full-screen message with a Reload button, for when the game cannot go on as it should. */

import { t } from '../../i18n/index.js';
import './register.js';
import { pipEmblem } from './brand.js';
import { el } from './dom.js';

/**
 * @param {string} key message key
 * @param {{ detail?: string, closable?: boolean }} [more] a small line for a grown-up who is asked what was wrong (not a text
 *   to translate), and a button that takes the notice away
 * @returns {HTMLElement} the notice; remove it to take it away
 */
export function showNotice(key, { detail, closable = false } = {}) {
  const node = el('div', { class: 'notice', role: 'alert' }, [
    pipEmblem(),
    el('p', { text: t(key) }),
    ...(detail ? [el('p', { class: 'notice-detail', text: detail, dir: 'ltr' })] : []),
    el('button', { class: 'btn', text: t('base.reload'), onClick: () => window.location.reload() }),
    ...(closable ? [el('button', { class: 'btn', text: t('base.close'), onClick: () => node.remove() })] : []),
  ]);
  document.body.appendChild(node);
  return node;
}
