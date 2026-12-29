/** No CSS file may make a button smaller than 44 px, and the two buttons of this game that have a size of their own keep it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buttonSizeRules } from 'pips-engine/testing/code-rules.js';
import { repo, root } from '../helpers/files.mjs';

buttonSizeRules({ repo });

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
