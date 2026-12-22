import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutoQuality, createFrameWatch, firstQuality, isOld, lower, pixelRatioFor, QUALITY } from '../../../src/render/engine/quality.js';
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
  assert.equal(pixelRatioFor('balanced', 2, 375, 667), 2);
  assert.equal(pixelRatioFor('balanced', 3, 375, 667), 2);
  assert.equal(pixelRatioFor('balanced', 3, 393, 852).toFixed(2), '1.89');
  assert.equal(pixelRatioFor('balanced', 2, 1024, 768).toFixed(3), '1.235', 'an iPad Air 2 draws what it drew');
  assert.equal(pixelRatioFor('balanced', 2, 375, 667, true), 1.5, 'an old iPhone too');
  assert.equal(pixelRatioFor('high', 2, 375, 667, true), 2, 'a chosen High is not limited');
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

test('resting pictures never make the quality step down, slow lively ones do, also in bursts', () => {
  const watch = createFrameWatch();
  let now = 1000;
  let steps = 0;
  const pictures = (count, ms, lively) => {
    for (let i = 0; i < count; i++) {
      now += ms;
      steps += watch.frame(now, lively) ? 1 : 0;
    }
  };
  // A 50 Hz screen capped at 30 lands near 25 a second, under the limit of the watch.
  pictures(1000, 40, false);
  assert.equal(steps, 0);
  // Fast while lively, long rests between: the rests are not frame times.
  for (let burst = 0; burst < 30; burst++) {
    pictures(60, 1000 / 60, true);
    pictures(60, 100, false);
  }
  assert.equal(steps, 0);
  // Slow while lively, one second at a time.
  for (let burst = 0; burst < 8; burst++) {
    pictures(21, 50, true);
    pictures(30, 33, false);
  }
  assert.equal(steps, 1);
});

const iphone = (os, version = os) => ({
  userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS ${os}_7 like Mac OS X) `
    + `AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version}.6 Mobile/15E148 Safari/604.1`,
  platform: 'iPhone', maxTouchPoints: 5,
});
/** An installed web app on an iPad: it calls itself a Mac and names no version. */
const IPAD_APP = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)',
  platform: 'MacIntel', maxTouchPoints: 5,
};

test('old is iOS 15 or lower and any screen 320 px wide', () => {
  assert.equal(isOld(IPAD_AIR_2), true);
  assert.equal(isOld(iphone(15)), true);
  assert.equal(isOld(iphone(16)), false);
  assert.equal(isOld(iphone(18, 26)), false);
  assert.equal(isOld({ ...iphone(18), screenWidth: 320, screenHeight: 568 }), true);
  assert.equal(isOld(IPAD_AS_MAC), false);
  assert.equal(isOld({ ...IPAD_APP, modern: false }), true);
  assert.equal(isOld({ ...IPAD_APP, modern: true }), false);
  assert.equal(isOld(DESKTOP), false);
  assert.equal(isOld({ ...DESKTOP, platform: 'MacIntel', maxTouchPoints: 0, modern: false }), false, 'a real Mac');
});

/** Lively frames at `fps` for `seconds`; counts the steps down. */
function player(auto) {
  let now = 1000;
  return (fps, seconds) => {
    let down = 0;
    for (let i = 0; i < fps * seconds; i++) {
      now += 1000 / fps;
      down += auto.frame(now, true) ? 1 : 0;
    }
    return down;
  };
}

test('auto climbs only when a level loads, after twelve fast seconds', () => {
  const auto = createAutoQuality(iphone(18));
  const play = player(auto);
  assert.equal(auto.preset, 'balanced');
  play(60, 10);
  assert.equal(auto.nextLevel(), false, 'three good windows are not enough');
  play(60, 4);
  assert.equal(auto.preset, 'balanced', 'nothing changes in the child\u2019s hands');
  assert.equal(auto.nextLevel(), true);
  assert.equal(auto.preset, 'high');
  assert.equal(auto.nextLevel(), false, 'the same level loaded again');
  play(60, 30);
  assert.equal(auto.nextLevel(), false);
  assert.equal(auto.preset, 'high');
});

test('one slow window in between starts the count again, and 30 frames never climb', () => {
  const auto = createAutoQuality(iphone(18));
  const play = player(auto);
  play(60, 10);
  play(40, 3);
  play(60, 6);
  assert.equal(auto.nextLevel(), false);
  play(30, 60);
  assert.equal(auto.nextLevel(), false, 'Low Power Mode');
  assert.equal(auto.preset, 'balanced');
});

test('a quality that was climbed to and is not fast enough goes back, for the whole visit', () => {
  const auto = createAutoQuality(iphone(18));
  const play = player(auto);
  play(60, 14);
  auto.nextLevel();
  assert.equal(play(40, 8), 1, 'under 50 frames on trial');
  assert.equal(auto.preset, 'balanced');
  play(60, 30);
  assert.equal(auto.nextLevel(), false);
  assert.equal(play(40, 30), 0, 'and Balanced keeps the old limit');
});

test('after a step down auto never climbs again, also not when auto is chosen anew', () => {
  const auto = createAutoQuality(iphone(18));
  const play = player(auto);
  assert.equal(play(20, 7), 1);
  assert.equal(auto.preset, 'saver');
  play(60, 30);
  assert.equal(auto.nextLevel(), false);
  auto.choose('auto');
  play(60, 30);
  assert.equal(auto.nextLevel(), false);
  assert.equal(auto.preset, 'balanced');
});

test('auto never climbs above the ceiling of an old device', () => {
  for (const device of [IPAD_AIR_2, { ...IPAD_APP, modern: false }, { ...iphone(18), screenWidth: 320, screenHeight: 568 }]) {
    const auto = createAutoQuality(device);
    player(auto)(60, 30);
    assert.equal(auto.nextLevel(), false);
    assert.equal(auto.preset, 'balanced');
    assert.equal(auto.pixelRatio(2, 320, 568), 1.5);
  }
});

test('a chosen quality does not move', () => {
  for (const choice of ['saver', 'balanced', 'high']) {
    const auto = createAutoQuality(iphone(18), choice);
    const play = player(auto);
    play(60, 30);
    assert.equal(auto.nextLevel(), false);
    assert.equal(play(10, 30), 0);
    assert.equal(auto.preset, choice);
  }
});

test('the pictures right after a load are not measured', () => {
  const watch = createFrameWatch({ window: 1, patience: 1 });
  let now = 0;
  const frame = (ms) => { now += ms; return watch.frame(now, true); };
  for (let i = 0; i < 30; i++) frame(1000 / 60);
  watch.pause();
  // Building the level and its programs: two slow pictures that would spoil the window.
  assert.deepEqual([frame(200), frame(200)], [false, false]);
  let down = false;
  for (let i = 0; i < 70; i++) down ||= frame(1000 / 60);
  assert.equal(down, false);
});
