/**
 * @file What app/ puts over the start screen: the card for when today's play time
 * is up, and the question to a grown-up after a crash.
 */

import './prompts.css';
import { registerMessages, t } from '../../i18n/index.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openGate } from '../base/gate.js';
import { icon } from '../base/icons.js';
import { openLayer } from '../base/layer.js';
import messages from './messages.js';

registerMessages('prompts', messages);

/**
 * @param {HTMLElement} root
 * @param {{ onLayer(kind: string, onBack: () => void): () => void,
 *           onReadAloud(text: string): void, canReadAloud(): boolean }} callbacks
 */
export function createPrompts({ onLayer, onReadAloud, canReadAloud }) {
  /** A dialog that the device's back button also closes. */
  function dialog(label, children) {
    const opened = openLayer(onLayer, 'prompt', (leave) => openDialog({
      label,
      closeLabel: t('base.close'),
      onClose: leave,
    }));
    opened.card.append(el('div', { class: 'prompt' }, children));
    return opened;
  }

  return {
    /** @param {{ onGrownups(): void }} actions the way to more time, behind the sum */
    tired({ onGrownups }) {
      const text = t('prompts.tired');
      const children = [icon('moon', 'prompt'), el('p', { text })];
      if (canReadAloud()) {
        children.push(el('button', {
          class: 'btn', 'data-key': 'read-aloud', text: t('prompts.readAloud'), onClick: () => onReadAloud(text),
        }));
      }
      const grownups = el('button', { class: 'btn btn--small prompt-grownups', 'data-key': 'grownups' }, [
        icon('lock', 'prompt'), el('span', { text: t('base.grownups') }),
      ]);
      children.push(grownups);
      const opened = dialog(text, children);
      grownups.addEventListener('click', () => {
        opened.close();
        onGrownups();
      });
    },
    /** @param {{ onYes(): void, onNo(): void }} answers the yes comes after the sum */
    crash({ onYes, onNo }) {
      const opened = dialog(t('prompts.crashTitle'), [
        el('h2', { text: t('prompts.crashTitle') }),
        el('p', { text: t('prompts.crashText') }),
        el('button', {
          class: 'btn', 'data-key': 'crash-no', text: t('prompts.crashNo'),
          onClick: () => {
            opened.close();
            onNo();
          },
        }),
        el('button', {
          class: 'btn', 'data-key': 'crash-yes', text: t('prompts.crashYes'),
          onClick: () => {
            opened.close();
            openLayer(onLayer, 'gate', (leave) => openGate({ onPass: onYes, onClose: leave }));
          },
        }),
      ]);
    },
  };
}
