/** The painted light of a room: what it says, and that it goes with its room. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bareFloorMaterial, floorMaterial } from '../../../src/render/engine/materials.js';
import { roomFor } from '../../../src/render/rooms/index.js';
import { AREA, lightAt, paintLight, TEXELS } from '../../../src/render/rooms/light.js';
import { createRoomKeeper } from '../../../src/render/scene/scenery.js';
import { Group } from 'three';

const ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MAT = { cols: 5, rows: 7 };
const day = { ...MAT, light: 'day', outdoor: false };
const evening = { ...MAT, light: 'evening', outdoor: false };
const brightness = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

test('by day the mat is as it is, and the light falls off away from it', () => {
  // The far right corner of the mat: no window reaches it.
  assert.deepEqual(lightAt(day, 2.4, -3.4), [1, 1, 1]);
  assert.ok(brightness(lightAt(day, 8, -3)) < 0.85);
});

test('a window lies on the floor at the far left indoors, faint on the mat and absent outside', () => {
  // The middle of one pane beside the mat.
  const at = [-3.89, -3.2];
  const inside = lightAt(day, ...at);
  const outdoors = lightAt({ ...day, outdoor: true }, ...at);
  assert.ok(inside[0] > outdoors[0] + 0.5, `${inside} in, ${outdoors} out`);
  const onMat = [-2, -3];
  const faint = lightAt(day, ...onMat)[0] - lightAt({ ...day, outdoor: true }, ...onMat)[0];
  assert.ok(faint < 0.15, `${faint} on the mat`);
});

test('in the evening the mat is warm and it is dusk around it', () => {
  const mat = lightAt(evening, 2, 0);
  assert.ok(mat[0] > mat[1] && mat[1] > mat[2], `warm: ${mat}`);
  const far = lightAt(evening, 8, -5);
  assert.ok(far[2] > far[0], `blue: ${far}`);
  assert.ok(brightness(far) < 0.4 * brightness(mat));
});

/** A texel of the painted texture, by a spot on the floor. */
function texel(texture, x, z) {
  const i = Math.floor(((x - AREA.x) / AREA.w) * TEXELS);
  const j = Math.floor(((z - AREA.z) / AREA.d) * TEXELS);
  return [...texture.image.data.slice((j * TEXELS + i) * 4, (j * TEXELS + i) * 4 + 4)];
}

test('the floor is shaded where furniture stands and beside the mat, and open elsewhere', () => {
  const texture = paintLight(day, [[5, 0, 0.3, 0.3]]);
  assert.equal(texture.image.data.length, TEXELS * TEXELS * 4);
  /** What is left of the light that falls there, from the green of the texel. */
  const left = (x, z) => texel(texture, x, z)[1] / 128 / lightAt(day, x, z)[1];
  assert.ok(left(5.45, 0) < 0.93, 'beside the thing');
  assert.ok(left(2.9, 0) < 0.93, 'beside the mat');
  assert.ok(left(6.8, 0) > 0.98, 'far from both');
});

/** The meshes of a built room. */
const built = (number, visit, preset = 'balanced') => {
  const [floor, props] = roomFor(number, visit).build(5, 7, preset).children;
  return { floor, props };
};

const DAY = 1;
const EVENING = 2;
const MORNING = 3;

test('every room has an evening and a morning in other light', () => {
  for (const number of ROOMS) {
    const by = built(number, DAY);
    for (const visit of [EVENING, MORNING]) {
      assert.notEqual(roomFor(number, visit), roomFor(number));
      assert.equal(roomFor(number, visit), roomFor(number, visit), 'one object, so the board keeps it');
      const at = built(number, visit);
      // The floor keeps its shapes; the things on it may be others.
      assert.deepEqual(at.floor.geometry.attributes.position.array, by.floor.geometry.attributes.position.array);
      assert.notDeepEqual(at.floor.userData.light.image.data, by.floor.userData.light.image.data);
    }
    assert.equal(roomFor(number, DAY), roomFor(number));
  }
});

test('in the morning the light is pink and lighter than in the evening', () => {
  const morning = { ...MAT, light: 'morning', outdoor: false };
  const far = lightAt(morning, 8, -5);
  assert.ok(far[0] > far[1], `pink: ${far}`);
  assert.ok(brightness(far) > 2 * brightness(lightAt(evening, 8, -5)));
  assert.ok(brightness(lightAt(morning, 2, 0)) > 0.9);
});

test('Battery saver paints no light by day, and does paint an evening', () => {
  const byDay = built(1, DAY, 'saver');
  assert.equal(byDay.floor.material, bareFloorMaterial);
  assert.equal(byDay.floor.userData.light, undefined);
  const later = built(1, EVENING, 'saver');
  assert.equal(later.floor.material, floorMaterial);
  assert.ok(later.floor.userData.light);
});

test('the garden has no window', () => {
  const sunny = (number) => built(number, DAY).floor.userData.light;
  const at = [-3.89, -3.2];
  assert.ok(texel(sunny(1), ...at)[0] > texel(sunny(4), ...at)[0] + 40);
});

test('a floor hands the one program its own texture just before it is drawn', () => {
  const first = built(1, DAY).floor;
  const second = built(2, DAY).floor;
  assert.equal(first.material, floorMaterial);
  assert.equal(second.material, floorMaterial);
  for (const floor of [first, second, first]) {
    floor.onBeforeRender();
    assert.equal(floorMaterial.uniforms.uLight.value, floor.userData.light);
  }
});

test('a room has one small texture, and another room frees it', () => {
  const keeper = createRoomKeeper(new Group());
  const freed = [];
  const watch = (number, visit, light) => ({
    ...roomFor(number, visit),
    build(...args) {
      const group = roomFor(number, visit).build(...args);
      const texture = group.children[0].userData.light;
      assert.ok(texture.image.data.byteLength <= 64 * 1024);
      texture.addEventListener('dispose', () => freed.push(`${number} ${light}`));
      return group;
    },
  });
  const rooms = [watch(1, DAY, 'day'), watch(1, EVENING, 'evening'), watch(2, DAY, 'day')];
  keeper.show(rooms[0], 5, 7, 'balanced');
  keeper.show(rooms[0], 5, 7, 'balanced'); // the same room stays
  assert.deepEqual(freed, []);
  keeper.show(rooms[1], 5, 7, 'balanced');
  assert.deepEqual(freed, ['1 day']);
  keeper.show(rooms[2], 5, 7, 'balanced');
  keeper.dispose();
  assert.deepEqual(freed, ['1 day', '1 evening', '2 day']);
});
