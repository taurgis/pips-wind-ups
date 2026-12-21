/**
 * @file Renderer, scene, camera and lights, at one of three qualities.
 *
 * Without a `quality` the engine picks one for the device and steps down once
 * frames stay slow. The step changes resolution, shadows and ink at once; the
 * detail of the models follows at the next level, because they read `preset`.
 */

import {
  ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight, PCFShadowMap,
  PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { actorInk, installToonShading, sceneInk } from './materials.js';
import { createFrameWatch, firstQuality, lower, pixelRatioFor, QUALITY } from './quality.js';

installToonShading();

function describeDevice(renderer) {
  const nav = window.navigator;
  return {
    userAgent: nav.userAgent,
    platform: nav.platform,
    maxTouchPoints: nav.maxTouchPoints,
    cores: nav.hardwareConcurrency,
    memory: nav.deviceMemory,
    maxTextureSize: renderer.capabilities.maxTextureSize,
  };
}

/** Warm sky from above, a low sun from the front left and a cool fill from behind. */
function addLights(scene) {
  const sun = new DirectionalLight('#fff0d2', 2.35);
  sun.position.set(-5, 12, 7);
  sun.target.position.set(0, 0, 1);
  // Covers the largest mat with the chest and Pip below it.
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 2, far: 32 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  const fill = new DirectionalLight('#b9e8ff', 0.45);
  fill.position.set(8, 6, -10);
  scene.add(new HemisphereLight('#fff7df', '#7d70a8', 1.55), sun, sun.target, fill);
  return sun;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ quality?: import('../../contracts.js').QualityPreset }} [options]
 * @returns {import('../../contracts.js').Engine}
 */
export function createEngine(canvas, { quality } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  // A long lens: the mat looks almost flat on, and tiles far and near stay alike.
  const camera = new PerspectiveCamera(22, 1, 1, 200);
  const sun = addLights(scene);
  const watch = createFrameWatch();

  let automatic = !QUALITY[quality];
  let preset = automatic ? firstQuality(describeDevice(renderer)) : quality;
  let width = 1;
  let height = 1;
  let previous = 0;

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(pixelRatioFor(preset, window.devicePixelRatio, width, height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function apply() {
    const settings = QUALITY[preset];
    // Three.js rebuilds the programs by itself when a light stops casting.
    sun.castShadow = settings.shadows;
    if (sun.shadow.mapSize.x !== settings.shadowMapSize) {
      sun.shadow.mapSize.set(settings.shadowMapSize, settings.shadowMapSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    actorInk.visible = settings.actorInk;
    sceneInk.visible = settings.sceneInk;
    resize();
  }
  apply();

  return {
    canvas,
    renderer,
    scene,
    camera,
    get preset() { return preset; },
    get width() { return width; },
    get height() { return height; },
    resize,
    /** A preset fixes the quality; anything else goes back to automatic. */
    setQuality(next) {
      automatic = !QUALITY[next];
      preset = automatic ? firstQuality(describeDevice(renderer)) : next;
      watch.reset();
      apply();
    },
    setBackground(color) {
      scene.background = new Color(color);
    },
    render() {
      const now = window.performance.now();
      const slow = automatic && previous && watch.sample((now - previous) / 1000);
      previous = now;
      if (slow && preset !== 'saver') {
        preset = lower(preset);
        apply();
      }
      renderer.render(scene, camera);
    },
    dispose: () => renderer.dispose(),
  };
}
