/** Where the card after a level stands (src/ui/play/card-place.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cardBetween, cardTop } from '../../../src/ui/play/card-place.js';

/** A card that is `tight` pixels high once it is drawn smaller. */
function card(height, tight = height - 60) {
  const names = new Set();
  return {
    classList: { add: (name) => names.add(name), remove: (name) => names.delete(name) },
    get offsetHeight() { return names.has('play-card--tight') ? tight : height; },
    get tight() { return names.has('play-card--tight'); },
  };
}

const PIP = { x: 80, y: 500 };
const CHEST = { x: 260, y: 520 };

test('a card that fits ends above Pip at its own size', () => {
  const low = card(200);
  const top = cardTop(low, PIP, CHEST, 68);
  assert.equal(low.tight, false);
  assert.ok(top > 68 && top + 200 < PIP.y);
});

test('a card that would reach the top bar is drawn smaller', () => {
  const tall = card(380);
  const top = cardTop(tall, PIP, CHEST, 68);
  assert.equal(tall.tight, true);
  assert.ok(top >= 68 && top + 320 < PIP.y);
});

test('one that does not fit even then stays under the top bar', () => {
  assert.equal(cardTop(card(600), PIP, CHEST, 68), 68);
});

test('a card that changes is measured at its own size again', () => {
  const changing = card(360);
  cardTop(changing, PIP, CHEST, 68);
  cardTop(changing, PIP, CHEST, 0);
  assert.equal(changing.tight, false);
});

test('on a phone on its side the card keeps between Pip and the labels', () => {
  const labels = [{ left: 10, right: 93 }, { left: 10, right: 60 }];
  const atRight = cardBetween({ x: 540 }, 667, 50, labels);
  assert.ok(atRight.left >= 93 && 667 - atRight.right <= 540 - 40);
  assert.equal(atRight.maxWidth, 667 - atRight.left - atRight.right);
  const atLeft = cardBetween({ x: 127 }, 667, 50, [{ left: 574, right: 657 }]);
  assert.ok(atLeft.left >= 127 + 40 && 667 - atLeft.right <= 574);
  assert.equal(cardBetween({ x: 1100 }, 1400, 50, labels).maxWidth, 480);
});
