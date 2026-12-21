/**
 * @file STUB for package C2: a dialog with one setting.
 */

import './settings.css';
import { registerMessages, t } from '../../i18n/index.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import messages from './messages.js';

registerMessages('settings', messages);

/**
 * @param {HTMLElement} _root dialogs are mounted on the body
 * @param {import('../../contracts.js').SettingsCallbacks} callbacks
 * @returns {import('../../contracts.js').Screen}
 */
export function createSettings(_root, callbacks) {
  let dialog = null;

  return {
    open() {
      const calm = el('button', { class: 'btn' });
      const label = () => {
        const on = Boolean(callbacks.getSave().calm);
        calm.textContent = `${t('settings.calm')}: ${t(on ? 'settings.on' : 'settings.off')}`;
        calm.setAttribute('aria-pressed', String(on));
      };
      calm.addEventListener('click', () => {
        callbacks.onChange({ calm: !callbacks.getSave().calm });
        label();
      });
      label();
      dialog = openDialog({
        label: t('settings.title'),
        closeLabel: t('base.close'),
        onClose: () => {
          dialog = null;
          callbacks.onClose();
        },
      });
      dialog.card.append(el('div', { class: 'settings' }, [el('h2', { text: t('settings.title') }), calm]));
    },
    close() {
      dialog?.close();
    },
  };
}
