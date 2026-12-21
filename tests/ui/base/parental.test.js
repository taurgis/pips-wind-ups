import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_IDS } from '../../../src/i18n/locale-list.js';
import {
  GATE_COOLDOWN_MS, GATE_MAX_DIGITS, challengeWords, createGateState, isCorrect,
  lockSecondsLeft, makeChallenge, registerAttempt,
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

test('three wrong answers lock the gate for a short while', () => {
  let result = { state: createGateState() };
  for (let i = 0; i < 3; i += 1) result = registerAttempt(result.state, false, 1000);
  assert.ok(result.locked);
  assert.equal(lockSecondsLeft(result.state, 1000), GATE_COOLDOWN_MS / 1000);
  assert.equal(lockSecondsLeft(result.state, 1000 + GATE_COOLDOWN_MS), 0);
});
