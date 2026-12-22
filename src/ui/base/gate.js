/**
 * @file The sum in words that stands between a child and a grown-up's choice:
 * a dialog around `parental-gate.js`.
 */

import { getLocale, t } from '../../i18n/index.js';
import { openDialog } from './dialog.js';
import { el } from './dom.js';
import './gate.css';
import {
  challengeWords, createGateState, GATE_MAX_DIGITS, isCorrect, lockSecondsLeft, makeChallenge, registerAttempt,
} from './parental-gate.js';
import './register.js';

/** Wrong answers and the wait, kept between dialogs: closing and opening again skips neither. */
let state = createGateState();

/**
 * @param {{ onPass(): void, onClose?(): void }} handlers `onClose` also runs after a pass
 * @returns {{ close(): void }}
 */
export function openGate({ onPass, onClose }) {
  let challenge = null;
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
    if (lockSecondsLeft(state, Date.now()) > 0) {
      note.textContent = t('base.gate.wait');
      return;
    }
    const right = isCorrect(challenge, input.value.trim());
    const attempt = registerAttempt(state, right, Date.now());
    state = attempt.state;
    if (right) {
      dialog.close();
      onPass();
      return;
    }
    note.textContent = t(attempt.locked ? 'base.gate.wait' : 'base.gate.wrong');
    ask();
  });

  dialog.card.append(form);
  ask();
  dialog.focusInitial();
  return dialog;
}
