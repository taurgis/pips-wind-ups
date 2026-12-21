/**
 * @file STUB for package A2: renderer, scene, camera and lights.
 * A2 adds toon materials, ink lines, quality choice and pixel limits.
 */

import { AmbientLight, Color, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

const PIXEL_RATIO = { high: 2, balanced: 1.5, saver: 1 };

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ quality?: import('../../contracts.js').QualityPreset }} [options]
 * @returns {import('../../contracts.js').Engine}
 */
export function createEngine(canvas, { quality = 'balanced' } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  const sun = new DirectionalLight(0xffffff, 2);
  sun.position.set(-3, 8, 4);
  scene.add(new AmbientLight(0xffffff, 1.4), sun);

  let preset = quality;
  let width = 1;
  let height = 1;

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PIXEL_RATIO[preset] ?? 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();

  return {
    canvas,
    renderer,
    scene,
    camera,
    get preset() { return preset; },
    get width() { return width; },
    get height() { return height; },
    resize,
    setQuality(next) {
      preset = next;
      resize();
    },
    setBackground(color) {
      scene.background = new Color(color);
    },
    render: () => renderer.render(scene, camera),
    dispose: () => renderer.dispose(),
  };
}
