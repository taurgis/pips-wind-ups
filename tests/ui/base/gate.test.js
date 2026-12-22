/** The wait after three wrong answers cannot be skipped by closing the sum. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { openGate } from '../../../src/ui/base/gate.js';
import { GATE_COOLDOWN_MS } from '../../../src/ui/base/parental-gate.js';
import { installDom } from '../settings/fake-dom.js';

const WAIT = /Wait a little/;
const WRONG = /That is not it/;

/**
 * Open the sum, answer it once and close it again. With `Math.random` held at
 * 0.9 the question is "type ninety".
 */
function answerOnce(context, typed) {
  const document = installDom();
  setLocale('en');
  context.mock.method(Math, 'random', () => 0.9);
  let passed = false;
  const gate = openGate({ onPass: () => { passed = true; } });
  const all = [...document.body.walk()];
  all.find((node) => node.className === 'gate-input').value = typed;
  all.find((node) => node.className === 'gate').dispatch('submit');
  const note = all.find((node) => node.getAttribute('aria-live')).textContent;
  gate.close();
  return { note, passed };
}

test('three wrong answers spread over three dialogs give the wait', (context) => {
  context.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  assert.match(answerOnce(context, '1').note, WRONG);
  assert.match(answerOnce(context, '2').note, WRONG);
  assert.match(answerOnce(context, '3').note, WAIT);

  const during = answerOnce(context, '90');
  assert.equal(during.passed, false, 'even the right answer has to wait');
  assert.match(during.note, WAIT);

  context.mock.timers.setTime(1_000_000 + GATE_COOLDOWN_MS);
  assert.equal(answerOnce(context, '90').passed, true);
});

test('a right answer starts the count again', (context) => {
  context.mock.timers.enable({ apis: ['Date'], now: 2_000_000 });
  answerOnce(context, '1');
  answerOnce(context, '2');
  assert.equal(answerOnce(context, '90').passed, true);
  assert.match(answerOnce(context, '1').note, WRONG);
  assert.match(answerOnce(context, '2').note, WRONG);
});
