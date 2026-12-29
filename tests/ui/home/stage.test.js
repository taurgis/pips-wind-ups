/** The canvas of the shelf when it cannot draw: the page then shows its own drawings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStageHost } from 'pips-engine/ui/home/stage.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** @param {Object} [patch] to a view that can do everything */
function open(patch = {}) {
  const browser = installBrowser();
  const frames = [];
  const faults = [];
  const listeners = [];
  window.requestAnimationFrame = (run) => frames.push(run);
  window.cancelAnimationFrame = () => { frames.length = 0; };
  window.setTimeout = (run) => {
    try { run(); } catch (error) { faults.push(error.message); }
    return 0;
  };
  document.addEventListener = (type, run) => { if (type === 'visibilitychange') listeners.push(run); };
  const seen = { redrawn: 0 };
  const view = Object.assign({
    lost: false, lively: false, resize() {}, setCalm() {}, show() {}, update() {}, act() {}, redraw() { seen.redrawn += 1; },
  }, patch);
  const stage = createStageHost(() => {
    if (patch.none) throw new Error('no WebGL');
    return view;
  }, undefined, { flat: true });
  const page = browser.document.createElement('div');
  browser.document.body.append(page);
  const canvas = stage.mount(page, (shown) => shown.show());
  let now = 0;
  const frame = () => frames.splice(0).forEach((run) => run(now += 100));
  return { page, canvas, view, seen, faults, frame, hide: () => listeners.forEach((run) => run()), flat: () => page.classList.contains('is-flat') };
}

test('a canvas that draws leaves the drawings unseen', () => {
  const { canvas, flat, frame } = open();
  assert.ok(canvas);
  frame();
  assert.equal(flat(), false);
});

test('without WebGL the drawings show', (t) => {
  t.mock.method(console, 'warn', () => {});
  const { canvas, flat } = open({ none: true });
  assert.equal(canvas, null);
  assert.equal(flat(), true);
});

test('while the browser has taken the canvas away the drawings show, and after that the toys again', () => {
  const { view, flat, frame } = open();
  view.lost = true;
  frame();
  assert.equal(flat(), true);
  view.lost = false;
  frame();
  assert.equal(flat(), false);
});

test('a fault while drawing gives drawings, and is still reported', () => {
  const broken = () => { throw new Error('a toy without a shape'); };
  for (const patch of [{ show: broken }, { update: broken }]) {
    const { flat, faults, frame } = open(patch);
    frame();
    assert.equal(flat(), true);
    assert.deepEqual(faults, ['a toy without a shape']);
  }
});

test('a page that was hidden draws its picture again', () => {
  const { seen, frame, hide } = open();
  frame();
  assert.equal(seen.redrawn, 0);
  hide();
  frame();
  frame();
  assert.equal(seen.redrawn, 1);
});
