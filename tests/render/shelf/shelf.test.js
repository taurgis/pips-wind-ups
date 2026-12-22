/**
 * The toys of the shelf and Pip in the second canvas: a toy stands in the box the
 * page gives it, and the fullest shelf stays inside the budget of all three
 * qualities of docs/architecture.md section 4.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { levelToy, prizeOf } from '../../../src/app/shelf.js';
import { FEATS } from '../../../src/core/feats.js';
import { actorInk } from '../../../src/render/engine/materials.js';
import { createShelfScene } from '../../../src/render/shelf/shelfScene.js';
import { SETS } from '../../../src/shared/campaign.js';

const WIDTH = 360;
const HEIGHT = 500;

/** `toys` in rows of `across`, each in a box of 56 by 60 pixels. */
const boxes = (toys, across = 5) => toys.map((toy, i) => ({
  key: toy.key, kind: toy.kind, color: toy.color,
  box: { x: 20 + (i % across) * 64, y: 20 + Math.floor(i / across) * 66, width: 56, height: 60 },
}));

const EARNED = [...SETS.map((_, i) => prizeOf({ set: i + 1 })), ...FEATS.map((feat) => prizeOf({ feat }))];
const BEFORE = Array.from({ length: 40 }, (_, i) => ({ key: `level:${i + 1}`, ...levelToy(i + 1) }));

/** Draw calls and triangles; this view casts no shadows. */
function workload(scene) {
  let calls = 0;
  let triangles = 0;
  scene.traverseVisible((object) => {
    if (!object.isMesh) return;
    const count = object.isInstancedMesh ? object.count : 1;
    if (!count || (object.userData.ink && object.material === actorInk && !actorInk.visible)) return;
    calls += 1;
    triangles += (object.geometry.index.count / 3) * count;
  });
  return { calls, triangles };
}

function shelf(spots) {
  const view = createShelfScene();
  view.resize(WIDTH, HEIGHT);
  view.show(() => spots);
  return view;
}

const bodies = (view) => view.scene.children.at(-1).children
  .filter((mesh) => ['robot', 'mouse', 'train', 'duck', 'teapot', 'ladybird', 'horse'].includes(mesh.name));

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
    const { calls, triangles } = workload(shelf(spots).scene);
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
    const view = createShelfScene();
    view.resize(width, height);
    view.showPip();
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
