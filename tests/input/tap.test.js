/** Fingers and keys turn into taps on toys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTapInput } from '../../src/input/TapInput.js';

function setup() {
  const view = new EventTarget();
  const canvas = new EventTarget();
  let blurred = 0;
  canvas.ownerDocument = { defaultView: view, activeElement: { blur: () => { blurred += 1; } } };
  const taps = [];
  const ways = [];
  const board = {
    marked: -1,
    pick: (x) => (x < 0 ? -1 : Math.floor(x / 100)),
    mark(way) {
      ways.push(way);
      this.marked = way ? 3 : -1;
      return this.marked;
    },
  };
  const input = createTapInput(canvas, board, { onTap: (i) => taps.push(i) });
  const send = (target, type, props) => {
    const event = new Event(type, { cancelable: true });
    for (const [key, value] of Object.entries(props)) Object.defineProperty(event, key, { value, configurable: true });
    target.dispatchEvent(event);
    return event;
  };
  return {
    input, board, taps, ways,
    get blurred() { return blurred; },
    finger: (x, time = 0, button = 0) => send(canvas, 'pointerdown', { clientX: x, clientY: 0, button, timeStamp: time }),
    key: (key, props = {}) => send(view, 'keydown', { key, ...props }),
  };
}

/** A key event's target that sits inside whatever `selector` part matches. */
const inside = (part) => ({ closest: (selector) => (selector.includes(part) ? {} : null) });

test('a finger taps the toy under it, once, also when it bounces', () => {
  const s = setup();
  s.finger(150, 1000);
  s.finger(150, 1100);
  s.finger(250, 1120);
  s.finger(150, 1500);
  s.finger(-1, 2000);
  s.finger(150, 2100, 2);
  assert.deepEqual(s.taps, [1, 2, 1]);
});

test('arrows move the marker and Enter or space taps the marked toy', () => {
  const s = setup();
  s.key('Enter');
  assert.deepEqual(s.taps, [], 'nothing is marked yet');
  assert.equal(s.key('ArrowLeft').defaultPrevented, true);
  assert.deepEqual(s.ways, [[-1, 0]]);
  assert.equal(s.blurred, 1);
  s.key('Enter');
  s.key(' ');
  s.key('Enter', { repeat: true });
  s.key('Enter', { ctrlKey: true });
  assert.deepEqual(s.taps, [3, 3]);
  s.finger(150, 10);
  assert.equal(s.board.marked, -1, 'a finger hides the marker');
});

test('keys that belong to a button or a dialog are left alone', () => {
  const s = setup();
  s.key('ArrowUp');
  s.key('Enter', { target: inside('button') });
  s.key('ArrowUp', { target: inside('dialog') });
  assert.deepEqual(s.taps, []);
  assert.equal(s.ways.length, 1);
});

test('a disabled or disposed input does nothing', () => {
  const s = setup();
  s.key('ArrowUp');
  s.input.setEnabled(false);
  assert.equal(s.board.marked, -1);
  s.finger(150);
  s.key('ArrowUp');
  assert.deepEqual(s.taps, []);
  s.input.setEnabled(true);
  s.input.dispose();
  s.finger(150, 900);
  assert.deepEqual(s.taps, []);
});

test('a finger anywhere on the board asks for a picture at once, also beside the toys', () => {
  const s = setup();
  let stirred = 0;
  s.board.stir = () => { stirred += 1; };
  s.finger(150, 1000);
  s.finger(-1, 2000);
  assert.equal(stirred, 2);
});
