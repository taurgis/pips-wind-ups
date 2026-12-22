import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameWatch, firstQuality, lower, pixelRatioFor, QUALITY } from '../../../src/render/engine/quality.js';
import { QUALITY_PRESETS } from '../../../src/shared/settings.js';

const IPAD_AIR_2 = {
  userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_8 like Mac OS X) AppleWebKit/605.1.15 Version/15.6 Mobile/15E148 Safari/604.1',
  platform: 'iPad', maxTouchPoints: 5, cores: 2,
};
const IPAD_AS_MAC = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15',
  platform: 'MacIntel', maxTouchPoints: 5, cores: 8,
};
const DESKTOP = { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140', platform: 'Linux x86_64', cores: 12, memory: 8 };

test('automatic quality starts cautious on old iPads and phones', () => {
  assert.equal(firstQuality(IPAD_AIR_2), 'balanced');
  assert.equal(firstQuality(IPAD_AS_MAC), 'balanced');
  assert.equal(firstQuality({ userAgent: 'Android', maxTouchPoints: 5, cores: 8 }), 'balanced');
  assert.equal(firstQuality({ userAgent: 'Android', maxTouchPoints: 5, cores: 4, memory: 2 }), 'saver');
  assert.equal(firstQuality(DESKTOP), 'high');
});

test('the pixel limits of the budget hold', () => {
  assert.equal(pixelRatioFor('high', 3, 390, 844), 2);
  assert.equal(pixelRatioFor('balanced', 2, 375, 667), 1.5);
  assert.equal(pixelRatioFor('saver', 2, 375, 667), 1);
  for (const preset of ['balanced', 'saver']) {
    const ratio = pixelRatioFor(preset, 2, 1366, 1024);
    assert.ok(1366 * 1024 * ratio ** 2 <= QUALITY[preset].maxPixels + 1, preset);
  }
});

test('slow frames step down once per two bad windows, pauses do not count', () => {
  const watch = createFrameWatch();
  const run = (fps, seconds) => {
    let steps = 0;
    for (let i = 0; i < fps * seconds; i++) steps += watch.sample(1 / fps) ? 1 : 0;
    return steps;
  };
  assert.equal(run(60, 20), 0);
  assert.equal(run(30, 20), 0, 'Low Power Mode keeps its look');
  assert.equal(watch.sample(5), false);
  watch.reset();
  assert.equal(run(20, 7), 1);
  assert.equal(lower('high'), 'balanced');
  assert.equal(lower('saver'), 'saver');
});

test('every quality the settings name is a picture the engine knows', () => {
  assert.deepEqual(Object.keys(QUALITY).sort(), [...QUALITY_PRESETS].sort());
});
