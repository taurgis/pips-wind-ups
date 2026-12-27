/**
 * The drawing budgets of docs/architecture.md section 4, for the fullest mat:
 * 5 x 7 tiles with 16 toys of at most seven kinds, two jacks-in-the-box, one shut
 * and one out, the playroom and Pip. Counted from the scene itself, with the
 * shadow and ink passes. This is workload, not frames per second.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY } from '../../../src/render/engine/quality.js';
import { createPip } from '../../../src/render/pip/Pip.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { createJacks } from '../../../src/render/scene/extras/jacks.js';
import { KINDS as SHAPES } from '../../../src/render/toys/kinds.js';
import { createToyBatch } from '../../../src/render/toys/ToyBatch.js';
import { workload } from '../../helpers/workload.mjs';

const BUDGET = {
  high: { calls: 80, triangles: 200_000, toy: 3000 },
  balanced: { calls: 60, triangles: 100_000, toy: 1500 },
  saver: { calls: 40, triangles: 40_000, toy: 700 },
};

/** Draw calls kept free for chevrons, tile lights and effects of the board. */
const BOARD_CALLS = 8;
const BOARD_TRIANGLES = 4000;

const KINDS = Object.keys(SHAPES);
/** A level holds at most seven kinds (docs/level-plan.md, section 3). */
const MOST_KINDS = 7;
const TWO_JACKS = { cols: 5, rows: 7, jacks: [{ at: [1, 3], up: true }, { at: [3, 3], up: false }] };

/** A batch with every toy a deep sleeper on its cushion: the most it can cost. */
function fullBatch(preset, kinds) {
  const batch = createToyBatch({ preset, contact: true });
  batch.setToys(kinds.map((kind) => ({ kind, sleep: 2 }))).forEach((toy, i) => {
    toy.x = (i % 5) - 2;
    toy.z = Math.floor(i / 5) - 3;
    toy.cushion = { x: toy.x, z: toy.z };
  });
  batch.update(1);
  return batch;
}

for (const [preset, budget] of Object.entries(BUDGET)) {
  test(`${preset}: each kind of toy stays within ${budget.toy} triangles`, () => {
    for (const kind of KINDS) {
      const batch = fullBatch(preset, [kind]);
      let triangles = 0;
      for (const mesh of batch.root.children.filter((child) => !child.userData.ink)) {
        triangles += (mesh.geometry.index.count / 3) * mesh.count;
      }
      assert.ok(triangles <= budget.toy, `${kind}: ${triangles}`);
    }
  });

  test(`${preset}: the fullest level stays in budget, with room for the board`, (t) => {
    // Seven kinds at once cost the most draw calls; 16 of one kind the most triangles.
    const mixes = [
      ...KINDS.map((_, first) => Array.from({ length: 16 }, (__, i) => KINDS[(first + (i % MOST_KINDS)) % KINDS.length])),
      ...KINDS.map((kind) => Array(16).fill(kind)),
    ];
    const room = playroom.build(5, 7, preset);
    const jacks = createJacks(TWO_JACKS, preset);
    const pip = createPip({ preset });
    for (const mix of mixes) {
      const batch = fullBatch(preset, mix);
      // The engine keeps the line round toys and Pip at every quality (`fresh`), so it is counted.
      const { calls, triangles } = workload([room, batch.root, jacks.root, pip.group], { ...QUALITY[preset], actorInk: true });
      t.diagnostic(`${mix[0]}/${mix[1]}: ${calls} draw calls, ${Math.round(triangles)} triangles`);
      assert.ok(calls + BOARD_CALLS <= budget.calls, `${calls} draw calls`);
      assert.ok(triangles + BOARD_TRIANGLES <= budget.triangles, `${Math.round(triangles)} triangles`);
    }
  });
}

test('the draw calls do not grow with the number of toys', () => {
  const calls = (count) => workload([fullBatch('high', Array.from({ length: count }, (_, i) => ['robot', 'mouse', 'train'][i % 3])).root], QUALITY.high).calls;
  assert.equal(calls(16), calls(3));
});

test('a room is two meshes, with the ink line as an extra pass', () => {
  for (const preset of Object.keys(BUDGET)) {
    const meshes = [];
    playroom.build(5, 7, preset).traverse((child) => {
      if (child.isMesh && !child.userData.ink) meshes.push(child.name);
    });
    assert.deepEqual(meshes, ['ground', 'props']);
  }
});
