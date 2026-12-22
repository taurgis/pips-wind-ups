/**
 * @file The colours of every picture: the film curve, then a little more colour
 * and cooler shadows. It is arithmetic in the shaders that draw anyway, with no
 * pass over the whole screen, so every quality has it.
 */

import { ACESFilmicToneMapping, CustomToneMapping, ShaderChunk } from 'three';

const EMPTY = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

const gradeGlsl = /* glsl */`
vec3 CustomToneMapping( vec3 color ) {
	vec3 film = ACESFilmicToneMapping( color );
	float light = dot( film, vec3( 0.2126, 0.7152, 0.0722 ) );
	film = max( vec3( 0.0 ), mix( vec3( light ), film, 1.16 ) );
	film *= mix( vec3( 0.94, 0.96, 1.07 ), vec3( 1.0 ), smoothstep( 0.0, 0.26, light ) );
	return clamp( film, 0.0, 1.0 );
}
`;

/** Which curve the renderers get: ours, or the plain film curve if Three.js changed. */
export const GRADE = (() => {
  const chunk = ShaderChunk.tonemapping_pars_fragment;
  if (typeof chunk !== 'string' || !chunk.includes(EMPTY)) {
    console.warn('Colour grade skipped: the Three.js tone mapping chunk has changed');
    return ACESFilmicToneMapping;
  }
  ShaderChunk.tonemapping_pars_fragment = chunk.replace(EMPTY, gradeGlsl);
  return CustomToneMapping;
})();
