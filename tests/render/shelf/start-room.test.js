/**
 * The room behind Pip on the start screen: every room has one, nothing of it
 * stands where a toy, a button or the name is, it costs no more than its budget,
 * it is built in steps and gives everything back.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bareFloorMaterial, floorMaterial } from '../../../src/render/engine/materials.js';
import { createWall } from '../../../src/render/land/walls.js';
import { roomFor } from '../../../src/render/rooms/index.js';
import { FLOOR } from '../../../src/render/rooms/anchors.js';
import { createBackdrop } from '../../../src/render/shelf/backdrop.js';
import { CORNER, LIES, clearIn, meets, seen } from '../../../src/render/shelf/roomView.js';
import { createShelfScene } from '../../../src/render/shelf/shelfScene.js';
import { createStartRoom } from '../../../src/render/shelf/startRoom.js';
import { workload } from '../../helpers/workload.mjs';

const ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const VISITS = [1, 2, 3];
const LIGHT = ['day', 'evening', 'morning'];

/** The room round Pip, built at once. */
function around(number, visit, tall, corner = false) {
  const stage = { tall, chest: LIES[tall ? 'tall' : 'wide'].chest, corner: corner ? [...CORNER] : null, clear: clearIn(tall ? 'tall' : 'wide') };
  const steps = roomFor(number, visit).around('balanced', stage);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}

/** Where each corner of a range of a geometry shows, if it stands above the floor. */
function shown(geometry, from = 0, to = geometry.attributes.position.count, minHeight = 0.1) {
  const { position } = geometry.attributes;
  const points = [];
  for (let i = from; i < to; i++) {
    const height = position.getY(i) - FLOOR;
    if (height >= minHeight) points.push(seen(position.getX(i), height, position.getZ(i)));
  }
  return points;
}

const inside = ([x, y], [left, top, right, bottom]) => x > left && x < right && y > top && y < bottom;

/** The box on screen that these points cover. */
const boxOf = (points) => points.reduce(
  ([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)],
  [Infinity, Infinity, -Infinity, -Infinity],
);

test('every room has a wall, or the land behind it, for each light', () => {
  const sizes = new Set();
  for (const number of ROOMS) {
    for (const light of /** @type {const} */ (['day', 'evening', 'morning'])) {
      const wall = createWall(number, { light, tall: true });
      const picture = wall.still.getObjectByName('wall');
      assert.ok(picture, `room ${number}`);
      assert.ok(picture.geometry.attributes.position.count > 1000, `room ${number} is bare`);
      if (light === 'day') sizes.add(picture.geometry.attributes.position.count);
      wall.dispose();
    }
  }
  assert.equal(sizes.size, ROOMS.length, 'each room its own');
});

test('no colour of a wall is broken', () => {
  for (const number of ROOMS) {
    const wall = createWall(number, { light: 'evening', tall: false });
    for (const mesh of [...wall.still.children, ...wall.moving.children]) {
      for (const name of ['position', 'color']) {
        assert.ok(mesh.geometry.attributes[name].array.every(Number.isFinite), `room ${number}: ${mesh.name} ${name}`);
      }
    }
    wall.dispose();
  }
});

test('nothing of a room stands where a toy stands or lies under a button, on any visit', () => {
  for (const [tall, corner] of [[true, false], [false, false], [false, true]]) {
    const lie = LIES[tall ? 'tall' : 'wide'];
    for (const number of ROOMS) {
      for (const visit of VISITS) {
        const where = `room ${number}, visit ${visit}, ${tall ? 'tall' : 'wide'}`;
        const points = shown(around(number, visit, tall, corner).getObjectByName('props').geometry);
        for (const zone of [...lie.toys, lie.buttons]) {
          const hit = points.find((point) => inside(point, zone));
          assert.equal(hit, undefined, `${where}: a thing at ${hit?.map((n) => n.toFixed(2))} in ${zone}`);
        }
      }
    }
  }
});

test('behind the name and the buttons nothing hangs or stands on the wall, and no toy has a thing of it before its feet', () => {
  for (const tall of [true, false]) {
    const lie = LIES[tall ? 'tall' : 'wide'];
    for (const number of ROOMS) {
      const wall = createWall(number, { light: 'day', tall });
      const picture = wall.still.getObjectByName('wall').geometry;
      for (const { name, stands, from, to } of wall.things) {
        const box = boxOf(shown(picture, from * 3, to * 3, -1));
        const zones = [lie.name, lie.buttons, ...(stands ? lie.toys : [])];
        const zone = zones.find((taken) => meets(box, taken));
        assert.equal(zone, undefined, `room ${number}, ${tall ? 'tall' : 'wide'}: the ${name} at ${box.map((n) => n.toFixed(2))} is in ${zone}`);
      }
      wall.dispose();
    }
  }
});

test('the things in the free corner: on a tablet on its side one thing comes back under the buttons', () => {
  let moved = 0;
  for (const number of ROOMS) {
    const without = around(number, 1, false).getObjectByName('props').geometry.attributes.position.count;
    const withCorner = around(number, 1, false, true).getObjectByName('props').geometry.attributes.position.count;
    assert.ok(withCorner >= without);
    if (withCorner > without) moved += 1;
  }
  assert.ok(moved >= 3, `${moved} rooms`);
});

test('the picture of every room stays inside 40,000 triangles', (t) => {
  let worst = 0;
  for (const number of ROOMS) {
    for (const tall of [true, false]) {
      for (const visit of VISITS) {
        const group = around(number, visit, tall, !tall);
        const wall = createWall(number, { light: LIGHT[visit - 1], tall });
        const { triangles } = workload([group, wall.still, wall.moving], { shadows: false, actorInk: false, sceneInk: true });
        worst = Math.max(worst, triangles);
        wall.dispose();
      }
    }
  }
  t.diagnostic(`${Math.round(worst)} triangles`);
  assert.ok(worst <= 40_000, `${worst}`);
});

/** A canvas of a phone held upright, and Pip's part of it. */
const PHONE = [375, 667, { x: 16, y: 152, width: 343, height: 299 }];
const TABLET = [1024, 768, { x: 16, y: 16, width: 407, height: 736 }];
const ATTIC = { number: 5, visit: 1, evening: false };

/** Steps until the room is there. */
function arrive(view) {
  let steps = 0;
  while ((view.room.building || !view.behind) && steps < 200) {
    view.update(0.03);
    steps += 1;
  }
  return steps;
}

function start([width, height, part], room = ATTIC) {
  const view = createShelfScene();
  view.resize(width, height, part);
  view.showPip([], room);
  return view;
}

test('a room is built in steps; until then there is nothing behind Pip and his rug lies there', () => {
  const view = start(PHONE);
  const rug = () => view.scene.children.find((child) => child.geometry?.type === 'CircleGeometry' && child.name !== 'shade');
  view.update(0.03);
  assert.equal(view.behind, null);
  assert.equal(rug().visible, true);
  assert.ok(arrive(view) >= 3);
  assert.equal(rug().visible, false);
  assert.equal(view.scene.getObjectByName('shade').visible, true);
  view.dispose();
});

test('the room fades in within 0.2 seconds, and with calm motion it is there at once', () => {
  for (const calm of [false, true]) {
    const view = start(PHONE);
    view.setCalm(calm);
    while (!view.behind) view.update(0.03);
    assert.equal(view.behind.fade < 1, !calm);
    view.update(0.2);
    assert.equal(view.behind.fade, 1);
    view.dispose();
  }
});

test('while another room is built, the one before it stays', () => {
  const view = start(PHONE);
  arrive(view);
  const first = view.behind.key;
  // A quarter turn: the canvas lies the other way, and the room is built for that.
  view.resize(...TABLET);
  assert.equal(view.behind.key, first);
  view.update(0.03);
  assert.equal(view.behind.key, first);
  arrive(view);
  assert.notEqual(view.behind.key, first);
  assert.equal(view.behind.fade, 1, 'one room takes the place of the other');
  view.dispose();
});

test('the evening and a later visit have their own light', () => {
  const tones = [[false, 1], [true, 1], [false, 3]].map(([evening, visit]) => {
    const view = start(PHONE, { number: 1, visit, evening });
    arrive(view);
    const { color } = view.room.wall.still.getObjectByName('wall').geometry.attributes;
    const sum = color.array.reduce((a, b) => a + b, 0) / color.count;
    view.dispose();
    return sum;
  });
  assert.ok(tones[1] < tones[0] * 0.85, `the evening is darker: ${tones}`);
  assert.ok(tones[2] < tones[0], `the morning is warmer: ${tones}`);
});

test('what moves in a room moves, and stands still with calm motion', () => {
  for (const [number, kinds] of [[7, ['pendulum']], [10, ['cloud', 'cloud', 'wheel', 'cabins', 'flags']], [4, ['cloud', 'cloud']], [1, []]]) {
    const view = start(TABLET, { number, visit: 1, evening: false });
    arrive(view);
    const parts = view.room.wall.moving.children;
    assert.deepEqual(parts.map((mesh) => mesh.name), kinds, `room ${number}`);
    assert.equal(Boolean(view.behind.moving), kinds.length > 0);
    const state = () => JSON.stringify(parts.map((mesh) => [mesh.position.x, mesh.rotation.z, mesh.geometry.attributes.position.array[0]]));
    const before = state();
    view.update(1);
    if (kinds.length) assert.notEqual(state(), before, `room ${number} moves`);
    view.setCalm(true);
    view.update(0);
    const still = state();
    view.update(1);
    assert.equal(state(), still, `room ${number} is calm`);
    view.dispose();
  }
});

test('the shelf screen keeps nothing of the start screen', () => {
  const view = start(PHONE);
  arrive(view);
  view.show(() => []);
  assert.equal(view.behind, null);
  assert.equal(view.scene.getObjectByName('shade'), undefined);
  view.dispose();
});

/** A renderer that only counts. */
function counting() {
  const seenBy = { scenes: [], copies: 0 };
  return {
    seenBy,
    renderer: {
      clear() {},
      clearDepth() {},
      render: (scene) => seenBy.scenes.push(scene),
      getDrawingBufferSize: (size) => size.set(400, 300),
      copyFramebufferToTexture: () => { seenBy.copies += 1; },
    },
  };
}

test('the room is drawn once, and from then on its picture', () => {
  const { seenBy, renderer } = counting();
  const backdrop = createBackdrop(renderer);
  const behind = { scene: { room: true }, moving: null, camera: {}, key: 'a', fade: 1 };
  for (let i = 0; i < 5; i++) backdrop.draw(behind);
  assert.equal(seenBy.scenes.filter((scene) => scene === behind.scene).length, 1);
  assert.equal(seenBy.copies, 1);
  backdrop.draw({ ...behind, key: 'b' });
  assert.equal(seenBy.copies, 2);
  backdrop.forget();
  backdrop.draw({ ...behind, key: 'b' });
  assert.equal(seenBy.copies, 3, 'drawn again after a lost or a hidden canvas');
  backdrop.dispose();
});

test('a room gives back its shapes and its light when it goes', () => {
  const view = start(PHONE);
  arrive(view);
  const meshes = [...view.room.group.children, ...view.room.wall.still.children, ...view.room.wall.moving.children];
  const freed = new Set();
  for (const mesh of meshes) mesh.geometry.addEventListener('dispose', () => freed.add(mesh.geometry));
  const light = view.room.group.getObjectByName('ground').userData.light;
  let textureGone = false;
  light.addEventListener('dispose', () => { textureGone = true; });
  view.dispose();
  assert.equal(freed.size, new Set(meshes.map((mesh) => mesh.geometry)).size);
  assert.ok(textureGone);
  assert.equal(view.behind, null);
});

test('the floor behind Pip shares no lit shader with the board, which has another renderer', () => {
  for (const visit of VISITS) {
    const room = createStartRoom();
    room.aim(375, 667, { middle: 187, feet: 500, unit: 60, tall: true });
    room.want({ number: 1, visit, evening: false });
    while (room.building) room.step();
    const { material } = room.group.getObjectByName('ground');
    assert.ok(material !== floorMaterial && material !== bareFloorMaterial, `visit ${visit}`);
    room.want(null);
  }
});
