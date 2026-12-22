/**
 * The small surprises of a tidied room (docs/fun-plan.md, F5b): every one of the
 * thirty things answers a tap with its sound and a move, on every visit of its
 * room, and only while the room's end is up.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_NAMES } from '../../../src/audio/effects.js';
import { roomFor } from '../../../src/render/rooms/index.js';
import { createBoard } from '../../../src/render/scene/BoardScene.js';
import { fakeEngine, step } from './fake-engine.js';

const LEVEL = { id: 16, room: 2, cols: 5, rows: 7, toys: [{ kind: 'robot', at: [3, 1], dir: 'D' }] };
const TOY = { kind: 'duck', color: 3 };
const ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const VISITS = [1, 2, 3];
/** Screens with the room the buttons and the card take on each. */
const SCREENS = [
  [320, 568, { top: 76, right: 0, bottom: 200, left: 0 }],
  [375, 667, { top: 76, right: 0, bottom: 200, left: 0 }],
  [568, 320, { top: 0, right: 230, bottom: 0, left: 120 }],
  [1024, 768, { top: 80, right: 0, bottom: 240, left: 0 }],
];

/** A canvas that keeps its listeners, so that a test can put a finger on it. */
function engineWithFingers(width = 375, height = 667) {
  const engine = fakeEngine(width, height, 'balanced');
  const listeners = new Set();
  engine.canvas.addEventListener = (type, listener) => listeners.add(listener);
  engine.canvas.removeEventListener = (type, listener) => listeners.delete(listener);
  engine.listening = () => listeners.size;
  engine.finger = ({ x, y }) => listeners.forEach((listener) => listener({ clientX: x, clientY: y, button: 0 }));
  return engine;
}

/** A tidied room, its toy asleep and the card up. */
function tidied(number, visit = 1, [width, height, insets] = SCREENS[1], level = LEVEL) {
  const engine = engineWithFingers(width, height);
  const board = createBoard(engine);
  board.setInsets(insets);
  board.load(level, { gone: 1, stirred: 0 }, roomFor(number, visit));
  const cues = [];
  board.goodNight(TOY, (cue) => cues.push(cue));
  const things = () => engine.scene.getObjectByName('surprises').children;
  const at = (i) => board.screenOf(`surprise${i}`);
  return { engine, board, cues, things, at };
}

const pose = (thing) => [...thing.position.toArray(), thing.rotation.x, thing.rotation.y, thing.rotation.z, ...thing.scale.toArray()];
const furniture = (engine) => engine.scene.getObjectByName('props').geometry.attributes.position;
const sounds = (cues) => cues.filter((cue) => !['wind', 'doze'].includes(cue));

for (const number of ROOMS) {
  test(`room ${number}: each of its three things answers a tap, on every visit`, async () => {
    for (const visit of VISITS) {
      const { engine, board, cues, things, at } = tidied(number, visit);
      assert.equal(things().length, 3, `visit ${visit}`);
      await step(board, 8);
      for (let i = 0; i < 3; i++) {
        const before = pose(things()[i]);
        engine.finger(at(i));
        assert.equal(sounds(cues).length, i + 1, `visit ${visit}: thing ${i} gives one sound`);
        assert.ok(SOUND_NAMES.includes(sounds(cues)[i]), sounds(cues)[i]);
        assert.equal(board.lively, true);
        await step(board, 0.2);
        assert.notDeepEqual(pose(things()[i]), before, `visit ${visit}: thing ${i} moves`);
        await step(board, 0.7);
        assert.deepEqual(pose(things()[i]), before, `visit ${visit}: thing ${i} is back`);
      }
      board.dispose();
    }
  });
}

test('every thing is on the screen, clear of the buttons and the card, at all sizes', () => {
  for (const number of ROOMS) {
    for (const screen of SCREENS) {
      const [width, height, { top, right, bottom, left }] = screen;
      for (const level of [LEVEL, { ...LEVEL, cols: 4, rows: 4 }]) {
        const { board, at, cues, engine } = tidied(number, 1, screen, level);
        for (let i = 0; i < 3; i++) {
          const { x, y } = at(i);
          assert.ok(
            x > left && x < width - right && y > top && y < height - bottom,
            `room ${number} ${width}x${height}: thing ${i} at ${Math.round(x)},${Math.round(y)}`,
          );
          // And the finger there means it and no other.
          const heard = sounds(cues).length;
          engine.finger({ x, y });
          assert.equal(sounds(cues).length, heard + 1, `room ${number} ${width}x${height}: thing ${i} is not hit`);
        }
        board.dispose();
      }
    }
  }
});

test('with calm motion the sound stays and nothing moves', async () => {
  const { engine, board, cues, things, at } = tidied(2);
  board.setCalm(true);
  const before = pose(things()[0]);
  engine.finger(at(0));
  assert.equal(sounds(cues).length, 1);
  await step(board, 0.2);
  assert.deepEqual(pose(things()[0]), before);
});

test('a second tap while a thing moves is not heard again', async () => {
  const { engine, board, cues, at } = tidied(2);
  engine.finger(at(0));
  await step(board, 0.2);
  engine.finger(at(0));
  assert.equal(sounds(cues).length, 1);
  await step(board, 0.8);
  engine.finger(at(0));
  assert.equal(sounds(cues).length, 2);
});

test('a tap on the mat or on the sleeping toy does nothing, and pick stays about toys', () => {
  const { engine, board, cues, at } = tidied(2);
  const bed = board.screenOf('bed');
  engine.finger(bed);
  assert.equal(sounds(cues).length, 0);
  assert.equal(board.pick(at(0).x, at(0).y), -1);
});

test('during a level the things are part of the furniture and a tap does nothing', () => {
  const engine = engineWithFingers();
  const board = createBoard(engine);
  board.load(LEVEL, { gone: 0, stirred: 0 }, roomFor(2));
  assert.equal(engine.listening(), 0);
  assert.equal(engine.scene.getObjectByName('surprises').children.length, 0);
});

test('the next level puts them back into the furniture, exactly as they were', () => {
  const engine = engineWithFingers();
  const board = createBoard(engine);
  const room = roomFor(2);
  board.load(LEVEL, { gone: 1, stirred: 0 }, room);
  const lowest = () => {
    const at = furniture(engine);
    let y = Infinity;
    for (let i = 0; i < at.count; i++) y = Math.min(y, at.getY(i));
    return y;
  };
  const before = Array.from(furniture(engine).array);
  board.goodNight(TOY);
  assert.ok(lowest() < -10, 'their corners wait under the floor');
  // The same room and size: the board keeps what it built.
  board.load(LEVEL, { gone: 0, stirred: 0 }, room);
  assert.equal(engine.listening(), 0);
  assert.equal(engine.scene.getObjectByName('surprises').children.length, 0);
  furniture(engine).array.forEach((value, i) => assert.ok(Math.abs(value - before[i]) < 1e-5, `corner ${i}`));
});
