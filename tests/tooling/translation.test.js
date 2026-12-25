/** The game has its own sixteen languages: no page lets a browser translate it, and the device's order counts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { detectLocale } from '../../src/i18n/index.js';
import { LOCALE_IDS } from '../../src/i18n/locale-list.js';
import { applyPreferences } from '../../src/app/preferences.js';
import { privacyPage } from '../../tools/privacy/plugin.mjs';
import { installBrowser } from '../app/fake-browser.js';
import { root } from '../helpers/files.mjs';

const read = (file) => readFileSync(join(root, file), 'utf8');
const PRIVACY_PAGE = privacyPage();

const unlike = (page, lang) => {
  assert.match(page, new RegExp(`<html lang="${lang}" translate="no">`));
  assert.match(page, /<meta name="google" content="notranslate"/);
};

test('every page asks the browser not to translate it', () => {
  unlike(read('index.html'), 'en');
  unlike(PRIVACY_PAGE, 'en');
});

test('the game takes the first language of the device that it speaks', () => {
  assert.equal(detectLocale({ languages: ['nl-BE'] }), 'nl');
  assert.equal(detectLocale({ languages: ['en-US', 'nl'] }), 'en');
  assert.equal(detectLocale({ languages: ['en-US', 'en'] }), 'en');
  assert.equal(detectLocale({ languages: ['sv-SE', 'nl-BE'] }), 'nl');
});

test('the page says which language is on the screen, and a saved choice beats the device', () => {
  installBrowser();
  Object.defineProperty(globalThis, 'navigator', { value: { languages: ['nl-BE', 'en'] }, configurable: true });
  const parts = { audio: { setVolumes() {}, setMuted() {} }, board: null };
  const save = { localeChosen: false, locale: 'en' };
  applyPreferences(save, null, parts);
  assert.equal(document.documentElement.lang, 'nl');
  applyPreferences({ ...save, localeChosen: true, locale: 'ar' }, save, parts);
  assert.equal(document.documentElement.lang, 'ar');
  assert.equal(document.documentElement.dir, 'rtl');
});

/** Run the privacy page's own script on a device with these languages. */
function privacyShown(languages, hash = '') {
  const script = PRIVACY_PAGE.match(/<script>([\s\S]*?)<\/script>/)[1];
  const links = LOCALE_IDS.map((id) => ({ getAttribute: () => id }));
  const sections = LOCALE_IDS.map((id) => ({ id: `t-${id}`, getAttribute: () => 'Privacy' }));
  let asksNot = true;
  const root = { translate: 'no', setAttribute(name, value) { this[name] = value; } };
  const document = {
    documentElement: root,
    getElementsByTagName: (name) => [{ getElementsByTagName: () => (name === 'main' ? sections : links) }],
    getElementById: () => (asksNot ? { parentNode: { removeChild: () => { asksNot = false; } } } : null),
  };
  new Function('window', 'document', 'navigator', 'location', script)(
    { addEventListener() {} }, document, { languages, language: languages[0] }, { hash },
  );
  return { lang: root.lang, translate: root.translate, asksNot };
}

test('the privacy page takes the language asked for, else the first of the device it speaks', () => {
  assert.equal(privacyShown(['nl-BE', 'en']).lang, 'nl');
  assert.equal(privacyShown(['en-US', 'nl']).lang, 'en');
  assert.equal(privacyShown(['sv-SE', 'nl-BE']).lang, 'nl');
  assert.equal(privacyShown(['en-US'], '#fr').lang, 'fr');
});

test('the privacy page may be translated only for somebody who reads none of its languages', () => {
  assert.deepEqual(privacyShown(['nl']), { lang: 'nl', translate: 'no', asksNot: true });
  assert.deepEqual(privacyShown(['sv-SE']), { lang: 'en', translate: 'yes', asksNot: false });
});
