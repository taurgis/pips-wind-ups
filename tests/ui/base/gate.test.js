/** The real sum: its keys, a real keyboard, the wait and the question that stays. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../../../src/i18n/index.js';
import { openGate } from '../../../src/ui/base/gate.js';
import { GATE_COOLDOWN_MS } from '../../../src/ui/base/parental-gate.js';
import { installDom } from '../settings/fake-dom.js';
import { solveSum, typeSum } from '../settings/harness.js';

/** Open the sum on a fresh page. */
function open(context) {
  const document = installDom();
  setLocale('en');
  const seen = { passed: false, closed: false };
  const gate = openGate({ onPass: () => { seen.passed = true; }, onClose: () => { seen.closed = true; } });
  context.after(() => gate.close());
  const all = () => [...document.body.walk()];
  const byClass = (name) => all().find((node) => node.className.split(' ').includes(name));
  const key = (name) => all().find((node) => node.getAttribute('data-key') === `gate-${name}`);
  const asked = () => byClass('gate-sum').textContent;
  return {
    document, seen, gate, all, byClass, key, asked,
    right: () => solveSum(asked()),
    /** A number that is not the answer. */
    wrong: () => String(Number(solveSum(asked())) + 1),
    type: (typed) => typeSum(document, typed),
    /** As a real keyboard would: one key, with the focus where it is. */
    keyboard(...pressed) {
      for (const name of pressed) document.dispatch('keydown', { key: name });
    },
    note: () => byClass('gate-message').textContent,
    typed: () => byClass('gate-answer').textContent,
  };
}

/** One wrong answer in a dialog that is closed again. */
function failOnce(context) {
  const sum = open(context);
  sum.type(sum.wrong());
  const note = sum.note();
  sum.gate.close();
  return note;
}

test('three wrong answers spread over three dialogs give the wait, which counts down', (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 1_000_000 });
  assert.match(failOnce(context), /Try again! \(2 left\)/);
  assert.match(failOnce(context), /\(1 left\)/);
  assert.match(failOnce(context), /Try again in 30\ss/);

  const sum = open(context);
  assert.match(sum.note(), /in 30\ss/, 'closing and opening skips nothing');
  for (const name of ['1', '0', 'erase', 'ok']) assert.equal(sum.key(name).disabled, true, `key ${name}`);
  sum.type(sum.right());
  sum.keyboard(...sum.right(), 'Enter');
  assert.equal(sum.seen.passed, false, 'even the right answer has to wait');

  context.mock.timers.tick(10_000);
  assert.match(sum.note(), /in 20\ss/);
  context.mock.timers.tick(GATE_COOLDOWN_MS - 10_000);
  assert.equal(sum.note(), '');
  assert.equal(sum.key('ok').disabled, false);
  sum.type(sum.right());
  assert.equal(sum.seen.passed, true);
  assert.equal(sum.seen.closed, true);
});

test('a right answer starts the count again', (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 2_000_000 });
  failOnce(context);
  failOnce(context);
  const sum = open(context);
  sum.type(sum.right());
  assert.equal(sum.seen.passed, true);
  assert.match(failOnce(context), /\(2 left\)/);
  const last = open(context);
  last.type(last.right());
});

test('the question stays until it is answered', (context) => {
  context.mock.method(Math, 'random', () => 0.99);
  const first = open(context);
  const asked = first.asked();
  first.gate.close();

  context.mock.method(Math, 'random', () => 0);
  const again = open(context);
  assert.equal(again.asked(), asked, 'no other question by closing');
  again.type(again.wrong());
  assert.notEqual(again.asked(), asked, 'a wrong answer gives a new one');
  assert.equal(again.typed(), '?');
  again.type(again.right());
  assert.equal(again.seen.passed, true);
});

test('Arabic, Hindi, Persian and full-width digits of a keyboard pass', (context) => {
  for (const zero of ['٠', '۰', '०', '０']) {
    const sum = open(context);
    const digits = [...sum.right()].map((digit) => String.fromCharCode(zero.charCodeAt(0) + Number(digit)));
    sum.keyboard(...digits);
    assert.equal(sum.typed(), sum.right(), 'shown as the keys show them');
    sum.keyboard('Enter');
    assert.equal(sum.seen.passed, true, zero);
  }
});

test('Backspace erases, and an empty answer is not a try', (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 3_000_000 });
  const sum = open(context);
  for (let i = 0; i < 5; i += 1) sum.key('ok').click();
  assert.equal(sum.note(), '');
  sum.keyboard('1', '2', 'Backspace');
  assert.equal(sum.typed(), '1');
  sum.keyboard('2', '3', '4', 'a');
  assert.equal(sum.typed(), '123', 'three digits at most');
  sum.key('erase').click();
  assert.equal(sum.typed(), '12');
});

test('Enter on a button that has the focus is left to that button', (context) => {
  const sum = open(context);
  sum.keyboard(...sum.right());
  sum.byClass('gate-cancel').focus();
  sum.keyboard('Enter');
  assert.equal(sum.seen.passed, false);
  sum.byClass('gate-cancel').click();
  assert.equal(sum.seen.closed, true);
  assert.equal(sum.seen.passed, false);
});

test('there is no text field, so no device keyboard can open', (context) => {
  const sum = open(context);
  const tags = sum.all().map((node) => node.tagName);
  assert.ok(!tags.includes('INPUT') && !tags.includes('TEXTAREA'));
  assert.ok(sum.all().every((node) => node.getAttribute('contenteditable') === null));
  assert.equal(sum.document.activeElement, sum.byClass('gate-answer'));
  assert.equal(sum.byClass('gate-answer').getAttribute('aria-labelledby'), sum.byClass('gate-question').getAttribute('id'));
});
