/** The "your browser needs an update" text speaks every language of the game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LOCALES } from '../../src/i18n/locale-list.js';
import { root } from '../helpers/files.mjs';

/** Run the script on a browser that has nothing, and read what it puts on the page. */
function shownFor(language) {
  const nodes = { h1: {}, p: {} };
  const attributes = {};
  const unsupported = {
    getElementsByTagName: (name) => [nodes[name]],
    setAttribute: (name, value) => { attributes[name] = value; },
    appendChild() {},
  };
  const document = {
    createElement: () => ({}),
    getElementById: (id) => (id === 'unsupported' ? unsupported : null),
  };
  const source = readFileSync(join(root, 'public/unsupported.js'), 'utf8');
  new Function('window', 'document', 'navigator', source)({ console }, document, { languages: [language] });
  return { title: nodes.h1.textContent, text: nodes.p.textContent, ...attributes };
}

test('every language of the game has its own text', () => {
  const titles = LOCALES.map(({ id }) => shownFor(id).title);
  assert.ok(titles.every(Boolean));
  assert.equal(new Set(titles).size, LOCALES.length);
});

test('Arabic is shown from right to left, and an unknown language gets English', () => {
  assert.equal(shownFor('ar-EG').dir, 'rtl');
  assert.equal(shownFor('sv-SE').title, shownFor('en-GB').title);
});
