/** Where Pip's bubble goes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bubbleSide, bubbleTop, pastChest } from '../../../src/ui/play/place.js';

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

test('past the chest, when it has room there', () => {
  const side = pastChest({ x: 375 }, 667);
  assert.ok(side.left >= 375 + 56 && side.left + side.maxWidth <= 667);
  assert.equal(pastChest({ x: 375 }, 568), null);
});
