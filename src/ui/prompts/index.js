/**
 * @file What app/ puts over the start screen: the one question about sound, the
 * card for when today's play time is up, and the question to a grown-up after a
 * crash.
 */

import './prompts.css';
import { registerMessages, t } from '../../i18n/index.js';
import { openDialog } from '../base/dialog.js';
import { el } from '../base/dom.js';
import { openGate } from '../base/gate.js';
import messages from './messages.js';

registerMessages('prompts', messages);

const DRAWINGS = {
  on: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  off: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16 9.5l5 5M21 9.5l-5 5',
  moon: 'M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5zM15 4h5l-5 5h5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
};

function drawing(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'prompt-icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', DRAWINGS[name]);
  svg.append(path);
  return svg;
}

/**
 * @param {HTMLElement} root
 * @param {{ onLayer(kind: string, onBack: () => void): () => void,
 *           onReadAloud(text: string): void, canReadAloud(): boolean }} callbacks
 */
export function createPrompts(root, { onLayer, onReadAloud, canReadAloud }) {
  let soundCard = null;

  function closeSound() {
    soundCard?.remove();
    soundCard = null;
  }

  /** A dialog that the device's back button also closes. */
  function dialog(label, children) {
    let leave = () => {};
    const opened = openDialog({
      label,
      closeLabel: t('base.close'),
      onClose: () => leave(),
    });
    opened.card.append(el('div', { class: 'prompt' }, children));
    leave = onLayer('prompt', () => opened.close());
    return opened;
  }

  return {
    /** A small card that leaves Play free. @param {(muted: boolean) => void} onAnswer */
    sound(onAnswer) {
      closeSound();
      const answer = (name, icon, muted) => el('button', {
        class: 'btn', 'data-key': `sound-${name}`, onClick: () => onAnswer(muted),
      }, [drawing(icon), el('span', { text: t(`prompts.${name}`) })]);
      soundCard = el('div', { class: 'card prompt-sound', role: 'group', 'aria-label': t('prompts.sound') }, [
        el('p', { text: t('prompts.sound') }),
        answer('yes', 'on', false),
        answer('no', 'off', true),
      ]);
      root.append(soundCard);
    },
    closeSound,
    /** @param {{ onGrownups(): void }} actions the way to more time, behind the sum */
    tired({ onGrownups }) {
      const text = t('prompts.tired');
      const children = [drawing('moon'), el('p', { text })];
      if (canReadAloud()) {
        children.push(el('button', {
          class: 'btn', 'data-key': 'read-aloud', text: t('prompts.readAloud'), onClick: () => onReadAloud(text),
        }));
      }
      const grownups = el('button', { class: 'btn btn--small prompt-grownups', 'data-key': 'grownups' }, [
        drawing('lock'), el('span', { text: t('settings.grownups') }),
      ]);
      children.push(grownups);
      const opened = dialog(text, children);
      grownups.addEventListener('click', () => {
        opened.close();
        // The back button's history needs a moment before the next layer.
        window.setTimeout(onGrownups, 0);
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
            // The back button's history needs a moment before the next layer.
            window.setTimeout(() => {
              let leave = () => {};
              const gate = openGate({ onPass: onYes, onClose: () => leave() });
              leave = onLayer('gate', () => gate.close());
            }, 0);
          },
        }),
      ]);
    },
  };
}
