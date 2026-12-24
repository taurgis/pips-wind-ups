/**
 * The name on the start screen is dark ink, and what stands behind it is the
 * wall of a room. In every room and every light the wall there is pale enough to
 * read it on, also without the soft edge of light round the letters. Where the
 * name is (LIES) is checked against the page in tests/e2e/start.e2e.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, Vector3 } from 'three';
import { createWall } from '../../../src/render/land/walls.js';
import { FLOOR } from '../../../src/render/rooms/anchors.js';
import { roomFor } from '../../../src/render/rooms/index.js';
import { FAR, LIES, clearIn, seen } from '../../../src/render/shelf/roomView.js';
import { TILT } from '../../../src/render/shelf/fit.js';

const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
/** The colour of the name. */
const INK = luminance(new Color('#173f45').toArray());
const contrast = (colour) => (luminance(colour) + 0.05) / (INK + 0.05);

/** The floor and the things of a room round Pip, built at once. */
function around(number, visit, tall) {
  const how = tall ? 'tall' : 'wide';
  const steps = roomFor(number, visit).around('balanced', { tall, chest: LIES[how].chest, corner: null, clear: clearIn(how) });
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}

/** The triangles of these meshes as the eye sees them: corners on screen, how far, and in what colour. */
function triangles(meshes) {
  const all = [];
  for (const mesh of meshes) {
    mesh.updateMatrix();
    const { position, color } = mesh.geometry.attributes;
    const index = mesh.geometry.index?.array;
    const count = index ? index.length : position.count;
    const corner = new Vector3();
    for (let i = 0; i + 2 < count; i += 3) {
      all.push([0, 1, 2].map((k) => {
        const n = index ? index[i + k] : i + k;
        corner.fromBufferAttribute(position, n).applyMatrix4(mesh.matrix);
        // The floor reaches behind the eye, where nothing can be seen: cut it off before that.
        corner.z = Math.min(corner.z, 8);
        const height = corner.y - FLOOR;
        return {
          at: seen(corner.x, height, corner.z),
          far: FAR - height * Math.sin(TILT) - corner.z * Math.cos(TILT),
          colour: [color.getX(n), color.getY(n), color.getZ(n)],
        };
      }));
    }
  }
  return all;
}

/** The colour that shows at a point of the screen: that of the nearest triangle there. */
function colourAt(all, [x, y]) {
  let nearest = Infinity;
  let colour = null;
  for (const [a, b, c] of all) {
    const side = (p, q) => (q.at[0] - p.at[0]) * (y - p.at[1]) - (q.at[1] - p.at[1]) * (x - p.at[0]);
    const weights = [side(b, c), side(c, a), side(a, b)];
    const area = weights[0] + weights[1] + weights[2];
    if (area === 0 || weights.some((w) => w * area < 0)) continue;
    const mix = (of) => (of(a) * weights[0] + of(b) * weights[1] + of(c) * weights[2]) / area;
    const far = mix((p) => p.far);
    if (far > nearest) continue;
    nearest = far;
    colour = [0, 1, 2].map((i) => mix((p) => p.colour[i]));
  }
  return colour;
}

test('the wall behind the name is pale enough for it in every room and light', (t) => {
  let worst = Infinity;
  for (let number = 1; number <= 10; number++) {
    for (const light of /** @type {const} */ (['day', 'evening', 'morning'])) {
      for (const tall of [true, false]) {
        const wall = createWall(number, { light, tall });
        const room = around(number, ['day', 'evening', 'morning'].indexOf(light) + 1, tall);
        const solid = [...wall.still.children, ...wall.moving.children, ...room.children.filter((mesh) => mesh.name !== 'props ink')];
        const [left, top, right, bottom] = LIES[tall ? 'tall' : 'wide'].name;
        const near = triangles(solid).filter((corners) => {
          const xs = corners.map((p) => p.at[0]);
          const ys = corners.map((p) => p.at[1]);
          return Math.max(...xs) >= left && Math.min(...xs) <= right && Math.max(...ys) >= top && Math.min(...ys) <= bottom;
        });
        for (let i = 0; i <= 40; i++) {
          for (let j = 0; j <= 10; j++) {
            const point = [left + ((right - left) * i) / 40, top + ((bottom - top) * j) / 10];
            const colour = colourAt(near, point);
            const where = `room ${number}, ${light}, ${tall ? 'tall' : 'wide'}, at ${point.map((n) => n.toFixed(2))}`;
            assert.ok(colour, `${where}: nothing there`);
            worst = Math.min(worst, contrast(colour));
            assert.ok(contrast(colour) >= 4.5, `${where}: ${contrast(colour).toFixed(2)}`);
          }
        }
        wall.dispose();
      }
    }
  }
  t.diagnostic(`lowest contrast ${worst.toFixed(2)}`);
});
