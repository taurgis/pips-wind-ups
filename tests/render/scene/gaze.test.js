/** Where Pip looks: at the toy that is tapped or hinted at, and while it drives off. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { createSession } from '../../../src/core/session.js';
import { createCompanion } from '../../../src/render/scene/companion.js';
import { finish, makeBoard, object, step } from './fake-engine.js';

/** The robot can drive, the train is blocked by it and the mouse sleeps. */
const LEVEL = {
  id: 2, room: 1, cols: 4, rows: 4,
  toys: [
    { kind: 'train', at: [0, 1], dir: 'R' },
    { kind: 'robot', at: [3, 1], dir: 'D' },
    { kind: 'mouse', at: [1, 3], dir: 'L', sleep: 1 },
  ],
};

/** Run Pip for a while: a toy is on its way, or not. */
function run(pip, seconds, moving = false) {
  for (let t = 0; t < seconds; t += 1 / 60) pip.update(1 / 60, moving);
}

/** Pip at the origin, facing +z, and his head. */
function companion() {
  const parent = new Group();
  const pip = createCompanion(parent, 'balanced');
  return { pip, head: parent.getObjectByName('pip').skeleton.bones.find((bone) => bone.name === 'head') };
}

test('his head follows a toy from one side to the other, and lets go a moment after it has come to rest', () => {
  const { pip, head } = companion();
  const toy = { x: 3, y: 0, z: 1 };
  pip.watch(toy);
  run(pip, 0.5, true);
  assert.ok(head.rotation.y > 0.25, `left: ${head.rotation.y}`);
  toy.x = -3;
  run(pip, 1, true);
  assert.ok(head.rotation.y < -0.25, `right: ${head.rotation.y}`);
  run(pip, 0.3);
  assert.ok(head.rotation.y < -0.25, 'still there');
  run(pip, 1);
  assert.equal(pip.watching, null);
});

test('he looks at the child to cheer, wave or nod off', () => {
  for (const mood of ['jump', 'wave', 'tired']) {
    const { pip } = companion();
    pip.watch({ x: 3, y: 0, z: 1 });
    pip.strike(mood);
    assert.equal(pip.watching, null, mood);
  }
});

/** The bones of the Pip of a board. */
const boneOf = (engine, name) => object(engine, 'pip').skeleton.bones.find((bone) => bone.name === name);
const spot = (bone) => {
  bone.updateWorldMatrix(true, false);
  return bone.getWorldPosition(new Vector3());
};

test('a hint keeps him sitting, lifts one paw and turns his head to the side of its toy', async () => {
  const turned = [];
  for (const toy of [0, 1]) {
    const { engine, board } = makeBoard(LEVEL);
    board.show(createSession(LEVEL).position, []);
    await step(board, 1.2);
    board.pipMood('point', toy);
    await step(board, 1);
    const paws = ['pawL', 'pawR'].map((name) => spot(boneOf(engine, name)).y);
    // One front paw up, as a fox that has spotted something; the other stays on the floor.
    assert.ok(Math.max(...paws) - Math.min(...paws) > 0.3, `toy ${toy}: ${paws}`);
    turned.push(boneOf(engine, 'head').rotation.y);
  }
  // The train lies left on the screen and the robot right: the board's hand points, his head follows.
  assert.ok(turned[1] - turned[0] > 0.3, `head ${turned}`);
});

test('he sees a tapped toy off before he says oops at the bump', async () => {
  const session = createSession(LEVEL);
  const { engine, board } = makeBoard(LEVEL);
  board.show(session.position, []);
  await step(board, 1.2);
  let atBump = null;
  await finish(board, board.play(session.tap(0), (cue) => {
    if (cue === 'bump') atBump = boneOf(engine, 'head').rotation.y;
  }));
  // The train stands to Pip's right hand as the child sees it: he has turned his head there.
  assert.ok(atBump !== null && Math.abs(atBump) > 0.1, `head at ${atBump}`);
});
