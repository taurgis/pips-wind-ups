/** The play screen at the end of a tidied room: where its card takes room, and the evening. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../../src/levels/index.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import '../../../src/ui/base/register.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function screen() {
  const browser = installBrowser();
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => false, leftHanded: () => false, getHint: () => null, locate: () => ({ x: 0, y: 0 }),
  });
  ui.start(LEVELS[7]);
  const end = () => ui.solved({
    isNew: true, last: false, rest: null, earned: { set: 1 },
    prize: { picture: null, line: 'play.earned.done.1', nextRoom: 2 },
  });
  return { browser, ui, end };
}

/** Lay the card out as the style sheet would on a screen this size. */
function layOut(browser, [width, height], [left, top, cardWidth]) {
  Object.assign(browser.byClass('play'), { clientWidth: width, clientHeight: height });
  Object.assign(browser.byClass('play-card'), { offsetLeft: left, offsetTop: top, offsetWidth: cardWidth });
}

test('a card across the middle takes its room below the mat, one beside it at its side', () => {
  const { browser, ui, end } = screen();
  assert.equal(ui.covers(), null);
  end();
  layOut(browser, [375, 667], [10, 500, 355]);
  assert.deepEqual(ui.covers(), { bottom: 167 }, 'a phone');
  layOut(browser, [1024, 768], [292, 600, 440]);
  assert.deepEqual(ui.covers(), { bottom: 168 }, 'a tablet, where the card is narrower than half the screen');
  layOut(browser, [667, 375], [461, 200, 196]);
  assert.deepEqual(ui.covers(), { right: 206 }, 'a phone on its side');
  layOut(browser, [667, 375], [10, 200, 196]);
  assert.deepEqual(ui.covers(), { left: 206 }, 'the same for a left hand');
});

test('the evening comes with the end of a room and goes with the card', () => {
  const { browser, ui, end } = screen();
  end();
  ui.evening({ x: 180, y: 240 });
  const dusk = browser.byClass('play-dusk');
  assert.equal(dusk.hidden, false);
  assert.equal(dusk.style['--bed-x'], '180px');
  ui.sync({ inChest: 0, total: 9, canUndo: false, stuck: false });
  assert.equal(dusk.hidden, true);
  assert.equal(ui.covers(), null);
});
