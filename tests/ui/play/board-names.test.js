/** The names of the buttons over the mat: every level, every language, and no two alike. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import { LOCALE_IDS, setLocale, t } from '../../../src/i18n/index.js';
import { LEVELS } from '../../../src/levels/index.js';
import { boardStops, happened } from '../../../src/ui/play/board-names.js';

const at = () => ({ x: 0, y: 0 });
const stopsOf = (session) => boardStops({ level: session.level, position: session.position, canGo: session.canGo(), at });

test('every level has a name of its own for every toy, in every language', (test_) => {
  test_.after(() => setLocale('en'));
  for (const locale of LOCALE_IDS) {
    setLocale(locale);
    for (const level of LEVELS) {
      const session = createSession(level);
      const stops = stopsOf(session);
      assert.equal(stops.length, level.toys.length, `level ${level.id}`);
      const words = stops.map((stop) => stop.name);
      assert.equal(new Set(words).size, words.length, `${locale} level ${level.id}: ${words.join(' / ')}`);
      const toy = session.hint();
      words.push(t('board.board'), happened(level, session.tap(toy)));
      for (const word of words) assert.doesNotMatch(word, /[{}]|board\./, `${locale}: ${word}`);
    }
  }
});

test('a name says the place, the toy, its way and whether it can go', (test_) => {
  test_.after(() => setLocale('en'));
  setLocale('en');
  const session = createSession(LEVELS[0]);
  for (const stop of stopsOf(session)) {
    assert.match(stop.name, /^Row \d+, column \d+: \w[\w -]*, facing (up|down|left|right)/);
    assert.equal(stop.name.endsWith('can go'), session.canGo().includes(stop.toy), stop.name);
  }
  setLocale('en');
  const sleeper = createSession(LEVELS[3]);
  assert.ok(stopsOf(sleeper).some((stop) => stop.name.includes(', asleep')), 'a sleeper says so');
});

test('after a tap it is said what left, or what was in the way', (test_) => {
  test_.after(() => setLocale('en'));
  setLocale('en');
  const session = createSession(LEVELS[1]);
  const stuck = LEVELS[1].toys.map((_, i) => i).find((i) => !session.canGo().includes(i) && !LEVELS[1].toys[i].sleep);
  assert.match(happened(LEVELS[1], session.tap(stuck)), /^Bump: .+ into .+$/);
  assert.match(happened(LEVELS[1], session.tap(session.hint())), /^Gone: /);
  assert.equal(happened(LEVELS[1], { type: 'ignored' }), '');
});
