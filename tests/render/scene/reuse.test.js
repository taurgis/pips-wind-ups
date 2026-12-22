/** What stays from level to level, what is built anew, and what is thrown out. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../../src/levels/index.js';
import playroom from '../../../src/render/rooms/playroom.js';
import { createBoard } from '../../../src/render/scene/BoardScene.js';
import { createRoomKeeper } from '../../../src/render/scene/scenery.js';
import { fakeEngine, INSETS, object } from './fake-engine.js';

const START = { gone: 0, stirred: 0 };
const level = (cols, rows) => ({ id: 1, room: 1, cols, rows, toys: [{ kind: 'mouse', at: [0, 0], dir: 'R' }] });

/** The playroom, with a list of everything it built. */
function counted() {
  const built = [];
  return {
    ...playroom,
    built,
    build(...args) {
      const group = playroom.build(...args);
      const entry = { args, group, disposed: 0 };
      group.traverse((child) => child.geometry?.addEventListener('dispose', () => { entry.disposed += 1; }));
      built.push(entry);
      return group;
    },
  };
}

/** How many rooms stand in the scene. */
function rooms(engine) {
  let count = 0;
  engine.scene.traverse((child) => { count += child.name === 'ground'; });
  return count;
}

function boardOn(engine) {
  const board = createBoard(engine);
  board.setInsets(INSETS);
  return board;
}

test('the same room at the same size and quality is built once', () => {
  const room = counted();
  const engine = fakeEngine();
  const board = boardOn(engine);
  board.load(level(4, 4), START, room);
  board.load(level(4, 4), START, room); // again
  board.load({ ...level(4, 4), id: 2 }, START, room); // the next level
  assert.equal(room.built.length, 1);
  assert.equal(room.built[0].disposed, 0);
  assert.equal(rooms(engine), 1);
});

test('another size, quality or room builds anew and throws out the old one', () => {
  const room = counted();
  const other = counted(); // the same numbers in another room, like evening light
  const engine = fakeEngine();
  const board = boardOn(engine);
  const changes = [
    () => board.load(level(5, 4), START, room),
    () => board.load(level(5, 5), START, room),
    () => {
      board.setQuality('saver');
      board.load(level(5, 5), START, room);
    },
    () => board.load(level(5, 5), START, other),
  ];
  board.load(level(4, 4), START, room);
  let last = room.built[0];
  for (const [n, change] of changes.entries()) {
    change();
    assert.ok(last.disposed > 0, `change ${n}: the old room is disposed`);
    assert.equal(rooms(engine), 1, `change ${n}`);
    last = (n === changes.length - 1 ? other : room).built.at(-1);
    assert.equal(last.disposed, 0, `change ${n}`);
  }
  assert.equal(room.built.length + other.built.length, changes.length + 1);
  board.dispose();
  assert.ok(last.disposed > 0, 'the board takes its room with it');
});

test('whatever build is given is part of what makes a room the same', () => {
  const room = counted();
  const keeper = createRoomKeeper(fakeEngine().scene);
  keeper.show(room, 4, 4, 'balanced', [[0, 0]]);
  keeper.show(room, 4, 4, 'balanced', [[0, 0]]);
  assert.equal(room.built.length, 1);
  keeper.show(room, 4, 4, 'balanced', [[1, 1]]);
  assert.equal(room.built.length, 2, 'other missing tiles are another room');
});

test('the plates of a level are disposed, buffer of their places and all', () => {
  const plated = LEVELS.find((candidate) => candidate.plates?.length);
  const engine = fakeEngine();
  const board = boardOn(engine);
  for (const leave of [() => board.load(plated, START, playroom), () => board.dispose()]) {
    board.load(plated, START, playroom);
    const plates = object(engine, 'plates');
    const gone = [];
    plates.addEventListener('dispose', () => gone.push('places'));
    plates.geometry.addEventListener('dispose', () => gone.push('shape'));
    leave();
    assert.deepEqual(gone.toSorted(), ['places', 'shape']);
  }
});

/** A renderer that only remembers which shapes the picture was made of. */
function portraitBoard(t) {
  const engine = fakeEngine();
  const seen = [];
  engine.renderer = {
    getPixelRatio: () => 1,
    setViewport() {},
    setScissor() {},
    setScissorTest() {},
    render(scene) {
      if (scene === engine.scene) return;
      const shapes = new Set();
      scene.traverse((child) => {
        if (child.geometry) shapes.add(child.geometry);
      });
      seen.push(shapes);
    },
  };
  const before = globalThis.document;
  globalThis.document = { createElement: () => ({ style: {}, getContext: () => ({ drawImage() {} }) }) };
  t.after(() => { globalThis.document = before; });
  return { engine, seen, board: boardOn(engine) };
}

test('a second picture of the same kind builds no shapes', (t) => {
  const { board, seen } = portraitBoard(t);
  assert.ok(board.portrait('mouse', 0));
  assert.ok(board.portrait('mouse', 1));
  assert.ok(seen[0].size > 0);
  assert.deepEqual([...seen[1]], [...seen[0]]);
  // Another kind adds its body; the mouse stays for next time.
  board.portrait('duck', 0);
  board.portrait('mouse', 0);
  assert.equal(seen[2].size, seen[0].size + 1);
  assert.deepEqual([...seen[3]], [...seen[2]]);
});

test('the pictures follow the quality and end with the board', (t) => {
  const { board, seen } = portraitBoard(t);
  let disposed = 0;
  const watch = (shapes) => shapes.forEach((shape) => shape.addEventListener('dispose', () => { disposed += 1; }));
  board.portrait('mouse', 0);
  watch(seen[0]);
  board.setQuality('saver');
  board.portrait('mouse', 0);
  assert.ok([...seen[1]].every((shape) => !seen[0].has(shape)));
  assert.equal(disposed, seen[0].size);
  disposed = 0;
  watch(seen[1]);
  board.dispose();
  assert.equal(disposed, seen[1].size);
});

test('a load asks the engine first whether the quality goes up, and builds at the answer', () => {
  const room = counted();
  const engine = fakeEngine();
  let asked = 0;
  engine.nextLevel = () => {
    asked += 1;
    engine.preset = 'high';
  };
  const board = boardOn(engine);
  board.load(level(5, 6), START, room);
  assert.equal(asked, 1);
  assert.equal(room.built[0].args[2], 'high');
  board.show(START, []);
  board.update(1 / 60);
  assert.equal(asked, 1, 'only a load asks');
  board.dispose();
});
