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
  new Function('window', 'document', 'navigator', source)({ console }, document, { languages: [language].flat() });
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

/** Run the script on a browser that can do everything, and give it a way to lose a file. */
function working(language) {
  const nodes = { h1: {}, p: {} };
  const attributes = {};
  const added = [];
  const unsupported = {
    getElementsByTagName: (name) => [nodes[name]],
    setAttribute: (name, value) => { attributes[name] = value; },
    appendChild: (node) => added.push(node),
  };
  const document = {
    createElement: () => ({ noModule: false, getContext: () => ({}), replaceChildren() {}, style: {} }),
    getElementById: (id) => (id === 'unsupported' ? unsupported : added.find((node) => node.id === id) ?? null),
  };
  const listeners = [];
  let reloads = 0;
  const window = {
    console,
    Promise,
    PointerEvent: class {},
    ResizeObserver: class {},
    matchMedia: () => ({ addEventListener() {} }),
    addEventListener: (type, fn, capture) => listeners.push({ type, fn, capture }),
    location: { reload: () => { reloads += 1; } },
  };
  const source = readFileSync(join(root, 'public/unsupported.js'), 'utf8');
  new Function('window', 'document', 'navigator', source)(window, document, { languages: [language] });
  return {
    window,
    listeners,
    added,
    fail: (target) => listeners.forEach(({ fn }) => fn({ target })),
    shown: () => ({ title: nodes.h1.textContent, text: nodes.p.textContent, ...attributes }),
    reloads: () => reloads,
  };
}

const BUNDLE = { tagName: 'SCRIPT', type: 'module' };

test('a game file that does not arrive brings a message and a Reload button, once', () => {
  const page = working('nl-NL');
  assert.equal(page.window.__PIP_UNSUPPORTED__, undefined);
  // Only the capture phase hears a script element fail.
  assert.deepEqual(page.listeners.map(({ type, capture }) => [type, capture]), [['error', true]]);
  page.fail(BUNDLE);
  page.fail(BUNDLE);
  assert.equal(page.shown().title, 'Laden is niet gelukt');
  assert.deepEqual(page.added.map((node) => node.textContent), ['Opnieuw laden']);
  page.added[0].onclick();
  assert.equal(page.reloads(), 1);
});

test('other errors leave the loading screen alone', () => {
  const page = working('nl-NL');
  for (const target of [page.window, { tagName: 'IMG' }, { tagName: 'SCRIPT', type: '' }, undefined]) page.fail(target);
  assert.equal(page.shown().title, undefined);
  assert.deepEqual(page.added, []);
});

test('the loading message speaks every language of the game', () => {
  const titles = LOCALES.map(({ id }) => {
    const page = working(id);
    page.fail(BUNDLE);
    assert.ok(page.shown().text, id);
    assert.ok(page.added[0].textContent, id);
    assert.equal(page.shown().dir, id === 'ar' ? 'rtl' : undefined, id);
    return page.shown().title;
  });
  assert.ok(titles.every(Boolean));
  assert.equal(new Set(titles).size, LOCALES.length);
});

test('a second language counts when the first is not spoken, and the screen says which it shows', () => {
  assert.equal(shownFor(['sv-SE', 'nl-BE']).lang, 'nl');
  assert.equal(shownFor(['en-US', 'nl']).lang, 'en');
  assert.equal(shownFor('zh-TW').lang, 'zh-Hans');
});
