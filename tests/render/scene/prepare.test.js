/** What is done ahead of the tap on Play, and that the tap may come at any moment. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/index.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { createBoard } from '../../../src/render/scene/BoardScene.js';
import { fakeEngine, INSETS, object, toysOf } from './fake-engine.js';

const CARD = { kind: 'mouse', color: 0 };

/** A renderer that only remembers what each picture and each compile was of. */
function setUp(shadows = true) {
  const engine = fakeEngine();
  const pictures = [];
  const compiled = [];
  let scissor = null;
  const meshes = (scene) => {
    const found = [];
    scene.traverseVisible((child) => {
      if (child.isMesh && child.layers.isEnabled(0) && [child.material].flat().some((material) => material.visible) && (!child.isInstancedMesh || child.count > 0)) found.push(child);
    });
    return found;
  };
  engine.renderer = {
    shadowMap: { enabled: shadows, needsUpdate: false },
    getPixelRatio: () => 1,
    setViewport() {},
    setScissor(...box) { scissor = box; },
    setScissorTest(on) { if (!on) scissor = null; },
    render(scene) {
      pictures.push({ scene, meshes: meshes(scene), shadows: this.shadowMap.needsUpdate, scissor });
    },
    compileAsync(part, camera, scene = part) {
      compiled.push({ part, scene });
      return Promise.resolve();
    },
  };
  const board = createBoard(engine);
  board.setInsets(INSETS);
  return { engine, board, pictures, compiled };
}

/** The playroom, counting how often it was built. */
function counted() {
  const room = { ...playroom, built: 0 };
  room.build = (...args) => {
    room.built += 1;
    return playroom.build(...args);
  };
  return room;
}

const level = LEVELS[0];
const prepare = (board, room = playroom) => {
  const session = createSession(level);
  return board.prepare(level, session.position, session.canGo(), room, CARD);
};

async function runAll(steps) {
  for (const step of steps) await step();
}

test('every mesh of the level is drawn once by itself, in one pixel', async () => {
  const { engine, board, pictures, compiled } = setUp();
  await runAll(prepare(board));
  const onBoard = pictures.filter((picture) => picture.scene === engine.scene);
  assert.ok(onBoard.every((picture) => picture.meshes.length === 1), 'one object at a time');
  assert.ok(onBoard.every((picture) => picture.scissor.join() === '0,0,1,1'));
  const names = new Set(onBoard.map((picture) => picture.meshes[0].name));
  for (const name of ['ground', 'props', 'pip', 'pip ink', 'keys', 'eyes-open', 'chevrons']) {
    assert.ok(names.has(name), name);
  }
  // With its shadow in a picture of its own, after the one without. The furniture throws
  // none on Balanced, so it is drawn once.
  const picturesOf = (name) => onBoard.filter((picture) => picture.meshes[0].name === name).map((picture) => picture.shadows);
  assert.deepEqual(picturesOf('pip'), [false, true]);
  assert.deepEqual(picturesOf('props'), [false]);
  assert.ok(compiled.some(({ part, scene }) => scene === engine.scene && part.name === 'pip'));
  // The whole board is as it was afterwards.
  assert.ok(object(engine, 'ground').layers.isEnabled(0));
  assert.ok(object(engine, 'pip').layers.isEnabled(0));
  // And the card's picture has been drawn on its own stage.
  assert.ok(pictures.some((picture) => picture.scene !== engine.scene));
});

test('without shadows nothing is drawn twice', async () => {
  const { engine, board, pictures } = setUp(false);
  await runAll(prepare(board));
  const names = pictures.filter((picture) => picture.scene === engine.scene).map((picture) => picture.meshes[0].name);
  assert.equal(new Set(names).size, names.length);
});

test('the level opens without building the room or the card’s shapes again', async (t) => {
  const { board, pictures } = setUp();
  const before = globalThis.document;
  globalThis.document = { createElement: () => ({ style: {}, getContext: () => ({ drawImage() {} }) }) };
  t.after(() => { globalThis.document = before; });
  const room = counted();
  await runAll(prepare(board, room));
  const shapes = (scene) => {
    const found = new Set();
    scene.traverse((child) => child.geometry && found.add(child.geometry));
    return found;
  };
  const stage = pictures.at(-1).scene;
  const warmed = shapes(stage);
  board.load(level, createSession(level).position, room);
  assert.equal(room.built, 1);
  board.portrait(CARD.kind, CARD.color);
  assert.deepEqual([...shapes(stage)], [...warmed]);
});

test('a level may open after any step', async () => {
  const steps = [...prepare(setUp().board)].length;
  for (let done = 0; done <= steps; done++) {
    const { engine, board } = setUp();
    const iterator = prepare(board)[Symbol.iterator]();
    for (let i = 0; i < done; i++) await iterator.next().value();
    const next = LEVELS[1];
    const session = createSession(next);
    board.load(next, session.position, playroom);
    board.show(session.position, session.canGo());
    assert.equal(toysOf(engine).length, next.toys.length, `after step ${done}`);
    assert.ok(object(engine, 'ground').layers.isEnabled(0));
    board.dispose();
  }
});

test('without a renderer the room and the toys are still made ahead', async () => {
  const engine = fakeEngine();
  const board = createBoard(engine);
  await runAll(prepare(board));
  assert.ok(object(engine, 'ground'));
  assert.equal(toysOf(engine).length, level.toys.length);
});
