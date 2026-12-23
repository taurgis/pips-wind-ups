/**
 * @file What app/ puts over the start screen: the card for when today's play time
 * is up, and the question to a grown-up after a crash. The sum that the card after
 * a level asks for more time is here too.
 */

import './prompts.css';
import { getLocale, registerMessages, t } from '../../i18n/index.js';
import { EXTRA_MINUTES } from '../../shared/play-time.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openGate } from '../base/gate.js';
import { icon } from '../base/icons.js';
import { openLayer } from '../base/layer.js';
import messages from './messages.js';

registerMessages('prompts', messages);

/**
 * @param {{ onLayer(kind: string, onBack: () => void): () => void,
 *           onReadAloud(text: string): void, canReadAloud(): boolean }} callbacks
 */
export function createPrompts({ onLayer, onReadAloud, canReadAloud }) {
  /** A dialog that the device's back button also closes. */
  function dialog(label, children, look = 'prompt') {
    const opened = openLayer(onLayer, 'prompt', (leave) => openDialog({
      label,
      closeLabel: t('base.close'),
      onClose: leave,
    }));
    opened.card.append(el('div', { class: look }, children));
    return opened;
  }

  /** A button that closes the card it is on, and then does its work. */
  function closing(opened, button, then) {
    button.addEventListener('click', () => {
      opened().close();
      then();
    });
    return button;
  }

  const labelled = (key, drawing, text, look = 'btn--small') => el('button', { class: `btn ${look}`, 'data-key': key }, [
    icon(drawing, 'prompt'), el('span', { text }),
  ]);

  return {
    /** @param {() => void} onPass runs only after the right answer */
    askGrownUp(onPass) {
      openLayer(onLayer, 'gate', (leave) => openGate({ onPass, onClose: leave }));
    },
    /** @param {{ onMoreTime(): void }} actions the way to more time, behind the sum */
    tired({ onMoreTime }) {
      let card = null;
      const text = t('prompts.tired');
      /** @type {Element[]} */
      const children = [icon('moon', 'prompt'), el('p', { text })];
      if (canReadAloud()) {
        children.push(el('button', {
          class: 'btn', 'data-key': 'read-aloud', text: t('prompts.readAloud'), onClick: () => onReadAloud(text),
        }));
      }
      children.push(closing(() => card, labelled('more-time', 'lock', t('base.rest.more')), onMoreTime));
      card = dialog(text, children);
    },
    /** A grown-up gave more time on the card above. @param {{ onPlay(): void }} actions */
    added({ onPlay }) {
      let card = null;
      const text = t('base.rest.added', { count: EXTRA_MINUTES });
      card = dialog(text, [
        icon('clock', 'prompt'),
        el('p', { text }),
        closing(() => card, labelled('rest-play', 'play', t('prompts.play'), 'btn--primary'), onPlay),
      ]);
    },
    /** @param {{ onGrownups(): void, onNo(): void }} answers the switch is in the grown-ups corner */
    crash({ onGrownups, onNo }) {
      let card = null;
      const text = t('prompts.crashPrompt');
      card = dialog(text, [
        el('p', { text }),
        // What is sent and to whom, readable at the moment of the question. A new tab keeps the game.
        el('a', {
          class: 'prompt-link', 'data-key': 'privacy', href: `./privacy.html#${getLocale()}`,
          target: '_blank', rel: 'noopener', text: t('prompts.privacyLink'),
        }),
        // Side by side where there is room, so that a phone on its side does not scroll.
        el('div', { class: 'prompt-answers' }, [
          closing(() => card, el('button', { class: 'btn', 'data-key': 'crash-no', text: t('prompts.crashDismiss') }), onNo),
          closing(() => card, labelled('crash-open', 'lock', t('prompts.crashOpen'), ''), onGrownups),
        ]),
      ], 'prompt prompt--words');
    },
  };
}
