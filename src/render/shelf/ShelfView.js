/**
 * @file The second canvas: the toys of the shelf, and Pip with his toys on the start screen. What it
 * shows is in shelfScene.js. It draws only when the picture changed.
 */

import { WebGLRenderer } from 'three';
import { describeDevice } from '../engine/Engine.js';
import { isOld, pixelRatioFor } from '../engine/quality.js';
import { GRADE } from '../engine/tone.js';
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
  let lost = false;

  function draw() {
    if (!lost) renderer.render(content.scene, content.camera);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(pixelRatioFor('balanced', window.devicePixelRatio, width, height, old));
    renderer.setSize(width, height, false);
    content.resize(width, height);
    content.update(0);
    draw();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    draw();
  });

  return {
    show: content.show,
    showPip: content.showPip,
    dance: content.dance,
    pick: content.pick,
    get floor() { return content.floor; },
    setCalm: content.setCalm,
    get lively() { return content.lively; },
    get lost() { return lost; },
    redraw: draw,
    update(dt) {
      if (content.update(dt, lost ? undefined : renderer)) draw();
    },
    resize,
    dispose() {
      content.dispose();
      renderer.dispose();
    },
  };
}
