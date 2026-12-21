/**
 * @file The sum in words that stands between a child and a grown-up's choice:
 * a dialog around `parental-gate.js`.
 */

import { getLocale, t } from '../../i18n/index.js';
import { openDialog } from './dialog.js';
import { el } from './dom.js';
import './gate.css';
import { challengeWords, GATE_COOLDOWN_MS, GATE_MAX_DIGITS, isCorrect, makeChallenge } from './parental-gate.js';
import './register.js';

const TRIES = 3;
/** Kept between dialogs, so that closing and opening again does not skip the wait. */
let blockedUntil = 0;

/**
 * @param {{ onPass(): void, onClose?(): void }} handlers `onClose` also runs after a pass
 * @returns {{ close(): void }}
 */
export function openGate({ onPass, onClose }) {
  let challenge = null;
  let wrong = 0;
  const question = el('p', { class: 'gate-question' });
  const note = el('p', { 'aria-live': 'polite' });
  const input = el('input', {
    class: 'gate-input', type: 'text', inputmode: 'numeric', autocomplete: 'off',
    maxlength: String(GATE_MAX_DIGITS), 'aria-label': t('base.gate.title'),
  });
  const ok = el('button', { class: 'btn', type: 'submit', text: t('base.gate.ok') });
  const form = el('form', { class: 'gate' }, [el('h2', { text: t('base.gate.title') }), question, input, ok, note]);

  function ask() {
    challenge = makeChallenge();
    const { words, kind } = challengeWords(challenge, getLocale());
    question.textContent = kind === 'type' ? t('base.gate.type', { number: words }) : t('base.gate.sum', { sum: words });
    input.value = '';
  }

  const dialog = openDialog({
    label: t('base.gate.title'), closeLabel: t('base.close'), initialFocus: '.gate-input', onClose,
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (Date.now() < blockedUntil) {
      note.textContent = t('base.gate.wait');
      return;
    }
    if (isCorrect(challenge, input.value.trim())) {
      dialog.close();
      onPass();
      return;
    }
    wrong += 1;
    note.textContent = t('base.gate.wrong');
    if (wrong >= TRIES) {
      wrong = 0;
      blockedUntil = Date.now() + GATE_COOLDOWN_MS;
      note.textContent = t('base.gate.wait');
    }
    ask();
  });

  dialog.card.append(form);
  ask();
  dialog.focusInitial();
  return dialog;
}
