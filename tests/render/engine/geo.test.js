/** Faces must point outwards: an inside-out shape looks like an ink blot. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Color, Vector3 } from 'three';
import { blob, box, cyl, DETAIL, merge, paintAll, PIP_DETAIL, ROUND, tube } from '../../../src/render/engine/geo.js';

/** Six times the enclosed volume; negative when the triangles wind inwards. */
function volume(geometry) {
  const at = geometry.attributes.position;
  const index = geometry.index;
  const [a, b, c, cross] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let sum = 0;
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(at, index.getX(i));
    b.fromBufferAttribute(at, index.getX(i + 1));
    c.fromBufferAttribute(at, index.getX(i + 2));
    sum += a.dot(cross.copy(b).cross(c));
  }
  return sum;
}

test('every shape is wound outwards at every quality', () => {
  for (const detail of [...Object.values(DETAIL), ROUND, ...Object.values(PIP_DETAIL)]) {
    const tail = tube({
      path: [[0, 0, 0], [0.2, 0.1, 0.1], [0.4, 0.3, 0.1]],
      steps: detail.tube[0], sides: detail.tube[1], radius: () => 0.08,
      color: (t, theta, out) => out.copy(new Color('#ffffff')),
    });
    assert.ok(volume(tail) > 0, 'tube');
    assert.ok(volume(blob({ c: [1, 1, 1], r: [0.2, 0.3, 0.2], seg: detail.big }, '#ffffff')) > 0, 'blob');
    assert.ok(volume(box({ c: [0, 0, 0], size: [1, 0.5, 1], radius: 0.1, detail }, '#ffffff')) > 0, 'box');
    assert.ok(volume(cyl({ c: [0, 0, 0], r: 0.2, len: 1, sides: detail.sides }, '#ffffff')) > 0, 'cylinder');
  }
});

test('shapes of different kinds merge, with their tint', () => {
  const merged = merge([
    box({ c: [0, 0, 0], size: [1, 1, 1], radius: 0.1, detail: DETAIL.high }, '#ff0000', 1),
    cyl({ c: [0, 0, 0], r: 0.2, len: 1, sides: 8 }, '#00ff00'),
  ]);
  assert.deepEqual(Object.keys(merged.attributes).sort(), ['color', 'inkNormal', 'normal', 'position', 'tint']);
  assert.ok(merged.attributes.tint.array.includes(1) && merged.attributes.tint.array.includes(0));
});

test('one flat colour goes on every vertex, and nothing else is added', () => {
  const geometry = paintAll(new BoxGeometry(1, 1, 1), '#ffc53d');
  const { color, tint, position } = geometry.attributes;
  assert.equal(color.count, position.count);
  const wanted = new Color('#ffc53d');
  for (let i = 0; i < color.count; i++) {
    assert.ok(Math.abs(color.getX(i) - wanted.r) < 1e-6 && Math.abs(color.getZ(i) - wanted.b) < 1e-6);
  }
  assert.equal(tint, undefined);
});
