/** Which taps on a button get the button sound. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchButtons } from '../../src/app/button-sound.js';

/** A page that hands a click to the listener, with targets that know what they sit in. */
function setUp() {
  let listener = null;
  let capture = null;
  let pressed = 0;
  watchButtons({ addEventListener: (type, fn, down) => { listener = type === 'click' ? fn : null; capture = down; } },
    () => { pressed += 1; });
  /** @param {{ key?: string, inside?: string[], disabled?: boolean }} [options] */
  function tap({ key = null, inside = ['.btn'], disabled = false } = {}) {
    const button = {
      disabled,
      getAttribute: (name) => (name === 'data-key' ? key : null),
      closest: (selector) => (inside.includes(selector) ? button : null),
    };
    const before = pressed;
    listener({ target: button });
    return pressed - before;
  }
  return { tap, capture: () => capture };
}

test('a button gives one sound, decided before its own handler runs', () => {
  const { tap, capture } = setUp();
  assert.equal(capture(), true);
  for (const key of ['play', 'home', 'next', 'again', 'rooms', 'level-3', 'settings', 'lang-de', 'calm', 'privacy', null]) {
    assert.equal(tap({ key }), 1, String(key));
  }
});

test('not for a button with a sound of its own, one that reads aloud, or what is no button', () => {
  const { tap } = setUp();
  for (const key of ['undo', 'restart', 'sound', 'unmute', 'read-aloud']) assert.equal(tap({ key }), 0, key);
  assert.equal(tap({ inside: [] }), 0, 'the bubble, the shelf, the page behind a dialog');
  assert.equal(tap({ disabled: true }), 0);
});

test('the sum for grown-ups stays quiet: its keys, Cancel and the close button', () => {
  const { tap } = setUp();
  for (const key of ['gate-7', 'gate-ok', 'gate-cancel', null]) {
    assert.equal(tap({ key, inside: ['.btn', '.gate-card'] }), 0, String(key));
  }
});
