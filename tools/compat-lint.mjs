/**
 * Browser floor: Safari/iOS 15 (also Chrome/Edge 111, Firefox 114).
 * Checks sources and, after `npm run build`, the bundle:
 *  - public/unsupported.js parses as ES5;
 *  - no APIs or CSS newer than Safari 15, and CSS without nesting;
 *  - index.html keeps the unsupported fallback before the module script;
 *  - the bundle parses as ES2021 without top-level await, and dist/ is complete.
 *
 * Run: npm run lint:compat [distDir]
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, process.argv[2] ?? 'dist');
const failures = [];
const fail = (message) => failures.push(message);
const read = (file) => readFileSync(file, 'utf8');
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

function walk(dir, extension, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, extension, out);
    else if (entry.name.endsWith(extension)) out.push(path);
  }
  return out;
}

const JS_BANS = [
  [/\bstructuredClone\s*\(/, 'structuredClone'],
  [/\.(findLast|findLastIndex|toSorted|toReversed|toSpliced)\s*\(/, 'array method from Safari 15.4 or 16'],
  [/\bArray\.fromAsync\s*\(/, 'Array.fromAsync'],
  [/\bcrypto\.randomUUID\s*\(/, 'crypto.randomUUID'],
  [/\.showModal\s*\(/, '<dialog>.showModal'],
  [/\b(Object|Map)\.groupBy\s*\(/, 'groupBy'],
  [/\bPromise\.withResolvers\s*\(/, 'Promise.withResolvers'],
  [/\.(symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\s*\(/, 'new Set methods'],
  [/\bIterator\.from\s*\(/, 'iterator helpers'],
  [/\bRegExp\.escape\s*\(/, 'RegExp.escape'],
  // The bundler turns such a literal into RegExp('…'), which only throws when it
  // runs, so parsing the bundle does not find it.
  [/\(\?<[=!]/, 'regular expression lookbehind (Safari 16.4)'],
];

const CSS_BANS = [
  [/\btext-wrap\s*:/, 'text-wrap'],
  [/light-dark\s*\(/, 'light-dark()'],
  [/@starting-style\b/, '@starting-style'],
  [/\bfield-sizing\s*:/, 'field-sizing'],
  [/\b\d+(\.\d+)?(dvh|svh|lvh|dvw|svw|lvw)\b/, 'dvh/svh units'],
  [/:has\(/, ':has()'],
  [/@container\b/, 'container queries'],
  [/color-mix\s*\(|oklch\s*\(/, 'color-mix() or oklch()'],
];

function checkJs(label, text) {
  for (const [pattern, name] of JS_BANS) {
    if (pattern.test(text)) fail(`${label}: newer than Safari 15: ${name}`);
  }
}

function checkCss(label, source) {
  const css = stripComments(source);
  for (const [pattern, name] of CSS_BANS) {
    if (pattern.test(css)) fail(`${label}: newer than Safari 15: ${name}`);
  }
  if (/backdrop-filter/.test(css) && !/-webkit-backdrop-filter/.test(css)) {
    fail(`${label}: backdrop-filter needs the -webkit- prefix too`);
  }
  const atRules = []; // one entry per open block
  let selector = '';
  for (const char of css) {
    if (char === '{') {
      if (atRules.length && !atRules[atRules.length - 1]) fail(`${label}: CSS nesting at "${selector.trim()}"`);
      atRules.push(selector.trim().startsWith('@'));
      selector = '';
    } else if (char === '}' || char === ';') {
      if (char === '}') atRules.pop();
      selector = '';
    } else {
      selector += char;
    }
  }
}

function checkEs5(label, source) {
  try {
    acorn.parse(source, { ecmaVersion: 5, sourceType: 'script' });
  } catch (error) {
    fail(`${label}: not ES5: ${error.message}`);
  }
}

function checkShell(label, html) {
  const fallback = html.match(/<script[^>]*src=["'][^"']*unsupported\.js["'][^>]*>/);
  const bundle = html.match(/<script[^>]*type=["']module["'][^>]*>/);
  if (!fallback) fail(`${label}: <script src="./unsupported.js"> is missing`);
  else if (/\b(async|defer)\b/.test(fallback[0])) fail(`${label}: unsupported.js may not be async or defer`);
  if (!bundle) fail(`${label}: the module script is missing`);
  else if (/\basync\b/.test(bundle[0])) fail(`${label}: the module script may not be async`);
}

function checkSources() {
  const src = join(root, 'src');
  for (const file of walk(src, '.js')) checkJs(relative(root, file), stripComments(read(file)));
  for (const file of walk(src, '.css')) checkCss(relative(root, file), read(file));
  checkEs5('public/unsupported.js', read(join(root, 'public/unsupported.js')));

  const html = read(join(root, 'index.html'));
  checkShell('index.html', html);
  for (const id of ['loading', 'unsupported']) {
    if (!html.includes(`id="${id}"`)) fail(`index.html: #${id} is missing`);
  }
  for (const needed of ['viewport-fit=cover', '<noscript>']) {
    if (!html.includes(needed)) fail(`index.html: ${needed} is missing`);
  }
  for (const match of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) checkCss('index.html <style>', match[1]);
  if (!read(join(root, 'src/main.js')).includes('__PIP_UNSUPPORTED__')) {
    fail('src/main.js: the __PIP_UNSUPPORTED__ guard is missing');
  }
  const targets = read(join(root, 'vite.config.js')).match(/target:\s*\[([^\]]+)\]/)?.[1] ?? '';
  if (!targets.includes('safari15') || !/es20(15|16|17|18|19|20|21)\b/.test(targets)) {
    fail('vite.config.js: build.target must hold safari15 and at most es2021');
  }
}

function hasTopLevelAwait(node) {
  if (!node || typeof node.type !== 'string') return false;
  if (node.type === 'AwaitExpression' || (node.type === 'ForOfStatement' && node.await)) return true;
  if (/Function/.test(node.type)) return false;
  return Object.values(node).some((value) => (Array.isArray(value)
    ? value.some(hasTopLevelAwait) : hasTopLevelAwait(value)));
}

function checkBundle() {
  for (const needed of ['index.html', 'unsupported.js', 'sw.js', 'manifest.webmanifest']) {
    if (!existsSync(join(dist, needed))) return fail(`dist/${needed} is missing. Run npm run build first.`);
  }
  for (const file of walk(dist, '.js')) {
    const label = relative(root, file);
    const source = read(file);
    const isModule = label.includes('assets');
    try {
      const tree = acorn.parse(source, { ecmaVersion: 2021, sourceType: isModule ? 'module' : 'script' });
      if (isModule && hasTopLevelAwait(tree)) fail(`${label}: top-level await`);
    } catch (error) {
      fail(`${label}: not ES2021: ${error.message}`);
    }
    checkJs(label, source); // not stripped: comment removal breaks minified code
  }
  for (const file of walk(dist, '.css')) checkCss(relative(root, file), read(file));
  checkShell('dist/index.html', read(join(dist, 'index.html')));
  checkEs5('dist/unsupported.js', read(join(dist, 'unsupported.js')));

  const worker = read(join(dist, 'sw.js'));
  const precached = [...worker.matchAll(/\{url:"([^"]+)",revision:/g)].map((match) => match[1]);
  if (!precached.length) fail('dist/sw.js: the precache list is empty');
  if (new Set(precached).size !== precached.length) fail('dist/sw.js: a file is precached twice');
  const manifest = JSON.parse(read(join(dist, 'manifest.webmanifest')));
  for (const file of [...precached, ...manifest.icons.map((icon) => icon.src)]) {
    if (!existsSync(join(dist, file))) fail(`dist/${file} is listed but missing`);
  }
  return undefined;
}

checkSources();
checkBundle();

if (failures.length) {
  console.error('COMPAT LINT FAILURES (floor: Safari/iOS 15):');
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log('COMPAT LINT OK: floor Safari/iOS 15, sources and bundle checked');
