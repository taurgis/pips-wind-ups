/**
 * @file Renderer, scene, camera and lights, at one of three qualities.
 *
 * Without a `quality` the engine picks one for the device and steps down once
 * frames stay slow. The step changes resolution, shadows and ink at once; the
 * detail of the models follows at the next level, because they read `preset`.
 *
 * The shadow map is redrawn with every lively picture, and otherwise only ten
 * times a second: the furniture never moves and the toys hardly do.
 */

import {
  ACESFilmicToneMapping, Color, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { createTicker } from '../../shared/pace.js';
import { addLights } from './lights.js';
import { actorInk, installToonShading, sceneInk } from './materials.js';
import { createFrameWatch, firstQuality, lower, pixelRatioFor, QUALITY } from './quality.js';

installToonShading();

/** How often the shadows follow a toy that breathes. */
const SHADOW_FPS = 10;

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
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  // A long lens: the mat looks almost flat on, and tiles far and near stay alike.
  const camera = new PerspectiveCamera(22, 1, 1, 200);
  const sun = addLights(scene, { shadows: true });
  const watch = createFrameWatch();
  const shadows = createTicker(SHADOW_FPS);

  let automatic = !QUALITY[quality];
  let preset = automatic ? firstQuality(describeDevice(renderer)) : quality;
  let width = 1;
  let height = 1;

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
    renderer.shadowMap.needsUpdate = true;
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
    render(lively = true) {
      const now = window.performance.now();
      if (watch.frame(now, lively) && automatic && preset !== 'saver') {
        preset = lower(preset);
        apply();
      }
      if (lively || shadows.due(now)) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose: () => renderer.dispose(),
  };
}
