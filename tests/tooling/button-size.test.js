/** No CSS file may make a button smaller than 44 px. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const MINIMUM = 44;
const SIZE = /^(min-|max-)?(width|height|inline-size|block-size)$/;
const BUTTON = /(^|[^\w-])(button\b|\.btn\b|\.btn-|\[role=.?button|\.modal-close\b)/;

const css = filesIn('src', ['.css']).map((file) => readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
/** Custom properties that are a plain pixel value, so `var(--x)` can be read. */
const variables = new Map(css.flatMap((text) => [...text.matchAll(/(--[\w-]+)\s*:\s*([\d.]+)px\s*;/g)].map((m) => [m[1], m[2]])));

/** The sizes of button rules that are under the minimum. */
function tooSmall(text) {
  const found = [];
  for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const targets = selector.split(',').map((part) => part.trim().split(/[\s>+~]+/).pop());
    // A part inside a button (an icon, a ::before) is not the button.
    if (!targets.some((part) => BUTTON.test(part) && !part.includes('::'))) continue;
    for (const declaration of body.split(';')) {
      const [name, ...rest] = declaration.split(':');
      if (!SIZE.test(name.trim())) continue;
      const value = rest.join(':').replace(/var\((--[\w-]+)[^)]*\)/g, (all, key) => (variables.has(key) ? `${variables.get(key)}px` : all));
      for (const [, number, unit] of value.matchAll(/([\d.]+)(px|rem|em)\b/g)) {
        const pixels = Number(number) * (unit === 'px' ? 1 : 16);
        if (pixels > 0 && pixels < MINIMUM) found.push(`${selector.trim()} { ${declaration.trim()} }`);
      }
    }
  }
  return found;
}

test(`no button is smaller than ${MINIMUM} px`, () => {
  assert.deepEqual(css.flatMap(tooSmall), []);
});

test('the check itself notices a small button', () => {
  assert.equal(tooSmall('.btn--tiny { height: 32px; }').length, 1);
  assert.equal(tooSmall('.hud button { min-width: 2rem }').length, 1);
  assert.equal(tooSmall('.btn .icon { width: 20px; } .btn { min-height: var(--button-small); }').length, 0);
});

test('the base button is 64 px', () => {
  assert.equal(variables.get('--button'), '64');
});
