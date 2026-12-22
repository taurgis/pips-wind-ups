import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_IDS } from '../../../src/i18n/locale-list.js';
import {
  GATE_COOLDOWN_MS, GATE_MAX_DIGITS, challengeWords, createGateState, isCorrect,
  lockSecondsLeft, makeChallenge, registerAttempt, toAsciiDigits,
} from '../../../src/ui/base/parental-gate.js';

test('challenges are random, fit the keypad and are written without digits', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i += 1) {
    const challenge = makeChallenge();
    seen.add(`${challenge.kind}${challenge.a}${challenge.b}`);
    assert.ok(String(challenge.answer).length <= GATE_MAX_DIGITS);
    assert.ok(isCorrect(challenge, String(challenge.answer)));
    assert.ok(!isCorrect(challenge, String(challenge.answer + 1)));
    for (const locale of LOCALE_IDS) assert.doesNotMatch(challengeWords(challenge, locale).words, /\d/);
  }
  assert.ok(seen.size > 50);
});

test('every question is a sum: never only a number to copy', () => {
  for (const roll of [0, 0.3, 0.49, 0.5, 0.86, 0.9, 0.999]) {
    const challenge = makeChallenge(() => roll);
    assert.ok(challenge.kind === 'times' || challenge.kind === 'plus', `${roll}: ${challenge.kind}`);
  }
});

test('the digits of an Arabic, Persian, Hindi or Japanese keyboard count too', () => {
  const challenge = { kind: 'plus', a: 20, b: 22, answer: 42 };
  for (const typed of ['42', '٤٢', '۴۲', '४२', '４２']) assert.ok(isCorrect(challenge, typed), typed);
  assert.equal(toAsciiDigits('٠١٢٣٤٥٦٧٨٩ ۰۹ ०९ ０９ a'), '0123456789 09 09 09 a');
  assert.ok(!isCorrect(challenge, '४३'));
  assert.ok(!isCorrect(challenge, '四二'));
});

test('three wrong answers lock the gate for a short while', () => {
  let result = { state: createGateState() };
  for (let i = 0; i < 3; i += 1) result = registerAttempt(result.state, false, 1000);
  assert.ok(result.locked);
  assert.equal(lockSecondsLeft(result.state, 1000), GATE_COOLDOWN_MS / 1000);
  assert.equal(lockSecondsLeft(result.state, 1000 + GATE_COOLDOWN_MS), 0);
});
