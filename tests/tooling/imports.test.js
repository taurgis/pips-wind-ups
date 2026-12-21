/** The import rules of docs/architecture.md section 3. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

/** What each part of src/ may import, besides itself. main.js and app/ may import everything. */
const SHARED = ['core/', 'levels/', 'i18n/', 'contracts.js'];
const RULES = {
  core: [],
  levels: [],
  i18n: [],
  render: SHARED,
  audio: SHARED,
  platform: SHARED,
  input: [...SHARED, 'render/scene/'],
  ui: ['ui/base/', 'i18n/', 'contracts.js'],
};
const PACKAGES = { render: ['three'], platform: ['@sentry/', 'virtual:pwa-register'], app: ['three'] };

const source = (file) => readFileSync(join(root, file), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');

const importsOf = (text) => [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]);

/** The part a file belongs to; a feature folder in ui/ is a part of its own. */
function partOf(path) {
  const [first, second] = path.split('/');
  if (first === 'ui') return { name: 'ui', own: `ui/${second}/` };
  return { name: first, own: `${first}/` };
}

function breaches(file, specifiers) {
  const path = file.replace(/^src\//, '');
  if (path === 'main.js' || path.startsWith('app/')) return [];
  if (path === 'polyfills.js' || path === 'contracts.js') return specifiers;
  const { name, own } = partOf(path);
  return specifiers.filter((specifier) => {
    if (!specifier.startsWith('.')) return !(PACKAGES[name] ?? []).some((pkg) => specifier.startsWith(pkg));
    const target = posix.join(posix.dirname(path), specifier);
    return !target.startsWith(own) && !(RULES[name] ?? []).some((allowed) => target.startsWith(allowed));
  });
}

test('every file in src/ keeps to the import rules', () => {
  const wrong = filesIn('src', ['.js'])
    .flatMap((file) => breaches(file, importsOf(source(file))).map((specifier) => `${file} imports ${specifier}`));
  assert.deepEqual(wrong, []);
});

test('the check itself notices a breach', () => {
  assert.deepEqual(breaches('src/core/rules.js', ['three', '../i18n/index.js', './solver.js']), ['three', '../i18n/index.js']);
  assert.deepEqual(breaches('src/ui/play/index.js', ['../home/index.js', '../base/dom.js']), ['../home/index.js']);
  assert.deepEqual(breaches('src/render/scene/BoardScene.js', ['../../audio/index.js', '../toys/a.js', 'three']), ['../../audio/index.js']);
});

test('core/ and levels/ use no DOM and no Math.random()', () => {
  const wrong = [...filesIn('src/core', ['.js']), ...filesIn('src/levels', ['.js'])]
    .filter((file) => /\b(document|window|navigator|localStorage)\s*[.[]|Math\.random/.test(source(file)));
  assert.deepEqual(wrong, []);
});

test('only the store touches browser storage, and nobody clears it', () => {
  const files = filesIn('src', ['.js']);
  assert.deepEqual(files.filter((file) => /localStorage/.test(source(file))), ['src/platform/store.js']);
  assert.deepEqual(files.filter((file) => /localStorage\??\.clear\s*\(/.test(source(file))), []);
});
