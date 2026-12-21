/** The texts of the play screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEACH_KEYS } from '../../../src/contracts.js';
import messages from '../../../src/ui/play/messages.js';

/** Every text of one language as [dotted key, text]. */
const texts = (tree, path = 'play') => Object.entries(tree).flatMap(([name, value]) => (
  typeof value === 'string' ? [[`${path}.${name}`, value]] : texts(value, `${path}.${name}`)
));
// A placeholder is a number, so it counts as a word.
const words = (text) => text.split(/\s+/).filter((part) => /[\p{L}\p{N}]/u.test(part)).length;

for (const locale of ['nl', 'en']) {
  test(`every ${locale} line has at most six words`, () => {
    assert.deepEqual(texts(messages[locale]).filter(([, text]) => words(text) > 6), []);
  });

  test(`every teach key has a ${locale} text`, () => {
    const known = new Set(texts(messages[locale]).map(([key]) => key));
    assert.deepEqual(TEACH_KEYS.filter((key) => !known.has(key)), []);
  });
}

test('Dutch and English have the same keys', () => {
  const keys = (locale) => texts(messages[locale]).map(([key]) => key).sort();
  assert.deepEqual(keys('nl'), keys('en'));
});
