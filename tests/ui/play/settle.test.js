/** A card that comes by itself does not take the tap that was meant for the mat. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettle, LATEST_MS, QUIET_MS } from '../../../src/ui/play/settle.js';

/** A finger and a clock: `tap` says whether a tap on the card would count. */
function setup() {
  let now = 0;
  let down = () => {};
  let click = () => {};
  const settle = createSettle({ addEventListener: (_, listener) => { down = listener; } }, () => now);
  const tap = (at, landed = at, detail = 1) => {
    now = at;
    down({ timeStamp: landed });
    let counts = true;
    click({ detail, preventDefault() { counts = false; }, stopImmediatePropagation() {} });
    return counts;
  };
  const come = (at) => {
    now = at;
    settle.come({ addEventListener: (_, listener) => { click = listener; } });
  };
  return { tap, come };
}

test('a child who keeps on tapping does not skip the card, but is not held up for long', () => {
  const { tap, come } = setup();
  tap(1);
  come(100);
  for (let at = 230; at < 100 + LATEST_MS; at += 230) assert.equal(tap(at), false, `a tap at ${at} ms`);
  assert.equal(tap(100 + LATEST_MS), true);
});

test('after a moment without taps a tap counts, and a key always does', () => {
  const quiet = setup();
  quiet.tap(1000);
  quiet.come(1100);
  assert.equal(quiet.tap(1000 + QUIET_MS), true);
  const keys = setup();
  keys.tap(1000);
  keys.come(1100);
  assert.equal(keys.tap(1150, 1150, 0), true);
});

test('a slow device hears late of a tap from before the card: it does not count', () => {
  const { tap, come } = setup();
  come(5000);
  assert.equal(tap(5200, 4900), false);
  assert.equal(tap(6000, 5990), true);
});
