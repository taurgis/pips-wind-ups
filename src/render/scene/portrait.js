/** @file A picture of one toy, for the card after a level. */

import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene } from 'three';
import { createToyBatch } from '../toys/ToyBatch.js';

const SIZE = 192;
const PAPER = '#fffbf1';

/**
 * Draws the toy in a corner of the game canvas, copies it, and draws the board
 * over it again, all before the browser shows a frame.
 *
 * @param {import('../../contracts.js').Engine} engine
 * @param {string} kind
 * @param {number} [color]
 * @returns {HTMLCanvasElement | null}
 */
export function takePortrait(engine, kind, color) {
  const { renderer, canvas } = engine;
  if (!renderer || typeof document === 'undefined') return null;
  const picture = document.createElement('canvas');
  picture.width = picture.height = SIZE;
  picture.style.width = picture.style.height = '96px';
  const context = picture.getContext('2d');
  if (!context) return null;

  const batch = createToyBatch({ preset: engine.preset, capacity: 1 });
  const [toy] = batch.setToys([{ kind, color }]);
  toy.turn = 0.6;
  batch.update(0);
  const scene = new Scene();
  scene.background = new Color(PAPER);
  const sun = new DirectionalLight('#fff0d2', 2.35);
  sun.position.set(-4, 8, 7);
  scene.add(batch.root, new HemisphereLight('#fff7df', '#7d70a8', 1.55), sun);
  // Far away with a narrow lens, like the board.
  const tall = kind === 'train' ? 2.1 : 1.35;
  const camera = new PerspectiveCamera(8, 1, 1, 100);
  const distance = tall / 2 / Math.tan((4 * Math.PI) / 180);
  camera.position.set(0, 0.45 + distance * 0.5, distance * 0.87);
  camera.lookAt(0, 0.45, 0);

  const side = Math.min(SIZE, engine.width, engine.height);
  const ratio = renderer.getPixelRatio();
  renderer.setViewport(0, 0, side, side);
  renderer.setScissor(0, 0, side, side);
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
  context.drawImage(canvas, 0, canvas.height - side * ratio, side * ratio, side * ratio, 0, 0, SIZE, SIZE);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, engine.width, engine.height);
  renderer.render(engine.scene, engine.camera);
  batch.dispose();
  return picture;
}
