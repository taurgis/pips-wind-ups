import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import {
  LOCALE_IDS, detectLocale, localeDir, registerMessages, setLocale, t,
} from '../../src/i18n/index.js';
import { TEACH_KEYS } from '../../src/contracts.js';
import { numberWords } from 'pips-engine/i18n/number-words.js';
import { filesIn, root } from '../helpers/files.mjs';

registerMessages('demo', {
  nl: { only: 'alleen nl', hello: 'Hallo {name}' },
  en: { hello: 'Hello {name}', toys: { one: '{count} toy', other: '{count} toys' } },
  ar: { toys: { zero: 'z', one: 'o', two: 't', few: 'f', many: 'm', other: 'x' } },
});

test('all 16 languages of Pocket Forts are known, Arabic from right to left', () => {
  assert.equal(LOCALE_IDS.length, 16);
  assert.equal(localeDir('ar'), 'rtl');
  assert.equal(localeDir('nl'), 'ltr');
});

test('the device language is detected, English when none matches', () => {
  assert.equal(detectLocale({ languages: ['fr-BE', 'nl'] }), 'fr');
  assert.equal(detectLocale({ languages: ['zh-TW'] }), 'zh-Hans');
  assert.equal(detectLocale({ languages: ['sv', 'pt-PT'] }), 'pt');
  assert.equal(detectLocale({ languages: ['sv'] }), 'en');
});

test('a missing text falls back to English, then Dutch, then the key', () => {
  setLocale('de');
  assert.equal(t('demo.hello', { name: 'Pip' }), 'Hello Pip');
  assert.equal(t('demo.only'), 'alleen nl');
  assert.equal(t('demo.nothing'), 'demo.nothing');
});

test('plurals follow the language the text comes from', () => {
  setLocale('en');
  assert.equal(t('demo.toys', { count: 1 }), '1 toy');
  assert.equal(t('demo.toys', { count: 3 }), '3 toys');
  setLocale('ar');
  assert.equal(t('demo.toys', { count: 2 }), 't');
  assert.equal(t('demo.toys', { count: 3 }), 'f');
  setLocale('de'); // no German text: the English forms with English rules
  assert.equal(t('demo.toys', { count: 1 }), '1 toy');
});

test('a French line never breaks before its ! ? : ; or inside « »', () => {
  registerMessages('french', { fr: { shout: 'Où ça ? « Ici » ; là : oui !' } });
  setLocale('fr');
  assert.equal(t('french.shout'), 'Où ça\u00a0? «\u00a0Ici\u00a0»\u00a0; là\u00a0: oui\u00a0!');
});

test('numbers can be written in words in every language', () => {
  for (const locale of LOCALE_IDS) assert.ok(numberWords(42, locale), locale);
});

const files = filesIn('src/ui', ['messages.js']);
const load = async (file) => (await import(pathToFileURL(join(root, file)))).default;
const keys = (value, prefix = '') => Object.entries(value)
  .flatMap(([key, child]) => (typeof child === 'object' ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`]))
  .sort();

test('every messages.js has Dutch and English with the same keys', async () => {
  assert.ok(files.length >= 4);
  for (const file of files) {
    const messages = await load(file);
    assert.deepEqual(keys(messages.nl), keys(messages.en), file);
  }
});

test('every teach key has a line of at most six words', async () => {
  const play = await load('src/ui/play/messages.js');
  for (const locale of ['nl', 'en']) {
    for (const key of TEACH_KEYS) {
      const line = key.split('.').slice(1).reduce((value, part) => value?.[part], play[locale]);
      assert.ok(line, `${locale} ${key}`);
      assert.ok(line.split(/\s+/).length <= 6, `${locale} ${key}: ${line}`);
    }
    assert.ok(play[locale].stuck.split(/\s+/).length <= 6, `${locale} stuck`);
  }
});
