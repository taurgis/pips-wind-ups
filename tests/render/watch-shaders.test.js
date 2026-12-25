/** A refused shader is said once on the canvas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchShaders } from '../../src/render/engine/watch-shaders.js';

test('the first refused shader is told with the chip, the next ones are not', (t) => {
  t.mock.method(console, 'error', () => {});
  const renderer = { debug: {} };
  const canvas = new EventTarget();
  const told = [];
  canvas.addEventListener('paintfailed', (event) => told.push(event.detail));
  watchShaders(/** @type {any} */ (renderer), canvas);
  const gl = {
    getShaderInfoLog: (shader) => shader,
    getProgramInfoLog: () => '',
    getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }),
    getParameter: () => 'Mali-G52',
  };
  renderer.debug.onShaderError(gl, {}, '', "ERROR: S0032:\nno default precision");
  renderer.debug.onShaderError(gl, {}, '', 'another');
  assert.deepEqual(told, ['ERROR: S0032: no default precision · Mali-G52']);
});
