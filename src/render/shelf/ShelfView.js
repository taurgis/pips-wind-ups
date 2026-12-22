/**
 * @file The second canvas: the toy shelf, and Pip on the start screen. What it
 * shows is in shelfScene.js. It draws only when the picture changed.
 */

import { ACESFilmicToneMapping, WebGLRenderer } from 'three';
import { pixelRatioFor } from '../engine/quality.js';
import { createShelfScene } from './shelfScene.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {import('../../contracts.js').ShelfView & { showPip(): void }}
 */
export function createShelfView(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  const content = createShelfScene();
  let lost = false;

  function draw() {
    if (!lost) renderer.render(content.scene, content.camera);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(pixelRatioFor('balanced', window.devicePixelRatio, width, height));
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
    pick: content.pick,
    dance: content.dance,
    setCalm: content.setCalm,
    get lively() { return content.lively; },
    update(dt) {
      if (content.update(dt)) draw();
    },
    resize,
    dispose() {
      content.dispose();
      renderer.dispose();
    },
  };
}
