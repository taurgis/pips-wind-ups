/**
 * The shelf and Pip in the second canvas: everything fits, a tap finds its toy,
 * and forty toys stay inside the Balanced budget of docs/architecture.md section 4.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { actorInk } from '../../../src/render/engine/materials.js';
import { cellAt, shelfLayout } from '../../../src/render/shelf/layout.js';
import { createShelfScene } from '../../../src/render/shelf/shelfScene.js';

const KINDS = ['robot', 'mouse', 'train'];
const SIZES = { phone: [355, 560], small: [304, 456], side: [620, 290], tablet: [736, 900] };

const entries = (unlocked) => Array.from({ length: 40 }, (_, i) => ({
  level: i + 1, kind: KINDS[i % 3], color: i % 6, unlocked: unlocked(i),
}));

/** Draw calls and triangles; this view casts no shadows. */
function workload(scene) {
  let calls = 0;
  let triangles = 0;
  scene.traverseVisible((object) => {
    if (!object.isMesh) return;
    const count = object.isInstancedMesh ? object.count : 1;
    if (!count || (object.userData.ink && object.material === actorInk && !actorInk.visible)) return;
    assert.ok(!object.castShadow || object.isSkinnedMesh || object.isInstancedMesh);
    calls += 1;
    triangles += (object.geometry.index.count / 3) * count;
  });
  return { calls, triangles };
}

function shelf(size, unlocked) {
  const view = createShelfScene();
  view.resize(...SIZES[size]);
  view.show(entries(unlocked));
  return view;
}

for (const [name, [width, height]] of Object.entries(SIZES)) {
  test(`forty places fit on a ${name} canvas, large enough to tap`, () => {
    const { boards, cells } = shelfLayout(width, height);
    assert.equal(boards.length, 5);
    assert.equal(cells.length, 40);
    for (const cell of cells) {
      assert.ok(cell.x >= 0 && cell.x + cell.width <= width + 0.01, 'inside, across');
      assert.ok(cell.y >= 0 && cell.y + cell.height <= height + 0.01, 'inside, down');
      assert.ok(cell.width >= 44 && cell.height >= 44, `${Math.round(cell.width)}x${Math.round(cell.height)}`);
    }
    cells.forEach((cell, i) => assert.equal(cellAt(cells, cell.x + cell.width / 2, cell.y + cell.height / 2), i));
  });

  test(`toys on a ${name} canvas stay in their own place`, () => {
    const view = shelf(name, () => true);
    const { cells } = shelfLayout(width, height);
    const bodies = view.scene.children.at(-1).children.filter((mesh) => KINDS.includes(mesh.name));
    const [matrix, box, point] = [new (view.camera.matrix.constructor)(), new Box3(), new Vector3()];
    view.camera.updateMatrixWorld(true);
    for (const mesh of bodies) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        mesh.geometry.computeBoundingBox();
        box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
        // Where its middle shows on the canvas.
        box.getCenter(point).project(view.camera);
        const x = ((point.x + 1) / 2) * width;
        const y = ((1 - point.y) / 2) * height;
        assert.ok(cellAt(cells, x, y) >= 0);
        assert.ok(box.max.x - box.min.x <= cells[0].width * 1.02, `${mesh.name} is too wide`);
        assert.ok(box.max.y - box.min.y <= cells[0].height * 1.25, `${mesh.name} is too high`);
      }
    }
  });
}

for (const [label, unlocked] of [['no', () => false], ['half of the', (i) => i < 20], ['all forty', () => true]]) {
  test(`with ${label} toys the shelf stays inside the Balanced budget`, (t) => {
    const { calls, triangles } = workload(shelf('phone', unlocked).scene);
    t.diagnostic(`${calls} draw calls, ${Math.round(triangles)} triangles`);
    assert.ok(calls <= 60, `${calls} draw calls`);
    assert.ok(triangles <= 100_000, `${triangles} triangles`);
  });
}

test('only a toy that is there can be picked', () => {
  const view = shelf('phone', (i) => i === 3);
  const { cells } = shelfLayout(...SIZES.phone);
  const middle = (i) => [cells[i].x + cells[i].width / 2, cells[i].y + cells[i].height / 2];
  assert.equal(view.pick(...middle(3)), 3);
  assert.equal(view.pick(...middle(4)), -1);
  assert.equal(view.pick(-5, -5), -1);
});

/** The first toy's place and turn, as drawn. */
const firstToy = (view) => {
  const mesh = view.scene.children.at(-1).children.find((child) => child.name === 'robot');
  return [...mesh.instanceMatrix.array.slice(0, 16)];
};

test('a wound toy dances and comes to rest where it stood', () => {
  const view = shelf('phone', () => true);
  view.update(0);
  const rest = firstToy(view);
  assert.equal(view.update(0.1), false, 'nothing moves by itself');
  view.dance(0);
  view.update(0.9);
  assert.notDeepEqual(firstToy(view), rest);
  view.update(2);
  assert.deepEqual(firstToy(view), rest);
  assert.equal(view.update(0.1), false);
});

test('with calm motion a wound toy stays in place', () => {
  const view = shelf('phone', () => true);
  view.setCalm(true);
  view.update(0);
  const rest = firstToy(view);
  view.dance(0);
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
  assert.equal(view.pick(10, 10), 0);
  assert.equal(view.update(0.1), true);
  view.dance(0);
  view.update(2);
  view.setCalm(true);
  view.update(0);
  assert.equal(view.update(0.1), false);
  view.show(entries(() => true));
  view.dispose();
});

test('only a jump or a dance asks for every frame', () => {
  const view = createShelfScene();
  view.resize(320, 260);
  view.showPip();
  assert.equal(view.lively, false, 'Pip breathing');
  view.dance(0);
  assert.equal(view.lively, true);
  view.update(2);
  assert.equal(view.lively, false);
  view.show(entries(() => true));
  assert.equal(view.lively, false);
  view.dance(3);
  assert.equal(view.lively, true);
  view.update(2);
  assert.equal(view.lively, false);
  view.dispose();
});
