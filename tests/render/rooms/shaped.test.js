/** Mats with missing tiles (package L3): every shape of the recipes and of the levels is drawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { roomFor } from '../../../src/render/rooms/index.js';
import { enclosed } from '../../../src/render/rooms/shaped.js';
import { SHAPES } from '../../../docs/reference/level-variety/recipes.mjs';

const sets = Array.from({ length: 20 }, (_, i) => `set-${String(i + 6).padStart(2, '0')}`);
const levels = (await Promise.all(sets.map((name) => import(`../../../src/levels/${name}.js`)))).flatMap((module) => module.default);

const MATS = [
  ...Object.entries(SHAPES).flatMap(([size, shapes]) => shapes.map((holes) => {
    const [cols, rows] = size.split('x').map(Number);
    return { name: `recipe ${size} ${holes.join(' ')}`, cols, rows, holes };
  })),
  ...levels.filter((level) => level.holes?.length).map(({ id, cols, rows, holes }) => ({ name: `level ${id}`, cols, rows, holes })),
];

const ray = new Raycaster();
const DOWN = new Vector3(0, -1, 0);
const from = new Vector3();

/** How high the picture is at (x, z), seen from above. */
function heightAt(meshes, x, z) {
  ray.set(from.set(x, 5, z), DOWN);
  return ray.intersectObjects(meshes, false)[0]?.point.y ?? -Infinity;
}

test('every shape has tiles where there are tiles, an edge round them, and floor where there are none', () => {
  for (const { name, cols, rows, holes } of MATS) {
    const room = roomFor(1).build(cols, rows, 'balanced', holes);
    const meshes = room.children;
    const gone = new Set(holes.map(([c, r]) => `${c},${r}`));
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const [x, z] = [c - (cols - 1) / 2, r - (rows - 1) / 2];
        if (!gone.has(`${c},${r}`)) {
          assert.ok(Math.abs(heightAt(meshes, x + 0.1, z + 0.13)) < 1e-6, `${name}: no tile at ${c},${r}`);
          continue;
        }
        assert.ok(heightAt(meshes, x + 0.1, z + 0.13) < -0.2, `${name}: something fills ${c},${r}`);
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [nc, nr] = [c + dc, r + dr];
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || gone.has(`${nc},${nr}`)) continue;
          // Just past the tile, inside the gap: the rim of the mat.
          const y = heightAt(meshes, x + dc * 0.46 + dr * 0.1, z + dr * 0.46 + dc * 0.1);
          assert.ok(Math.abs(y + 0.02) < 1e-3, `${name}: no edge beside ${nc},${nr} towards ${c},${r} (${y})`);
        }
      }
    }
  }
});

test('a hole inside is told from a notch at the side', () => {
  assert.deepEqual([...enclosed(5, 7, [[2, 3], [0, 0], [1, 0], [1, 1]])], ['2,3']);
  assert.deepEqual([...enclosed(4, 6, [[1, 2], [2, 2], [1, 3], [2, 3]])].sort(), ['1,2', '1,3', '2,2', '2,3']);
  assert.equal(enclosed(4, 6, [[0, 2], [1, 2], [2, 2], [3, 2]]).size, 0, 'a row that cuts the mat in two');
});

test('a shaped mat stays two meshes and costs about what a whole one does', () => {
  const triangles = (group) => group.children.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0);
  for (const preset of ['high', 'balanced', 'saver']) {
    const whole = triangles(roomFor(1).build(5, 7, preset));
    let most = 0;
    for (const { cols, rows, holes } of MATS) {
      const room = roomFor(1).build(cols, rows, preset, holes);
      assert.deepEqual(room.children.map((mesh) => mesh.name), ['ground', 'props']);
      if (cols === 5 && rows === 7) most = Math.max(most, triangles(room));
    }
    assert.ok(most - whole < 900, `${preset}: ${most - whole} triangles more`);
  }
});
