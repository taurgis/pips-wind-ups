/**
 * The start screen and the shelf share one page, so a rule of the shelf can reach a
 * button of the start screen. That once took the white face off Rooms and Shelf.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStart } from '../../../src/ui/home/start.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** Every selector of the shelf's style sheet, as the classes it asks for. */
const shelfRules = readFileSync(new URL('../../../src/ui/home/shelf.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\{[^{}]*\}/g, ';')
  .split(/[;{},]/)
  .filter((selector) => !selector.includes('@'))
  .map((selector) => ({ selector: selector.trim(), classes: (selector.match(/\.[a-zA-Z][\w-]*/g) ?? []).map((name) => name.slice(1)) }))
  .filter((rule) => rule.classes.length);

test('no rule of the shelf reaches the start screen', () => {
  const browser = installBrowser();
  // Every button it can have: an update is waiting, and the sound is still to be asked about.
  const start = createStart({
    go: () => {},
    callbacks: {
      getState: () => ({
        solved: [], muted: false, soundChosen: false, updateReady: true, evening: true,
        levels: [{ id: 1, room: 1 }],
      }),
    },
  });
  browser.document.body.append(start.node);
  const used = [...start.node.walk()].flatMap((node) => String(node.className || node.getAttribute?.('class') || '').split(' '));
  assert.ok(used.includes('home-go'));
  assert.ok(shelfRules.length > 40, 'the style sheet was read');
  // A rule can only reach an element here when every class it asks for is on this screen.
  const reached = shelfRules.filter((rule) => rule.classes.every((name) => used.includes(name)));
  assert.deepEqual(reached.map((rule) => rule.selector), []);
});
