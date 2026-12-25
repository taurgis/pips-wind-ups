/** Where Pip's bubble goes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bubbleOver, bubbleSide, bubbleTop } from '../../../src/ui/play/place.js';

test('the bubble takes the side of Pip with the most room and stays on the screen', () => {
  const right = bubbleSide({ x: 100 }, 375);
  assert.equal(right.right, null);
  assert.ok(right.left > 100 && right.left + right.maxWidth <= 375);
  const left = bubbleSide({ x: 280 }, 375);
  assert.equal(left.left, null);
  assert.ok(left.right > 375 - 280 && left.right + left.maxWidth <= 375);
  assert.equal(bubbleSide({ x: 160 }, 320), null);
  assert.equal(bubbleSide({ x: 200 }, 1024).maxWidth, 300);
});

test('where Pip is larger the bubble keeps further off and may be wider', () => {
  const tablet = bubbleSide({ x: 300 }, 1024, null, 66);
  assert.equal(tablet.left, 366);
  assert.ok(tablet.maxWidth > 300);
});

test('the bubble stays above the buttons', () => {
  assert.equal(bubbleTop({ y: 400 }, 60, 590), 378);
  assert.equal(bubbleTop({ y: 580 }, 60, 590), 522);
  assert.equal(bubbleTop({ y: 10 }, 60, 590), 8);
});

test('a preferred left side is taken when it has room, and only then', () => {
  assert.notEqual(bubbleSide({ x: 270 }, 667, 'left').right, null);
  assert.equal(bubbleSide({ x: 270 }, 667).right, null);
  assert.equal(bubbleSide({ x: 100 }, 667, 'left').right, null);
});

/** The middles of the first two and the last tile of a row, for `cols` tiles of 50 px around `middle`. */
const row = (cols, middle) => [0, 1, cols - 1].map((c) => ({ x: middle + (c - (cols - 1) / 2) * 50 }));

test('on a phone on its side Pip speaks from over his head, between the mat and the edge of the screen', () => {
  const right = bubbleOver({ x: 540, y: 160 }, 667, row(5, 333));
  assert.equal(right.right, null);
  assert.ok(right.left > 333 + 2.5 * 50, 'clear of the mat');
  assert.ok(right.left + right.maxWidth <= 667);
  assert.ok(right.bottom < 160 - 30, 'over his ears');
  const left = bubbleOver({ x: 127, y: 160 }, 667, row(5, 333));
  assert.equal(left.left, null);
  assert.ok(667 - left.right < 333 - 2.5 * 50, 'clear of the mat');
  assert.ok(667 - left.right - left.maxWidth >= 0);
});
