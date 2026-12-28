/** A mat in small, on the card and in the rooms (docs/fun-plan.md, F4). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { lengthOf } from '../../../src/core/toys.js';
import { setLocale } from '../../../src/i18n/index.js';
import { LEVELS } from '../../../src/levels/index.js';
import '../../../src/ui/base/register.js';
import { LONG_KINDS, drawMat, matName, miniMat } from '../../../src/ui/base/mini-mat.js';
import messages from '../../../src/ui/base/messages.js';
import { createRooms } from '../../../src/ui/home/rooms.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

const classes = (node) => [...node.walk()].map((child) => child.getAttribute?.('class') || child.className).filter(Boolean);
const count = (node, name) => classes(node).filter((own) => own === name).length;

test('the drawing knows which toys are long, as the rules do', () => {
  const kinds = new Set(LEVELS.flatMap((level) => level.toys.map((toy) => toy.kind)));
  for (const kind of [...kinds, 'frog', 'clock', 'music']) assert.equal(LONG_KINDS.includes(kind), lengthOf(kind) === 2, kind);
});

test('a tile for every place on the mat, a shape for every toy, a round one for every sleeper', () => {
  installBrowser();
  for (const level of LEVELS) {
    const picture = drawMat(level);
    assert.equal(count(picture, 'mini-mat-tile'), level.cols * level.rows - (level.holes?.length ?? 0), `level ${level.id}`);
    assert.equal(count(picture, 'mini-mat-toy') + count(picture, 'mini-mat-sleeper'), level.toys.length, `level ${level.id}`);
    assert.equal(count(picture, 'mini-mat-sleeper'), level.toys.filter((toy) => toy.sleep).length, `level ${level.id}`);
  }
});

test('a train lies over its two tiles, whichever way it faces', () => {
  installBrowser();
  const box = (dir, at) => {
    const picture = drawMat({ cols: 3, rows: 3, toys: [{ kind: 'train', at, dir }] });
    const rect = [...picture.walk()].find((child) => child.getAttribute?.('class') === 'mini-mat-toy');
    return ['x', 'y', 'width', 'height'].map((name) => Number(rect.getAttribute(name)));
  };
  assert.deepEqual(box('R', [0, 1]), [1.5, 11.5, 17, 7]);
  assert.deepEqual(box('L', [1, 1]), [1.5, 11.5, 17, 7]);
  assert.deepEqual(box('D', [2, 0]), [21.5, 1.5, 7, 17]);
  assert.deepEqual(box('U', [2, 1]), [21.5, 1.5, 7, 17]);
});

test('one, two or three of three dots are filled, and every mat has a word for them', () => {
  installBrowser();
  setLocale('en');
  for (const dots of [1, 2, 3]) {
    const node = miniMat({ ...LEVELS[0], dots });
    assert.equal(count(node, 'is-filled'), dots);
    assert.equal([...node.walk()].filter((child) => child.getAttribute?.('r') === '3').length, 3);
  }
  assert.equal(matName({ id: 14, dots: 3 }), 'Level 14, Tricky');
  for (const [language, text] of Object.entries(messages)) assert.deepEqual(Object.keys(text.dots), ['1', '2', '3'], language);
});

test('in the rooms an open level shows its mat, and no other level does', () => {
  const browser = installBrowser();
  setLocale('en');
  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14];
  const { node } = createRooms({
    callbacks: { getState: () => ({ levels: LEVELS, solved }), onPlay() {}, onSfx() {}, onLayer: () => () => {} },
    back: browser.document.createElement('button'),
  });
  browser.document.body.append(node);
  browser.find('room-2').click();
  const buttons = [...node.walk()].filter((child) => /home-level /.test(child.className ?? ''));
  assert.equal(buttons.length, 8);
  const open = buttons.filter((button) => count(button, 'mini-mat') === 1);
  assert.deepEqual(open.map((button) => button.getAttribute('data-key')), ['level-13', 'level-15']);
  assert.equal(open[0].getAttribute('aria-label'), matName(LEVELS[12]));
});
