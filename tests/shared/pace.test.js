/** How often a picture is drawn: every frame, 30 a second, or not at all. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace, createTicker } from '../../src/shared/pace.js';

/** The times of the frames of a screen, in ms. `jitter` shifts every other one. */
const screen = (hz, seconds, jitter = 0) => Array.from(
  { length: Math.round(hz * seconds) },
  (_, i) => 1000 + (i * 1000) / hz + (i % 2 ? jitter : -jitter),
);

/** What was drawn: the `dt` of every picture. */
const drawn = (pace, times, motion) => times.map((now) => pace.frame(now, motion)).filter((dt) => dt !== null);

function paceAt(now) {
  const pace = createPace();
  pace.reset(now);
  return pace;
}

for (const hz of [50, 60, 90, 120]) {
  test(`at rest a ${hz} Hz screen gets 30 pictures a second`, () => {
    for (const jitter of [0, 1.5]) {
      const pictures = drawn(paceAt(1000), screen(hz, 4, jitter), {});
      assert.ok(Math.abs(pictures.length - 120) <= 2, `${pictures.length} in 4 s`);
      const total = pictures.reduce((sum, dt) => sum + dt, 0);
      assert.ok(Math.abs(total - 4) < 0.1, `no time gets lost: ${total}`);
    }
  });
}

test('a 30 Hz screen, as in Low Power Mode, is not halved', () => {
  for (const [hz, jitter] of [[30, 0], [30, 2], [29, 0], [24, 0]]) {
    const times = screen(hz, 4, jitter);
    assert.equal(drawn(paceAt(1000), times, {}).length, times.length, `${hz} Hz`);
  }
});

test('while something moves, every frame is drawn', () => {
  for (const hz of [60, 120]) {
    const times = screen(hz, 2);
    assert.equal(drawn(paceAt(1000), times, { lively: true }).length, times.length);
    assert.equal(drawn(paceAt(1000), times, { lively: true, calm: true }).length, times.length);
  }
});

test('calm and nothing moving: one picture when the canvas needs it, then none', () => {
  const pace = paceAt(1000);
  assert.equal(drawn(pace, screen(60, 5), { calm: true }).length, 1);
  pace.reset(7000);
  assert.equal(drawn(pace, screen(60, 1).map((t) => t + 6000), { calm: true }).length, 1);
});

test('what starts to move after a still spell does not jump ahead', () => {
  const pace = paceAt(1000);
  drawn(pace, screen(60, 5), { calm: true });
  const dt = pace.frame(6000, { lively: true, calm: true });
  assert.ok(dt > 0 && dt < 0.02, `${dt}`);
});

test('the time a canvas was away is not counted, and a long gap is cut short', () => {
  const pace = paceAt(1000);
  pace.frame(1016, {});
  pace.reset(60_000);
  assert.ok(pace.frame(60_016, {}) < 0.02);
  assert.equal(pace.frame(70_000, {}), 0.1);
});

test('a ticker of ten a second, for the shadows, keeps its beat on 30 pictures a second', () => {
  const ticker = createTicker(10);
  const ticks = screen(30, 4, 1).filter((now) => ticker.due(now));
  assert.ok(Math.abs(ticks.length - 40) <= 1, `${ticks.length} in 4 s`);
});
