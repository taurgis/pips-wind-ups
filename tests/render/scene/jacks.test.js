/** The jack-in-the-box (package L3): what it shows shut and out, and that it fits the screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { compile } from '../../../src/core/compile.js';
import { defaultAnchors, fitCamera, framePoints } from '../../../src/render/scene/fit.js';
import { createJacks, isUp } from '../../../src/render/scene/extras/jacks.js';
import { spotOf } from '../../../src/render/scene/grid.js';

const LEVEL = { id: 1, cols: 5, rows: 7, toys: [], jacks: [{ at: [1, 2], up: false }, { at: [3, 4], up: true }] };
const mesh = (jacks, name) => jacks.root.children.find((child) => child.name === name);

/** How high and wide what is drawn for box `n` of a mesh reaches. */
function reach(jacks, name, n = 0) {
  const drawn = mesh(jacks, name);
  const matrix = new Matrix4();
  drawn.getMatrixAt(n, matrix);
  drawn.geometry.computeBoundingBox();
  return new Box3().copy(drawn.geometry.boundingBox).applyMatrix4(matrix);
}

test('a level without boxes has none', () => {
  assert.equal(createJacks({ cols: 4, rows: 4, toys: [] }), null);
});

test('a shut box is a flat lid, one that is out stands tall: the shapes differ, not only the colours', () => {
  const jacks = createJacks(LEVEL);
  assert.equal(mesh(jacks, 'jack lids').count, 1);
  assert.equal(mesh(jacks, 'jacks').count, 1);
  const shut = reach(jacks, 'jack lids');
  const out = reach(jacks, 'jacks');
  assert.ok(shut.max.y < 0.1, `a lid is flat: ${shut.max.y}`);
  assert.ok(out.max.y > 0.95, `the figure is tall: ${out.max.y}`);
  assert.ok(out.max.x - out.min.x > 0.8, 'and fills its tile');
  for (const [box, level] of [[shut, LEVEL.jacks[0]], [out, LEVEL.jacks[1]]]) {
    const { x, z } = spotOf(LEVEL, level.at);
    const middle = box.getCenter(new Vector3());
    assert.ok(Math.abs(middle.x - x) < 0.1 && Math.abs(middle.z - z) < 0.1, 'on its own tile');
  }
});

test('show() follows the rules, and a box can be half way', () => {
  const compiled = compile({ ...LEVEL, toys: [{ kind: 'robot', at: [0, 0], dir: 'U' }] });
  const jacks = createJacks(LEVEL);
  for (const beat of [0, 1]) {
    jacks.show(beat);
    const out = LEVEL.jacks.map((jack) => isUp(jack, beat));
    assert.deepEqual(out, LEVEL.jacks.map((_, k) => Boolean((compiled.up[beat] >> k) & 1)), 'as core has it');
    assert.deepEqual(jacks.boxes.map((box) => box.up > 0), out);
  }
  jacks.boxes[0].up = 0.5;
  jacks.boxes[1].up = 0;
  jacks.update();
  assert.equal(mesh(jacks, 'jacks').count, 1);
  assert.equal(mesh(jacks, 'jack lids').count, 1);
  assert.ok(reach(jacks, 'jacks').max.y < 0.65);
});

test('two boxes cost the draw calls of one, and nothing for a kind that is not there', () => {
  const jacks = createJacks({ ...LEVEL, jacks: LEVEL.jacks.map((jack) => ({ ...jack, up: true })) });
  assert.equal(mesh(jacks, 'jacks').count, 2);
  assert.equal(mesh(jacks, 'jack lids').visible, false);
  assert.equal(mesh(jacks, 'jack lids ink').visible, false);
  jacks.dispose();
  assert.equal(jacks.root.children.length, 0);
});

test('out on the far row of a small phone, it stays below the top labels', () => {
  const level = { cols: 5, rows: 7, toys: [], jacks: [{ at: [2, 0], up: true }] };
  const camera = new PerspectiveCamera();
  fitCamera({ camera, width: 320, height: 568 }, framePoints(level, defaultAnchors(5, 7), 320), { top: 76, bottom: 96, left: 0, right: 0 });
  const { max, min } = reach(createJacks(level), 'jacks');
  const top = new Vector3(max.x, max.y, min.z).project(camera);
  const y = ((1 - top.y) / 2) * 568;
  assert.ok(y >= 62, `it reaches ${y.toFixed(0)}`);
});
