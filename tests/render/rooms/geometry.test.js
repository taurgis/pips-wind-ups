/**
 * The shape and colours of every room, as numbers in geometry.json: a change to
 * how rooms are built must not move or recolour anything by accident. After a
 * change that is meant to be seen, write the numbers again with
 * `UPDATE_ROOMS=1 node --import pips-engine/testing/register.mjs --test tests/render/rooms/geometry.test.js`
 * and check that only the rooms you meant to change differ.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { roomFor } from '../../../src/render/rooms/index.js';

const STORED = new URL('./geometry.json', import.meta.url);
const ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** The smallest and the largest mat of any level. */
const SIZES = [[4, 4], [5, 7]];
const PRESETS = ['high', 'balanced', 'saver'];

/** Four decimals, so that the last bit of a sine does not count. */
function hash(array) {
  const whole = Int32Array.from(array, (value) => Math.round(value * 1e4));
  return createHash('sha256').update(new Uint8Array(whole.buffer)).digest('hex').slice(0, 12);
}

function describe(mesh) {
  const { geometry } = mesh;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const { position, normal, color, tint } = geometry.attributes;
  return {
    name: mesh.name,
    vertices: position.count,
    box: [...min.toArray(), ...max.toArray()].map((value) => Math.round(value * 1e4) / 1e4 + 0),
    position: hash(position.array),
    normal: hash(normal.array),
    color: hash(color.array),
    tint: hash(tint.array),
    index: hash(geometry.index.array),
    shadow: [mesh.castShadow, mesh.receiveShadow],
    ink: mesh.children.filter((child) => child.userData.ink).map((child) => child.name),
  };
}

function measure() {
  const found = {};
  for (const number of ROOMS) {
    const room = roomFor(number);
    for (const [cols, rows] of SIZES) {
      found[`room ${number} ${cols}x${rows}`] = { background: room.background, anchors: room.anchors(cols, rows) };
      for (const preset of PRESETS) {
        found[`room ${number} ${cols}x${rows} ${preset}`] = room.build(cols, rows, preset).children.map(describe);
      }
    }
  }
  return found;
}

/** One line per entry, so that a diff shows which rooms changed. */
const write = (found) => writeFileSync(STORED, `{\n${Object.entries(found)
  .map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`);

test('every room has the stored shape and colours', () => {
  const found = measure();
  if (process.env.UPDATE_ROOMS) write(found);
  const stored = JSON.parse(readFileSync(STORED, 'utf8'));
  assert.deepEqual(Object.keys(found), Object.keys(stored));
  for (const [key, value] of Object.entries(found)) assert.deepEqual(value, stored[key], key);
});
