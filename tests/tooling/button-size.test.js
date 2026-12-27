/** No CSS file may make a button smaller than 44 px. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const MINIMUM = 44;
const SIZE = /^(min-|max-)?(width|height|inline-size|block-size)$/;
const BUTTON = /(^|[^\w-])(button\b|\.btn\b|\.btn-|\[role=.?button|\.modal-close\b)/;

// The game's own style sheets, and the screens' of pips-engine, which the game takes.
const css = [...filesIn('src', ['.css']), ...filesIn('node_modules/pips-engine/src/ui', ['.css'])].map((file) => readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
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

/** The declarations of the first rule with exactly this selector. */
const ruleOf = (text, selector) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .find(([, found]) => found.trim() === selector)?.[2] ?? '';
const pixelsOf = (body, name) => Number(new RegExp(`(?:^|[;\\s])${name}\\s*:\\s*(-?[\\d.]+)px`).exec(body)?.[1]);

test('Home is 52 px and takes a tap 64 px wide, Again is 56 px high', () => {
  const play = readFileSync(join(root, 'src/ui/play/play.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const home = ruleOf(play, '.play-top [data-key="home"]');
  const reach = ruleOf(play, '.play-top [data-key="home"]::after');
  const border = 3;
  for (const side of ['width', 'height']) assert.equal(pixelsOf(home, `min-${side}`), 52);
  // The see-through edge starts inside the border, so it gains that much less.
  for (const edge of ['top', 'right', 'bottom', 'left']) assert.equal(52 - 2 * border - 2 * pixelsOf(reach, edge), 64);
  assert.equal(pixelsOf(ruleOf(play, '.play-card .play-again'), 'min-height'), 56);
});
