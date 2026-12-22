/** The colours are set by filling in the function Three.js leaves for that. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CustomToneMapping, ShaderChunk } from 'three';
import { GRADE } from '../../../src/render/engine/tone.js';

test('the grade is in place of the empty function', () => {
  assert.equal(GRADE, CustomToneMapping);
  const chunk = ShaderChunk.tonemapping_pars_fragment;
  assert.equal(chunk.split('vec3 CustomToneMapping(').length, 2);
  assert.ok(chunk.includes('ACESFilmicToneMapping( color )'));
});
