/** The board, the card and the shelf are lit from one place. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { addLights, useFill } from '../../../src/render/engine/lights.js';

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

test('without the fill the sky is brighter, and it all comes back', () => {
  const { sun, lights } = lit({ shadows: true });
  const sky = lights.find((light) => light.isHemisphereLight);
  const fill = lights.find((light) => light.isDirectionalLight && light !== sun);
  useFill(sun, false);
  assert.equal(fill.visible, false);
  assert.ok(sky.intensity > 1.55);
  useFill(sun, true);
  assert.deepEqual([fill.visible, sky.intensity], [true, 1.55]);
});
