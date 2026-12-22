/**
 * @file The colours of every picture, one curve for all canvases. Pale colours
 * (floors, mats, whites) take the Khronos PBR Neutral curve, which leaves a
 * colour as it is and lets white be white. Rich colours (toys, Pip, the chest)
 * keep the film curve, which holds yellow and red bright, with a little more
 * colour. How saturated a pixel is decides the mix. Shadows are a touch cooler.
 *
 * It is arithmetic in the shaders that draw anyway, with no pass over the whole
 * screen, so every quality has it. See docs/research/visual-upgrade.md, V1.
 */

import { ACESFilmicToneMapping, CustomToneMapping, ShaderChunk } from 'three';

const EMPTY = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

const gradeGlsl = /* glsl */`
vec3 CustomToneMapping( vec3 color ) {
	const vec3 LUMA = vec3( 0.2126, 0.7152, 0.0722 );

	// The pale look. The correction takes the yellow of the warm lamp out of white.
	vec3 pale = color * vec3( 0.925, 1.035, 1.16 ) * toneMappingExposure * 1.03;
	float peak = max( pale.r, max( pale.g, pale.b ) );
	// Neutral: only what is brighter than 0.72 is pressed together, and fades to white.
	float pressed = peak > 0.72 ? 1.0 - 0.0784 / ( peak - 0.44 ) : peak;
	pale = mix( vec3( pressed ), pale * pressed / max( peak, 0.001 ), 1.0 / ( 0.12 * ( peak - pressed ) + 1.0 ) );

	// The rich look.
	vec3 film = ACESFilmicToneMapping( color );
	film = mix( vec3( dot( film, LUMA ) ), film, 1.29 ) * 1.07;

	// 0 is grey, 1 a colour with a channel that is empty.
	float top = max( color.r, max( color.g, color.b ) );
	float rich = 1.0 - min( color.r, min( color.g, color.b ) ) / max( top, 0.001 );
	vec3 mixed = max( vec3( 0.0 ), mix( pale, film, smoothstep( 0.4, 0.8, rich ) ) );

	mixed *= mix( vec3( 0.92, 0.95, 1.09 ), vec3( 1.0 ), smoothstep( 0.0, 0.28, dot( mixed, LUMA ) ) );
	return clamp( mixed, 0.0, 1.0 );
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
