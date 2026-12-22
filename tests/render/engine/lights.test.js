/** The board, the card and the shelf are lit from one place. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { addLights } from '../../../src/render/engine/lights.js';

const lit = (options) => {
  const scene = new Scene();
  const sun = addLights(scene, options);
  const lights = scene.children.filter((child) => child.isLight);
  return { sun, lights };
};

test('every picture has the same sky and the same sun', () => {
  const still = lit();
  const board = lit({ shadows: true });
  for (const { sun, lights } of [still, board]) {
    const sky = lights.find((light) => light.isHemisphereLight);
    assert.deepEqual([sun.color.getHexString(), sun.intensity], ['fff0d2', 2.35]);
    assert.deepEqual([sky.color.getHexString(), sky.intensity], ['fff7df', 1.55]);
  }
  assert.equal(still.lights.length, 2);
});

test('only the board gets a fill from behind and a sun that covers the mat with its shadow', () => {
  const { sun, lights } = lit({ shadows: true });
  assert.equal(lights.length, 3);
  assert.equal(sun.target.parent, sun.parent);
  const { left, right, top, bottom } = sun.shadow.camera;
  assert.deepEqual([left, right, top, bottom], [-6, 6, 7, -7]);
  assert.equal(sun.castShadow, false, 'the engine decides per quality');
});
