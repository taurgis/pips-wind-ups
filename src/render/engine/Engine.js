/**
 * @file Renderer, scene, camera and lights, at one of three qualities.
 *
 * Without a `quality` the engine picks one for the device, steps down once frames
 * stay slow, and climbs at a level load once they stay fast (`quality.js`). A step
 * changes resolution, shadows and ink at once; after a step down the detail of the
 * models follows at the next level, because they read `preset`.
 *
 * The shadow map is redrawn with every lively picture, and otherwise only ten
 * times a second: the furniture never moves and the toys hardly do.
 */

import {
  Color, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { createTicker } from '../../shared/pace.js';
import { addLights, useFill } from './lights.js';
import { actorInk, installToonShading, sceneInk } from './materials.js';
import { createAutoQuality, QUALITY } from './quality.js';
import { GRADE } from './tone.js';
import { watchShaders } from './watch-shaders.js';

installToonShading();

/** How often the shadows follow a toy that breathes. */
const SHADOW_FPS = 10;

/** What `quality.js` wants to know about this device. */
export function describeDevice(renderer) {
  const nav = window.navigator;
  return {
    userAgent: nav.userAgent,
    platform: nav.platform,
    maxTouchPoints: nav.maxTouchPoints,
    cores: nav.hardwareConcurrency,
    memory: nav.deviceMemory,
    maxTextureSize: renderer.capabilities.maxTextureSize,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    modern: typeof /** @type {any} */ (Array.prototype).toSorted === 'function',
  };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ quality?: import('../../contracts.js').QualityPreset }} [options]
 * @returns {import('../../contracts.js').Engine & { nextLevel(): void }}
 */
export function createEngine(canvas, { quality } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  watchShaders(renderer, canvas);
  renderer.toneMapping = GRADE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  // A long lens: the mat looks almost flat on, and tiles far and near stay alike.
  const camera = new PerspectiveCamera(22, 1, 1, 200);
  const sun = addLights(scene, { shadows: true });
  const shadows = createTicker(SHADOW_FPS);

  const auto = createAutoQuality(describeDevice(renderer), quality);
  let width = 1;
  let height = 1;

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(auto.pixelRatio(window.devicePixelRatio, width, height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function apply() {
    const settings = QUALITY[auto.preset];
    // Three.js rebuilds the programs by itself when a light stops casting.
    sun.castShadow = settings.shadows;
    useFill(sun, settings.fill);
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
    get preset() { return auto.preset; },
    get width() { return width; },
    get height() { return height; },
    resize,
    /** A preset fixes the quality; anything else goes back to automatic. */
    setQuality(next) {
      auto.choose(next);
      apply();
    },
    /** A level is about to be built: the one moment the quality may go up. */
    nextLevel() {
      if (auto.nextLevel()) apply();
    },
    setBackground(color) {
      scene.background = new Color(color);
    },
    render(lively = true) {
      const now = window.performance.now();
      if (auto.frame(now, lively)) apply();
      if (lively || shadows.due(now)) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose: () => renderer.dispose(),
  };
}
