/** The privacy page: one text per language, and only what the build really does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LOCALE_IDS } from '../../src/i18n/locale-list.js';
import { privacyPage } from '../../tools/privacy/plugin.mjs';
import { root } from '../helpers/files.mjs';

const dsn = (host) => `https://publickey@${host}/1`;
const BUILDS = {
  without: privacyPage(''),
  us: privacyPage(dsn('o1.ingest.us.sentry.io')),
  eu: privacyPage(dsn('o1.ingest.de.sentry.io')),
};
const sections = (page) => page.match(/<section [\s\S]*?<\/section>/g);
const links = (page) => [...page.matchAll(/<a [^>]*href="(https:[^"]+)"/g)].map((found) => found[1]);

test('every build has one section and one menu link for every language of the game', () => {
  for (const page of Object.values(BUILDS)) {
    for (const id of LOCALE_IDS) {
      assert.equal(page.split(`<section id="t-${id}" lang="${id}"`).length, 2, `section ${id}`);
      assert.equal(page.split(`data-lang="${id}"`).length, 2, `link ${id}`);
    }
    assert.equal(sections(page).length, LOCALE_IDS.length);
    assert.match(page, /<a href="mailto:[^"]+">/, 'a way to write to the person responsible');
    assert.doesNotMatch(page, /<!--/, 'no mark is left');
  }
});

test('every language names the complaint body, the date and the way back', () => {
  for (const section of Object.values(BUILDS).flatMap(sections)) {
    assert.match(section, /dataprotectionauthority\.be/);
    assert.match(section, /\d{4}-\d{2}-\d{2}/);
    assert.match(section, /<a class="back" href="\.\/">/);
  }
});

test('without a Sentry address the page says nothing about crash reports', () => {
  assert.doesNotMatch(BUILDS.without, /sentry/i);
  // Who, the device and the rights: no list, no fourth heading.
  for (const section of sections(BUILDS.without)) {
    assert.equal((section.match(/<h2>/g) || []).length, 3);
    assert.doesNotMatch(section, /<li>/);
  }
});

test('with one, every language names the receiver and how long reports are kept', () => {
  for (const section of [BUILDS.us, BUILDS.eu].flatMap(sections)) {
    assert.match(section, /Sentry ?[(（]Functional Software, Inc\.[)）]/);
    assert.match(section, /<li>[^<]*90[^<]*<\/li>/);
  }
});

test('the country is the one the address stores in', () => {
  const english = (page) => sections(page).find((section) => section.startsWith('<section id="t-en"'));
  assert.match(english(BUILDS.us), /in the United States\./);
  assert.match(english(BUILDS.eu), /in the European Union\./);
  assert.doesNotMatch(BUILDS.eu, /United States|États-Unis/);
  assert.equal(privacyPage(dsn('o1.ingest.sentry.io')), BUILDS.us);
  assert.throws(() => privacyPage(dsn('sentry.example.org')), /cannot say where/);
});

test('the page loads nothing from elsewhere and works without its script', () => {
  for (const page of Object.values(BUILDS)) {
    assert.doesNotMatch(page, /<(script|img|iframe)[^>]+src=|<link[^>]+href="https?:|@import|url\(/);
    assert.match(page, /\.one section \{ display: none; \}/, 'sections are only hidden once the script has run');
    assert.ok(links(page).every((link) => link.startsWith('https://')));
  }
});

test('the README points at the page', () => {
  assert.match(readFileSync(join(root, 'README.md'), 'utf8'), /pips-wind-ups\/privacy\.html/);
});
