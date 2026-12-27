/** Fingers and keys turn into taps on toys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTapInput } from '../../src/input/TapInput.js';

function setup({ now } = {}) {
  const view = new EventTarget();
  const canvas = new EventTarget();
  let blurred = 0;
  canvas.ownerDocument = { defaultView: view, activeElement: { blur: () => { blurred += 1; } } };
  const taps = [];
  const looks = [];
  const ways = [];
  const misses = [];
  const board = {
    marked: -1,
    pick: (x) => (x < 0 ? -1 : Math.floor(x / 100)),
    mark(way) {
      ways.push(way);
      this.marked = way ? 3 : -1;
      return this.marked;
    },
  };
  const input = createTapInput(canvas, board, {
    onTap: (i) => taps.push(i),
    onLook: (i) => looks.push(i),
    onMiss: (x, y) => misses.push([x, y]),
    now,
  });
  const send = (target, type, props) => {
    const event = new Event(type, { cancelable: true });
    for (const [key, value] of Object.entries(props)) Object.defineProperty(event, key, { value, configurable: true });
    target.dispatchEvent(event);
    return event;
  };
  const pointer = (type, x, { id = 1, time = 0, button = 0, y = 0 } = {}) => send(canvas, type, {
    pointerId: id, clientX: x, clientY: y, button, timeStamp: time,
  });
  return {
    input, board, taps, looks, ways, misses, canvas, send,
    get blurred() { return blurred; },
    down: (x, props) => pointer('pointerdown', x, props),
    move: (x, props) => pointer('pointermove', x, props),
    up: (x, props) => pointer('pointerup', x, props),
    cancel: (x, props) => pointer('pointercancel', x, props),
    /** A quick tap: down and up again in one place. */
    finger(x, time = 0, button = 0) {
      pointer('pointerdown', x, { time, button });
      pointer('pointerup', x, { time, button });
    },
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

test('a finger that lands looks, and taps only when it lifts', () => {
  const s = setup();
  s.down(150, { time: 1000 });
  assert.deepEqual(s.looks, [1]);
  assert.deepEqual(s.taps, []);
  s.up(150, { time: 1900 });
  assert.deepEqual(s.looks, [1, -1]);
  assert.deepEqual(s.taps, [1]);
});

test('a slide of 20 px still taps, also just over the edge of the toy', () => {
  const s = setup();
  s.down(190);
  s.move(210);
  s.up(210);
  assert.deepEqual(s.taps, [1]);
});

test('a finger that stays on its toy taps, however far it moved', () => {
  const s = setup();
  s.down(110);
  s.move(180);
  s.up(180);
  assert.deepEqual(s.taps, [1]);
});

test('sliding away takes the look and the tap back, and coming back brings them', () => {
  const s = setup();
  s.down(150);
  s.move(260);
  s.move(270);
  assert.deepEqual(s.looks, [1, -1], 'told once');
  s.up(260);
  assert.deepEqual(s.taps, []);

  s.down(150, { time: 500 });
  s.move(260);
  s.move(160);
  assert.equal(s.looks.at(-1), 1);
  s.up(160, { time: 900 });
  assert.deepEqual(s.taps, [1]);
});

test('a finger that the device takes over taps nothing', () => {
  const s = setup();
  s.down(150);
  s.cancel(150);
  s.up(150);
  assert.deepEqual(s.taps, []);
  assert.equal(s.looks.at(-1), -1);
});

test('every finger counts by itself: a resting palm blocks nothing', () => {
  const s = setup();
  s.down(150, { id: 7 });
  s.down(350, { id: 8 });
  assert.equal(s.looks.at(-1), 3, 'the newest finger says what is looked at');
  s.up(350, { id: 8 });
  assert.deepEqual(s.taps, [3]);
  assert.equal(s.looks.at(-1), 1, 'and then the one that rests again');
});

test('three fingers that tap one after the other all count', () => {
  const s = setup();
  for (const [n, x] of [150, 250, 350].entries()) s.finger(x, 1000 + n * 120);
  assert.deepEqual(s.taps, [1, 2, 3]);
});

test('a released or switched-off finger lifts into nothing', () => {
  const s = setup();
  s.down(150);
  s.input.release();
  s.up(150);
  s.down(150, { time: 900 });
  s.input.setEnabled(false);
  s.up(150, { time: 950 });
  assert.deepEqual(s.taps, []);
});

test('the marker of the keyboard is looked at, until a finger takes over', () => {
  const s = setup();
  s.key('ArrowUp');
  assert.deepEqual(s.looks, [3]);
  s.down(-1);
  assert.deepEqual(s.looks, [3, -1]);
});

test('a long look opens no menu', () => {
  const s = setup();
  assert.equal(s.send(s.canvas, 'contextmenu', {}).defaultPrevented, true);
});

test('a swipe over the board never becomes a fling that eats the next tap', () => {
  const s = setup();
  assert.equal(s.send(s.canvas, 'touchmove', {}).defaultPrevented, true);
  s.input.dispose();
  assert.equal(s.send(s.canvas, 'touchmove', {}).defaultPrevented, false, 'dispose lets go');
});

test('a mat that has just opened takes no finger for half a second, and then does', () => {
  let time = 1000;
  const s = setup({ now: () => time });
  s.input.rest();
  assert.equal(s.input.fresh, true);
  for (const at of [1000, 1250, 1499]) {
    time = at;
    s.down(50, { time: at });
    s.up(50, { time: at + 1 });
  }
  assert.deepEqual(s.taps, []);
  assert.deepEqual(s.looks, []);
  time = 1500;
  assert.equal(s.input.fresh, false);
  s.down(50, { time });
  s.up(50, { time: time + 80 });
  assert.deepEqual(s.taps, [0]);
});

test('a finger that landed on a new mat does not count when a slow device hears of it late', () => {
  let time = 1000;
  const s = setup({ now: () => time });
  s.input.rest();
  time = 1900;
  s.down(50, { time: 1240 });
  s.up(50, { time: 1300 });
  assert.deepEqual(s.taps, []);
  s.down(50, { time: 1800 });
  s.up(50, { time: 1850 });
  assert.deepEqual(s.taps, [0]);
});

test('a finger that was down as the mat opened does not tap when it lifts', () => {
  const s = setup({ now: () => 1000 });
  s.down(50);
  s.input.rest();
  s.up(50, { time: 900 });
  assert.deepEqual(s.taps, []);
});

test('the keys are not held back by a new mat', () => {
  const s = setup({ now: () => 1000 });
  s.input.rest();
  s.key('ArrowRight');
  s.key('Enter');
  assert.deepEqual(s.taps, [3]);
});

test('an arrow from a button over the mat goes on from its toy', () => {
  const s = setup();
  s.board.marked = 2;
  // Letting go of the button takes the marker away, as the focus leaves it.
  s.canvas.ownerDocument.activeElement = { blur: () => s.board.mark(null) };
  s.key('ArrowRight', { target: inside('nothing') });
  assert.deepEqual(s.ways, [null, 2, [1, 0]]);
});

test('a finger where no toy takes it is told, one on a toy is not', () => {
  const s = setup({ now: () => 1000 });
  s.finger(-10, 100);
  s.finger(150, 200);
  assert.deepEqual(s.misses, [[-10, 0]]);
  assert.deepEqual(s.taps, [1]);
  s.input.rest();
  s.down(150, { time: 900 });
  assert.deepEqual(s.misses.length, 2, 'a mat that has just opened says that it felt it');
  s.input.setEnabled(false);
  s.down(-10);
  assert.equal(s.misses.length, 2, 'and a mat that is not played says nothing');
});
