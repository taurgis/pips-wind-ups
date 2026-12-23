/**
 * @file The sum in words that stands between a child and a grown-up's choice:
 * a dialog around `parental-gate.js`, with its own number keys. It has no text
 * field, so no device keyboard opens over it. A real keyboard works too.
 */

import { getLocale, t } from '../../i18n/index.js';
import { openDialog } from './dialog.js';
import { el } from './dom.js';
import './gate.css';
import { icon } from './icons.js';
import {
  challengeWords, createGateState, GATE_MAX_DIGITS, isCorrect, lockSecondsLeft, makeChallenge,
  registerAttempt, toAsciiDigits,
} from './parental-gate.js';
import './register.js';

/**
 * Wrong answers, the wait and the open question, kept between dialogs: closing
 * and opening again changes none of them.
 */
let state = createGateState();
let challenge = null;

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'erase', '0', 'ok'];

/**
 * @param {{ onPass(): void, onClose?(): void }} handlers `onClose` also runs after a pass
 * @returns {{ close(): void }}
 */
export function openGate({ onPass, onClose }) {
  let typed = '';
  let countdown = null;
  let dialog = null;

  const sum = el('strong', { class: 'gate-sum' });
  const question = el('div', { class: 'gate-question', id: 'gate-question' }, [
    el('small', { text: t('base.gate.askMath') }), sum,
  ]);
  // Looks like a field and is read like one, but no keyboard belongs to it.
  const answer = el('div', {
    class: 'gate-answer', role: 'textbox', tabindex: '0', 'aria-readonly': 'true',
    'aria-labelledby': 'gate-question', 'aria-live': 'polite',
  });
  const keys = KEYS.map(keyButton);
  const pad = el('div', { class: 'gate-pad', role: 'group', 'aria-label': t('base.gate.answer') }, keys);
  const note = el('p', { class: 'gate-message', 'aria-live': 'polite' });
  const cancel = el('button', {
    class: 'btn btn--small gate-cancel', 'data-key': 'gate-cancel', onClick: () => dialog.close(),
  }, [icon('back', 'gate'), el('span', { text: t('base.gate.cancel') })]);

  function keyButton(key) {
    const named = key === 'erase' || key === 'ok';
    const button = el('button', {
      class: `btn btn--small gate-key gate-key--${named ? key : 'digit'}`,
      'data-key': `gate-${key}`,
      ...(named ? { 'aria-label': t(`base.gate.${key}`) } : { text: key }),
    }, named ? [icon(key === 'ok' ? 'check' : 'back', 'gate')] : []);
    button.addEventListener('click', (event) => {
      press(key);
      // After a finger or the mouse, Enter on a keyboard means "done", not this key again.
      if (event.detail > 0 && !button.disabled) answer.focus();
    });
    return button;
  }

  const show = () => { answer.textContent = typed || '?'; };

  function ask() {
    challenge ??= makeChallenge();
    // The "?" stays on the line of the "=".
    sum.textContent = `${challengeWords(challenge, getLocale()).words} =\u00a0?`;
    show();
  }

  /** While the wait runs, the keys are off and the seconds count down. */
  function wait() {
    const left = lockSecondsLeft(state, Date.now());
    // A button that is turned off would lose the focus to the page.
    if (left > 0 && keys.includes(/** @type {HTMLButtonElement} */ (document.activeElement))) answer.focus();
    for (const key of keys) key.disabled = left > 0;
    if (left > 0) {
      note.textContent = t('base.gate.locked', { seconds: left });
      countdown ??= setInterval(wait, 500);
    } else if (countdown !== null) {
      clearInterval(countdown);
      countdown = null;
      note.textContent = '';
    }
  }

  function submit() {
    if (!typed) return;
    const right = isCorrect(challenge, typed);
    const attempt = registerAttempt(state, right, Date.now());
    state = attempt.state;
    challenge = null;
    if (right) {
      dialog.close();
      onPass();
      return;
    }
    typed = '';
    ask();
    note.textContent = t('base.gate.wrong', { count: attempt.triesLeft });
    wait();
  }

  function press(key) {
    if (lockSecondsLeft(state, Date.now()) > 0) return;
    if (key === 'ok') {
      submit();
      return;
    }
    if (key === 'erase') typed = typed.slice(0, -1);
    else if (typed.length < GATE_MAX_DIGITS) typed += key;
    show();
  }

  function onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const digit = toAsciiDigits(event.key);
    if (/^\d$/.test(digit)) press(digit);
    else if (event.key === 'Backspace') press('erase');
    // A button that has the focus answers Enter itself.
    else if (event.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') press('ok');
    else return;
    event.preventDefault();
  }

  dialog = openDialog({
    label: t('base.gate.title'),
    closeLabel: t('base.close'),
    cardClass: 'gate-card',
    initialFocus: '.gate-answer',
    onKeyDown,
    onClose: () => {
      clearInterval(countdown);
      onClose?.();
    },
  });

  dialog.card.append(el('div', { class: 'gate' }, [
    el('h2', { text: t('base.gate.title') }), question, answer, pad, note, cancel,
  ]));
  ask();
  wait();
  dialog.focusInitial();
  return dialog;
}
