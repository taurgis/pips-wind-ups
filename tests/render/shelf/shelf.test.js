/**
 * The toys of the shelf and Pip in the second canvas: a toy stands in the box the
 * page gives it, and the fullest shelf stays inside the budget of all three
 * qualities of docs/architecture.md section 4. On the start screen the toys stand
 * beside Pip or before him, never in front of him.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4, Vector3 } from 'three';
import { levelToy, prizeOf } from '../../../src/app/shelf.js';
import { FEATS } from '../../../src/core/feats.js';
import { actorInk } from '../../../src/render/engine/materials.js';
import { createShelfScene } from '../../../src/render/shelf/shelfScene.js';
import { KINDS } from '../../../src/render/toys/kinds.js';
import { SETS } from '../../../src/shared/campaign.js';
import { workload } from '../../helpers/workload.mjs';

const WIDTH = 360;
const HEIGHT = 500;

/** `toys` in rows of `across`, each in a box of 56 by 60 pixels. */
const boxes = (toys, across = 5) => toys.map((toy, i) => ({
  key: toy.key, kind: toy.kind, color: toy.color, finish: toy.finish,
  box: { x: 20 + (i % across) * 64, y: 20 + Math.floor(i / across) * 66, width: 56, height: 60 },
}));

/** This view casts no shadows, and has no ink line but that of the toys. */
const drawn = (scene) => workload([scene], { shadows: false, actorInk: actorInk.visible, sceneInk: true });

const EARNED = [...SETS.map((_, i) => prizeOf({ set: i + 1 })), ...FEATS.map((feat) => prizeOf({ feat }))];
const BEFORE = Array.from({ length: 40 }, (_, i) => ({ key: `level:${i + 1}`, ...levelToy(i + 1) }));

function shelf(spots) {
  const view = createShelfScene();
  view.resize(WIDTH, HEIGHT);
  view.show(() => spots);
  return view;
}

const bodies = (view) => {
  const found = [];
  view.scene.traverseVisible((mesh) => {
    if (Object.keys(KINDS).includes(mesh.name)) found.push(mesh);
  });
  return found;
};

test('every toy stands inside its box', () => {
  const spots = boxes(EARNED);
  const view = shelf(spots);
  const box = new Box3();
  const point = new Vector3();
  const matrix = view.camera.matrix.clone();
  view.camera.updateMatrixWorld(true);
  let seen = 0;
  for (const mesh of bodies(view)) {
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
      box.getCenter(point).project(view.camera);
      const x = ((point.x + 1) / 2) * WIDTH;
      const y = ((1 - point.y) / 2) * HEIGHT;
      const spot = spots.find(({ box: at }) => x >= at.x && x <= at.x + at.width && y >= at.y && y <= at.y + at.height);
      assert.ok(spot, `a ${mesh.name} stands beside its box`);
      assert.ok(box.max.x - box.min.x <= spot.box.width * 1.02, `${mesh.name} is too wide`);
      seen += 1;
    }
  }
  assert.equal(seen, 33);
});

test('the boxes are asked again after a resize', () => {
  let asked = 0;
  const view = createShelfScene();
  view.resize(WIDTH, HEIGHT);
  view.show(() => { asked += 1; return boxes(EARNED.slice(0, 3)); });
  view.resize(HEIGHT, WIDTH);
  assert.equal(asked, 2);
  view.dispose();
});

for (const [label, spots] of [
  ['an empty shelf with Pip', [{ key: 'pip', pip: true, box: { x: 80, y: 100, width: 200, height: 220 } }]],
  ['all 33 toys and the four on the button', boxes([...EARNED, ...BEFORE.slice(-4)])],
  ['the forty toys from before', boxes(BEFORE, 4)],
]) {
  // The smallest budget of the three is Battery saver's: 40 draw calls and 40,000 triangles.
  test(`${label} stays inside the budget of all three qualities`, (t) => {
    const { calls, triangles } = drawn(shelf(spots).scene);
    t.diagnostic(`${calls} draw calls, ${Math.round(triangles)} triangles`);
    assert.ok(calls <= 40, `${calls} draw calls`);
    assert.ok(triangles <= 40_000, `${triangles} triangles`);
  });
}

/** The first toy's place and turn, as drawn. */
const firstToy = (view) => [...bodies(view).find((mesh) => mesh.name === 'robot').instanceMatrix.array.slice(0, 16)];

test('a wound toy dances and comes to rest where it stood', () => {
  const view = shelf(boxes(EARNED));
  view.update(0);
  const rest = firstToy(view);
  assert.equal(view.update(0.1), false, 'nothing moves by itself');
  view.dance('set:1');
  assert.equal(view.lively, true);
  view.update(0.9);
  assert.notDeepEqual(firstToy(view), rest);
  view.update(2);
  assert.deepEqual(firstToy(view), rest);
  assert.equal(view.lively, false);
  assert.equal(view.update(0.1), false);
  view.dance('no such toy');
  assert.equal(view.lively, false);
  view.dispose();
});

test('with calm motion a wound toy stays in place', () => {
  const view = shelf(boxes(EARNED));
  view.setCalm(true);
  view.update(0);
  const rest = firstToy(view);
  view.dance('set:1');
  view.update(0.9);
  assert.deepEqual(firstToy(view), rest);
});

test('the rug under Pip lies whole inside the canvas, however it is shaped', () => {
  for (const [width, height] of [[343, 293], [262, 355], [320, 214], [520, 768], [520, 260], [200, 600]]) {
    const view = corner(width, height, trio(['robot', 'mouse', 'train']));
    const rug = view.scene.children.find((child) => child.geometry?.type === 'CircleGeometry');
    view.scene.updateMatrixWorld();
    view.camera.updateMatrixWorld();
    const points = rug.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const at = new Vector3().fromBufferAttribute(points, i).applyMatrix4(rug.matrixWorld).project(view.camera);
      assert.ok(Math.abs(at.x) <= 1 && Math.abs(at.y) <= 1, `${width}x${height}: ${at.x.toFixed(3)}, ${at.y.toFixed(3)}`);
    }
  }
});

/** The canvas of the start screen at 320x568, 375x667, 667x375, 844x390, 768x1024 and 1024x768, and at 568x320 and 1280x800. */
const STAGES = [[300, 219], [343, 299], [260, 355], [334, 370], [520, 420], [407, 736], [230, 300], [513, 768]];
const KINDS_ALL = ['robot', 'mouse', 'train', 'duck', 'teapot', 'ladybird', 'horse'];
const trio = (kinds) => kinds.map((kind, i) => ({ key: `toy:${i}`, kind, color: i }));

/** Pip is drawn first; the toys come some steps later. @returns {number} the steps it took */
function arrive(view) {
  let steps = 0;
  while (!bodies(view).length && steps < 40) {
    view.update(0.03);
    steps += 1;
  }
  return steps;
}

function corner(width, height, toys) {
  const view = createShelfScene();
  view.resize(width, height);
  view.showPip(toys);
  arrive(view);
  view.update(0);
  return view;
}

/** A point of the world, in pixels of the canvas. */
function onScreen(view, point, width, height) {
  point.project(view.camera);
  return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
}

/** The rectangle of the canvas that each toy covers. */
function toyRects(view, width, height) {
  const matrix = new Matrix4();
  const rects = [];
  for (const mesh of bodies(view)) {
    const { boundingBox } = mesh.geometry;
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const position = mesh.geometry.attributes.position;
      const rect = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity, kind: mesh.name, boundingBox };
      for (let n = 0; n < position.count; n++) {
        const { x, y } = onScreen(view, new Vector3().fromBufferAttribute(position, n).applyMatrix4(matrix), width, height);
        Object.assign(rect, {
          left: Math.min(rect.left, x), right: Math.max(rect.right, x), top: Math.min(rect.top, y), bottom: Math.max(rect.bottom, y),
        });
      }
      rects.push(rect);
    }
  }
  return rects;
}

/** Every point of Pip as he is posed now, in pixels of the canvas. */
function pipPoints(view, width, height) {
  view.scene.updateMatrixWorld(true);
  view.camera.updateMatrixWorld(true);
  const fox = view.scene.getObjectByName('pip');
  return Array.from({ length: fox.geometry.attributes.position.count }, (_, i) => {
    const point = fox.getVertexPosition(i, new Vector3()).applyMatrix4(fox.matrixWorld);
    return onScreen(view, point, width, height);
  });
}

test('on the start screen every toy is whole in the canvas and none is in front of Pip, also while he jumps', () => {
  for (const [width, height] of STAGES) {
    for (let first = 0; first < KINDS_ALL.length; first++) {
      const kinds = [0, 1, 2].map((n) => KINDS_ALL[(first + n) % KINDS_ALL.length]);
      const view = corner(width, height, trio(kinds));
      view.camera.updateMatrixWorld(true);
      const rects = toyRects(view, width, height);
      assert.equal(rects.length, 3);
      for (const { kind, left, right, top, bottom } of rects) {
        assert.ok(left >= 0 && right <= width && top >= 0 && bottom <= height, `${width}x${height}: the ${kind} is cut off`);
      }
      const clear = (when) => {
        for (const point of pipPoints(view, width, height)) {
          const hidden = rects.find(({ left, right, top, bottom }) => point.x > left && point.x < right && point.y > top && point.y < bottom);
          assert.ok(!hidden, `${width}x${height}: the ${hidden?.kind} is at Pip ${when}`);
        }
      };
      clear('at rest');
      view.dance();
      // The whole of a pounce and its bow: stretched out in both, with his tail behind him.
      for (let n = 0; n < 36; n++) {
        view.update(0.05);
        clear('while he jumps');
        for (const { x, y } of pipPoints(view, width, height)) {
          assert.ok(x >= 0 && x <= width && y >= 0 && y <= height, `${width}x${height}: Pip leaves the canvas`);
        }
      }
      view.dispose();
    }
  }
});

test('Pip is there first, and the toys follow in steps; from then on they are there at once', () => {
  const view = createShelfScene();
  view.resize(343, 299);
  view.showPip(trio(['robot', 'mouse', 'train']));
  view.update(0);
  assert.ok(view.scene.getObjectByName('pip'));
  assert.equal(bodies(view).length, 0);
  assert.equal(view.pick(10, 250), null);
  // Three steps for Pip alone, then one for each shape and one to place them.
  assert.ok(arrive(view) >= 7);
  assert.equal(bodies(view).length, 3);
  view.resize(260, 355);
  assert.equal(bodies(view).length, 3);
  view.dispose();
});

test('the first time, each step sends one mesh to the graphics chip and no picture shows a part of the toys', async () => {
  const view = createShelfScene();
  view.resize(343, 299);
  view.showPip(trio(['robot', 'duck', 'horse']));
  /** The meshes of the scene that the camera would draw now. */
  const drawn = () => {
    const names = [];
    view.scene.traverseVisible((mesh) => {
      if (mesh.isMesh && mesh.layers.isEnabled(0) && (!mesh.isInstancedMesh || mesh.count > 0)) names.push(mesh.name);
    });
    return names;
  };
  const alone = [];
  let compiled = 0;
  const renderer = {
    shadowMap: { enabled: false },
    setScissor() {},
    setScissorTest() {},
    render: () => alone.push(drawn()),
    compileAsync: () => { compiled += 1; return Promise.resolve(); },
  };
  for (let step = 0; step < 80 && !bodies(view).length; step++) {
    const before = alone.length;
    view.update(0.03, /** @type {any} */ (renderer));
    assert.ok(alone.length - before <= 1, 'one picture alone a step');
    await new Promise((resolve) => setImmediate(resolve));
  }
  // All three at once: no picture before this one showed any of them.
  assert.equal(bodies(view).length, 3);
  assert.ok(alone.length >= 10, `${alone.length} meshes were sent`);
  // Only one mesh without a name, the shade: Pip and his rug are on screen already.
  assert.equal(alone.filter(([only]) => !only).length, 1);
  for (const names of alone) assert.equal(names.length, 1, names.join());
  for (const name of ['robot', 'duck', 'horse', 'keys', 'eyes-open']) assert.ok(alone.some(([only]) => only === name), name);
  assert.ok(compiled > 0);
  view.dispose();
});

test('a finger finds each toy of the start screen, and Pip everywhere else', () => {
  for (const [width, height] of STAGES) {
    const view = corner(width, height, trio(['robot', 'duck', 'horse']));
    view.camera.updateMatrixWorld(true);
    for (const { kind, left, right, top, bottom } of toyRects(view, width, height)) {
      const key = view.pick((left + right) / 2, (top + bottom) / 2);
      assert.equal(key, `toy:${['robot', 'duck', 'horse'].indexOf(kind)}`, `${width}x${height}: ${kind}`);
    }
    const middle = pipPoints(view, width, height);
    assert.equal(view.pick(width / 2, Math.min(...middle.map(({ y }) => y)) + 10), null);
    view.dispose();
  }
});

test('on the start screen a tapped toy dances alone, and with calm motion everything stays still', () => {
  const view = corner(343, 299, trio(['robot', 'mouse', 'train']));
  const rest = firstToy(view);
  view.dance('toy:0');
  view.update(0.9);
  assert.notDeepEqual(firstToy(view), rest);
  view.update(2);
  assert.deepEqual(firstToy(view), rest);
  assert.equal(view.lively, false);
  view.setCalm(true);
  view.update(0);
  view.dance('toy:0');
  view.dance();
  assert.equal(view.lively, false);
  assert.equal(view.update(0.5), false);
  view.dispose();
});

test('the floor meets the wall behind Pip, above the rug', () => {
  for (const [width, height] of STAGES) {
    const view = corner(width, height, trio(['robot', 'mouse', 'train']));
    const ys = pipPoints(view, width, height).map(({ y }) => y);
    assert.ok(view.floor > Math.min(...ys) && view.floor < Math.max(...ys), `${width}x${height}: ${view.floor}`);
    view.dispose();
  }
});

// Balanced, the quality the start screen is drawn for: 60 draw calls and 100,000 triangles.
test('the start screen with any three toys stays inside the budget of Balanced', (t) => {
  let worst = { calls: 0, triangles: 0 };
  for (let first = 0; first < KINDS_ALL.length; first++) {
    const view = corner(343, 299, trio([0, 1, 2].map((n) => KINDS_ALL[(first + n) % KINDS_ALL.length])));
    const load = drawn(view.scene);
    worst = { calls: Math.max(worst.calls, load.calls), triangles: Math.max(worst.triangles, load.triangles) };
    view.dispose();
  }
  t.diagnostic(`${worst.calls} draw calls, ${Math.round(worst.triangles)} triangles`);
  assert.ok(worst.calls <= 60, `${worst.calls} draw calls`);
  assert.ok(worst.triangles <= 100_000, `${worst.triangles} triangles`);
});

test('the middle of the rug lies just on its edge, on the start screen and on the empty shelf', () => {
  const view = createShelfScene();
  view.resize(343, 299);
  view.showPip();
  const above = () => {
    view.scene.updateMatrixWorld(true);
    const rug = view.scene.children.find((child) => child.geometry?.type === 'CircleGeometry');
    const [middle] = rug.children;
    return middle.getWorldPosition(new Vector3()).y - rug.getWorldPosition(new Vector3()).y;
  };
  assert.ok(above() > 0 && above() <= 1, `${above()}`);
  view.show(() => [{ key: 'pip', pip: true, box: { x: 80, y: 100, width: 200, height: 220 } }]);
  assert.ok(above() > 0 && above() <= 1, `${above()}`);
  view.dispose();
});

test('Pip sits in his canvas and moves unless motion is calm', () => {
  const view = createShelfScene();
  view.resize(320, 260);
  view.showPip();
  assert.equal(view.lively, false, 'Pip breathing');
  assert.equal(view.update(0.1), true);
  view.dance();
  assert.equal(view.lively, true);
  view.update(2);
  assert.equal(view.lively, false);
  view.setCalm(true);
  view.update(0);
  assert.equal(view.update(0.1), false);
  view.show(() => boxes(EARNED.slice(0, 1)));
  view.dispose();
});
