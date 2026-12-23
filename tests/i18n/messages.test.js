import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { LOCALE_IDS } from '../../src/i18n/index.js';
import { TEACH_KEYS } from '../../src/contracts.js';
import { filesIn, root } from '../helpers/files.mjs';

const files = filesIn('src/ui', ['messages.js']);
const load = async (file) => (await import(pathToFileURL(join(root, file)))).default;

const isPlural = (value) => typeof value === 'object' && typeof value.other === 'string';

/** Every text of one language by its key; a plural stays together as one entry. */
function texts(value, prefix = '', out = new Map()) {
  for (const [key, child] of Object.entries(value)) {
    if (typeof child === 'object' && !isPlural(child)) texts(child, `${prefix}${key}.`, out);
    else out.set(`${prefix}${key}`, child);
  }
  return out;
}

/** The plural forms a whole number of minutes or toys can ask for in one language. */
function categories(locale) {
  const rules = new Intl.PluralRules(locale);
  return new Set(Array.from({ length: 201 }, (_, n) => rules.select(n)));
}

const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort().join(' ');

test('every messages.js speaks all 16 languages, without a missing or extra key', async () => {
  assert.equal(files.length, 6);
  for (const file of files) {
    const messages = await load(file);
    assert.deepEqual(Object.keys(messages).sort(), [...LOCALE_IDS].sort(), file);
    const english = [...texts(messages.en).keys()].sort();
    for (const locale of LOCALE_IDS) {
      assert.deepEqual([...texts(messages[locale]).keys()].sort(), english, `${file} ${locale}`);
      for (const [key, text] of texts(messages[locale])) {
        const forms = isPlural(text) ? Object.values(text) : [text];
        for (const form of forms) assert.ok(typeof form === 'string' && form.trim(), `${file} ${locale} ${key} is empty`);
      }
    }
  }
});

test('every plural has the forms its language needs', async () => {
  for (const file of files) {
    const messages = await load(file);
    for (const [key, text] of texts(messages.en)) {
      if (!isPlural(text)) continue;
      for (const locale of LOCALE_IDS) {
        const own = texts(messages[locale]).get(key);
        const needed = [...categories(locale)];
        // A language with one form only may write a plain text.
        if (!isPlural(own)) assert.deepEqual(needed, ['other'], `${file} ${locale} ${key} needs ${needed}`);
        else for (const form of needed) assert.ok(own[form], `${file} ${locale} ${key}.${form} is missing`);
      }
    }
  }
});

test('every translation keeps the placeholders of the English text', async () => {
  for (const file of files) {
    const messages = await load(file);
    for (const [key, english] of texts(messages.en)) {
      const wanted = placeholders(isPlural(english) ? english.other : english);
      for (const locale of LOCALE_IDS) {
        const own = texts(messages[locale]).get(key);
        // "one minute" and "two minutes" can be words; the open forms need the number.
        const forms = isPlural(own) ? [own.other, ...(own.few ? [own.few] : []), ...(own.many ? [own.many] : [])] : [own];
        for (const form of forms) assert.equal(placeholders(form), wanted, `${file} ${locale} ${key}: ${form}`);
      }
    }
  }
});

test('Pip says no more than six words in any language', async () => {
  const play = await load('src/ui/play/messages.js');
  const keys = [...TEACH_KEYS.map((key) => key.replace(/^play\./, '')), 'stuck', 'stuckRoad', 'sleeper', 'try', 'tired'];
  for (const locale of LOCALE_IDS) {
    const all = texts(play[locale]);
    for (const key of keys) {
      // Chinese and Japanese are not written in words; a short line has few signs.
      const line = all.get(key);
      if (locale === 'zh-Hans' || locale === 'ja') assert.ok(line.length <= 20, `${locale} ${key}: ${line}`);
      else assert.ok(line.split(/\s+/).filter((word) => /\p{L}|\d/u.test(word)).length <= 6, `${locale} ${key}: ${line}`);
    }
  }
});

test('what Pip says of a mat of one\u2019s own is at most six words', async () => {
  const make = await load('src/ui/make/messages.js');
  const keys = ['start', 'works', 'turn', 'tooFull', 'allAsleep', 'capsFull', 'noRoom', 'lastOne'];
  for (const locale of LOCALE_IDS) {
    const all = texts(make[locale]);
    for (const key of keys) {
      const line = all.get(key);
      if (locale === 'zh-Hans' || locale === 'ja') assert.ok(line.length <= 20, `${locale} ${key}: ${line}`);
      else assert.ok(line.split(/\s+/).filter((word) => /\p{L}|\d/u.test(word)).length <= 6, `${locale} ${key}: ${line}`);
    }
  }
});

test('Pip is just as tired on the start screen as after a level', async () => {
  const play = await load('src/ui/play/messages.js');
  const prompts = await load('src/ui/prompts/messages.js');
  for (const locale of LOCALE_IDS) assert.equal(prompts[locale].tired, play[locale].tired, locale);
});
