/** What the settings write is what the next visit reads. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/settings/messages.js';
import { loadStore, saveStore } from '../../../src/platform/store.js';
import { freshSave, setUp } from './harness.js';

test('every setting survives a reload', () => {
  const ui = setUp();
  ui.settings.open('settings');
  for (const key of ['sound', 'calm', 'readAloud', 'leftHanded', 'language']) ui.press(key);
  ui.press('lang-de');
  ui.enterCorner();
  for (const key of ['limit-45', 'break-10', 'tab-game', 'quality-balanced', 'tab-about', 'crash']) ui.press(key);

  const kept = new Map();
  window.localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
  };
  saveStore(ui.app.save);
  const next = loadStore();
  const chosen = {
    muted: false, soundChosen: true, calm: true, readAloud: false, leftHanded: true,
    locale: 'de', localeChosen: true, quality: 'balanced', crashReports: true, crashPromptDismissed: true,
    parental: { limitMin: 45, breakEvery: 10 },
  };
  for (const [field, value] of Object.entries(chosen)) {
    assert.deepEqual(next[field], value, field);
    assert.notDeepEqual(freshSave()[field], value, `${field} was changed by the test`);
  }
});

test('Dutch and English have the same texts', () => {
  const keys = (locale) => Object.keys(messages[locale]).sort();
  assert.deepEqual(keys('nl'), keys('en'));
});
