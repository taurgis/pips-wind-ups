/**
 * @file The second canvas: the toys of the shelf, and Pip with his toys on the start screen. What it
 * shows is in shelfScene.js. It draws only when the picture changed.
 */

import { WebGLRenderer } from 'three';
import { describeDevice, rest } from '../engine/Engine.js';
import { isOld, pixelRatioFor } from '../engine/quality.js';
import { GRADE } from '../engine/tone.js';
import { createBackdrop } from './backdrop.js';
import { createShelfScene } from './shelfScene.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {import('../../contracts.js').ShelfView}
 */
export function createShelfView(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  // The same colours as the board.
  renderer.toneMapping = GRADE;
  const content = createShelfScene();
  const old = isOld(describeDevice(renderer));
  content.setPlain(old);
  let lost = false;

  const backdrop = createBackdrop(renderer);

  function draw() {
    if (lost) return;
    const { behind } = content;
    renderer.autoClear = !behind;
    if (behind) backdrop.draw(behind);
    else backdrop.free();
    renderer.render(content.scene, content.camera);
  }

  function resize(own) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(pixelRatioFor('balanced', window.devicePixelRatio, width, height, old));
    renderer.setSize(width, height, false);
    backdrop.forget();
    content.resize(width, height, own);
    content.update(0);
    draw();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    backdrop.forget();
    draw();
  });

  return {
    show: content.show,
    showPip: content.showPip,
    act: content.dance,
    at: content.pick,
    get floor() { return content.floor; },
    setCalm: content.setCalm,
    /** The chosen picture quality: an old tablet and Battery saver have no light through the window. */
    setQuality: (choice) => content.setPlain(old || choice === 'saver'),
    get lively() { return content.lively; },
    get lost() { return lost; },
    redraw() {
      backdrop.forget();
      draw();
    },
    release() {
      backdrop.free();
      // Off the screen until the child comes back, and resize() asks for the buffers again.
      if (!lost) rest(renderer);
    },
    update(dt) {
      if (content.update(dt, lost ? undefined : renderer)) draw();
    },
    resize,
    dispose() {
      content.dispose();
      backdrop.dispose();
      renderer.dispose();
    },
  };
}
