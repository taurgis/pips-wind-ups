/** An engine without a renderer, and a board on it that a test can run frame by frame. */

import { PerspectiveCamera, Scene } from 'three';
import playroom from '../../../src/render/rooms/playroom.js';
import { createBoard } from '../../../src/render/scene/BoardScene.js';

/** What the play screen's buttons take on a device without safe areas. */
export const INSETS = { top: 76, right: 0, bottom: 96, left: 0 };

export function fakeEngine(width = 375, height = 667, preset = 'balanced') {
  return {
    scene: new Scene(),
    camera: new PerspectiveCamera(22, width / height, 1, 200),
    renderer: null,
    canvas: { width, height, getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) },
    preset,
    width,
    height,
    setBackground() {},
    setQuality(next) { this.preset = next; },
  };
}

export function makeBoard(level, position = { gone: 0, stirred: 0 }, engine = fakeEngine()) {
  const board = createBoard(engine);
  board.setInsets(INSETS);
  board.load(level, position, playroom);
  return { engine, board };
}

/** The toys of the board, read from its batch. */
export function toysOf(engine) {
  const root = engine.scene.children.find((child) => child.name === 'board');
  return root.userData.toys();
}

export const object = (engine, name) => engine.scene.getObjectByName(name);

/** Advance frames until the promise resolves. `each` sees every frame. */
export async function finish(board, promise, each) {
  let done = false;
  promise.then(() => { done = true; });
  for (let frame = 0; frame < 3000; frame++) {
    await new Promise((resolve) => setImmediate(resolve));
    if (done) return;
    board.update(1 / 60);
    each?.();
  }
  throw new Error('the board never came to rest');
}

/** Let this many seconds pass while something runs. */
export async function step(board, seconds) {
  for (let time = 0; time < seconds; time += 1 / 60) {
    await new Promise((resolve) => setImmediate(resolve));
    board.update(1 / 60);
  }
}
