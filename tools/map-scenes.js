/**
 * @file What the walk through the house shows of each room, and Pip on it, for
 * `npm run map` of pips-engine (its docs/how-to.md, "A game's map walks through
 * its places"). The pictures are the game's own drawing: the room as it stands
 * behind Pip on the start screen, by day, without him.
 */

import { Box3, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { createEngine } from '../src/render/engine/Engine.js';
import { addLights } from '../src/render/engine/lights.js';
import { GRADE } from '../src/render/engine/tone.js';
import { createWall } from '../src/render/land/walls.js';
import { createPip } from '../src/render/pip/Pip.js';
import { FLOOR } from '../src/render/rooms/anchors.js';
import { roomFor } from '../src/render/rooms/index.js';

/** Each room by its number (shared/campaign.js), and the colour of its floor beside the rug, on which the levels lie. */
const ROOMS = {
  playroom: [1, '#e9dbb2'], bathroom: [2, '#98c7de'], kitchen: [3, '#eabf77'], garden: [4, '#a2d255'], attic: [5, '#935d42'],
  pond: [6, '#3cbbd0'], clockmaker: [7, '#844e3a'], toyshop: [8, '#ecbac9'], bedroom: [9, '#3452a3'], fairground: [10, '#efcda6'],
};
/** CSS px of the picture, which is low and wide as a storey is, on the canvas of 1024x768. */
const [WIDE, HIGH, CANVAS] = [1024, 440, 768];

export const map = { folder: 'src/ui/home/places', places: Object.keys(ROOMS), wide: 960 };

/** @param {keyof typeof ROOMS} name @param {HTMLCanvasElement} canvas */
export function place(name, canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.toneMapping = GRADE;
  renderer.setPixelRatio(2);
  renderer.setSize(WIDE, CANVAS, false);
  // Only the foot of the canvas is drawn on: what stays empty above it is cut off.
  renderer.setViewport(0, 0, WIDE, HIGH);
  const scene = new Scene();
  addLights(scene);
  // Nothing stands before the room here, so all of its things stay.
  const stage = { tall: true, chest: [2.6, -2.2], corner: null, clear: () => true };
  const [number, ground] = ROOMS[name];
  const steps = roomFor(number).around('balanced', stage);
  let step = steps.next();
  while (!step.done) step = steps.next();
  const wall = createWall(number, { light: 'day', tall: true });
  scene.add(step.value, wall.still, wall.moving);
  const camera = new PerspectiveCamera(22, WIDE / HIGH, 1, 60);
  camera.position.set(0, FLOOR + 5.2, 13);
  camera.lookAt(0, FLOOR + 0.75, -1);
  camera.updateProjectionMatrix();
  return { renderer, scene, camera, ground };
}

/** Pip sitting, as he waits beside the room where the child is. @param {HTMLCanvasElement} canvas */
export function pip(canvas) {
  const engine = createEngine(canvas, { quality: 'high' });
  const { renderer, scene, camera } = engine;
  const fox = createPip({ preset: 'high' });
  scene.add(fox.group);
  fox.update(0);
  fox.group.updateMatrixWorld(true);
  const box = new Box3().setFromObject(fox.group);
  const size = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  // Far enough that all of him is in the picture, seen a little from above.
  const away = (Math.max(size.y, size.x) * 0.75) / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(middle.x, middle.y + away * 0.12, middle.z + away);
  camera.lookAt(middle);
  camera.updateProjectionMatrix();
  return { renderer, scene, camera };
}
