/**
 * @file The soft-toy look. Toon light in three steps, the matt material and the
 * shader of the thin teal ink line are pips-engine's
 * (`pips-engine/look/materials.js`); here is what only this game has.
 * Toys are tin: they alone get a crisp streak of light, their brass keys also
 * the bands of a bright room (both are in the engine's light, behind a define).
 * It is arithmetic from the normal and the lamps, with no texture. Everything
 * else stays matt, so the toys stand out.
 *
 * Every material is shared by the whole game. Disposing one only frees its
 * program; Three.js builds it again when it is next drawn.
 */

import { ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import { inkMaterial, RAMP, soft, withMist } from 'pips-engine/look/materials.js';
import { FLOOR } from '../rooms/anchors.js';
import { AREA } from '../rooms/light.js';

export { installFreshShade, installToonShading, plainMaterial, sceneryMaterial } from 'pips-engine/look/materials.js';

/** Takes a colour per instance, as far as the `tint` of a vertex says (see `tintedMaterial`). */
function tinted(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tint;\nattribute vec3 instanceTint;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n\tvColor.rgb *= mix( vec3( 1.0 ), instanceTint, tint );');
  };
  // The defines below are part of the key too, so tin and cloth get their own program.
  material.customProgramCacheKey = () => 'wind-up-tint';
  return material;
}

/**
 * Vertex colours times a colour per instance, as far as the `tint` of a vertex
 * says: 1 takes the toy's colour, 0 keeps its own, in between is a lighter shade.
 * Needs the attributes `tint` and (per instance) `instanceTint`. Matt: the cloth
 * of the nightcaps.
 */
export const tintedMaterial = tinted(soft());

/** The same, shiny: the bodies of the toys. */
export const tinMaterial = tinted(soft());
tinMaterial.defines.PIP_TIN = '';

/**
 * Tin with a finish, for the toys of rooms that came back, on the shelf: cream
 * spots or stripes on the toy's own colour, darker ones on a pale colour, so that
 * they also show without colour. `instanceFinish` 1 is spots, 2 stripes, 0 none.
 * It is a program of its own, so that the toys on the mat pay nothing for it.
 */
export const finishedMaterial = soft();
finishedMaterial.defines.PIP_TIN = '';
finishedMaterial.defines.PIP_FINISH = '';
finishedMaterial.onBeforeCompile = (shader) => {
  tinMaterial.onBeforeCompile(shader);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float instanceFinish;\nvarying vec3 vMark;\nvarying vec3 vFace;\nvarying vec2 vFinish;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMark = position;\n\tvFace = abs( normal );\n\tvFinish = vec2( instanceFinish, tint );');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vMark;\nvarying vec3 vFace;\nvarying vec2 vFinish;')
    .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
    // Only where the toy wears its own colour: not on faces, wheels and trims.
    if ( vFinish.x > 0.5 && vFinish.y > 0.5 ) {
      // Round dots, laid on from the side that the surface faces most, every other row shifted.
      vec2 on = vFace.y > max( vFace.x, vFace.z ) ? vMark.xz : ( vFace.x > vFace.z ? vMark.zy : vMark.xy );
      vec2 cell = on * 5.2;
      cell.x += 0.5 * mod( floor( cell.y ), 2.0 );
      float spots = 1.0 - smoothstep( 0.29, 0.35, length( fract( cell ) - 0.5 ) );
      float wave = sin( ( vMark.y * 0.8 + vMark.z * 0.6 + vMark.x * 0.25 ) * 34.0 );
      float stripes = smoothstep( -0.15, 0.15, wave );
      float pale = step( 0.42, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) );
      vec3 mark = mix( vec3( 1.0, 0.9, 0.68 ), diffuseColor.rgb * 0.36, pale );
      diffuseColor.rgb = mix( diffuseColor.rgb, mark, vFinish.x > 1.5 ? stripes : spots );
    }`);
};
finishedMaterial.customProgramCacheKey = () => 'wind-up-finish';

/** The brass keys. */
export const brassMaterial = soft();
Object.assign(brassMaterial.defines, { PIP_TIN: '', PIP_BRASS: '' });

/**
 * The floor fills most of the screen, so it has a program of its own that does
 * the light sums at the corners instead of at every pixel. A flat face has one
 * direction and the lamps are far away, so the light is that of the toon shader.
 * A pixel only looks up the shadow and the painted light of the room
 * (rooms/light.js). The lamps are the scene's own, and a shadow takes away the
 * light of the lamp that casts it.
 *
 * @param {boolean} painted it looks up the painted light
 */
const floorShader = (painted) => new ShaderMaterial({
  defines: painted ? { PIP_PAINTED: '' } : {},
  lights: true,
  vertexColors: true,
  uniforms: { ...UniformsUtils.clone(UniformsLib.lights), uLight: { value: null } },
  vertexShader: /* glsl */`
    #include <common>
    #include <lights_pars_begin>
    #include <shadowmap_pars_vertex>
    ${RAMP}
    varying vec3 vPaint;
    varying vec3 vSun;
    varying vec3 vSoft;
    varying vec3 vRim;
    varying vec2 vSpot;
    void main() {
      vPaint = color;
      vSpot = ( position.xz - vec2( ${AREA.x.toFixed(2)}, ${AREA.z.toFixed(2)} ) ) / vec2( ${AREA.w.toFixed(2)}, ${AREA.d.toFixed(2)} );
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <project_vertex>
      #include <worldpos_vertex>
      #include <shadowmap_vertex>
      vec3 facing = normalize( transformedNormal );
      vec3 sun = vec3( 0.0 );
      vec3 rest = vec3( 0.0 );
      #if NUM_DIR_LIGHTS > 0
      IncidentLight lamp;
      // Lamps that cast a shadow come first.
      #pragma unroll_loop_start
      for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
        getDirectionalLightInfo( directionalLights[ i ], lamp );
        #if UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS
        sun += toonRamp( saturate( dot( facing, lamp.direction ) ) ) * lamp.color;
        #else
        rest += toonRamp( saturate( dot( facing, lamp.direction ) ) ) * lamp.color;
        #endif
      }
      #pragma unroll_loop_end
      #endif
      #if NUM_HEMI_LIGHTS > 0
      #pragma unroll_loop_start
      for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
        rest += getHemisphereLightIrradiance( hemisphereLights[ i ], facing );
      }
      #pragma unroll_loop_end
      #endif
      // The pale rim of the toon shader: only faces seen almost edge-on get it.
      float rim = smoothstep( 0.58, 0.92, 1.0 - saturate( dot( facing, normalize( - mvPosition.xyz ) ) ) );
      // Times 255 / 128: the texture stores the light at half, so that it can also
      // brighten. Here it costs nothing per pixel.
      vSun = sun * RECIPROCAL_PI * ( 255.0 / 128.0 );
      vSoft = ( rest * RECIPROCAL_PI + 0.35 * 0.45 * rim ) * ( 255.0 / 128.0 );
      vRim = vec3( 0.10, 0.14, 0.2 ) * 0.45 * rim;
    }
  `,
  fragmentShader: /* glsl */`
    #include <common>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    varying vec3 vPaint;
    varying vec3 vSun;
    varying vec3 vSoft;
    varying vec3 vRim;
    varying vec2 vSpot;
    uniform sampler2D uLight;
    void main() {
      vec3 paint = vPaint;
      #ifdef PIP_PAINTED
      // Light and shade of the room in one lookup: this runs for most of the screen.
      paint *= texture2D( uLight, vSpot ).rgb;
      #else
      paint *= 128.0 / 255.0; // no light painted: the middle of the texture's scale
      #endif
      gl_FragColor = vec4( paint * ( vSoft + vSun * getShadowMask() ) + vRim, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});

/** The floor of a room with painted light. */
export const floorMaterial = withMist(floorShader(true));
/** The floor of a room without: by day on Battery saver, which has no time for the lookup. */
export const bareFloorMaterial = withMist(floorShader(false));

const twins = new WeakMap();

/**
 * The same floor shader for the second canvas. A lit shader keeps the lamps of the
 * scene it was last made ready for in its own uniforms, so two renderers must not
 * share one: the board then drew with the start screen's lamps, and lost a frame.
 *
 * @param {ShaderMaterial} material `floorMaterial` or `bareFloorMaterial`
 * @returns {ShaderMaterial}
 */
export function floorTwin(material) {
  if (!twins.has(material)) twins.set(material, material.clone());
  return twins.get(material);
}

/**
 * The painted light of the floor that is drawn next. Every room has a texture of
 * its own and they share the one program, so a floor asks just before it draws.
 * @param {import('three').Texture | null} texture
 * @param {ShaderMaterial} [material] the floor that is about to draw: the board's or its twin
 */
export function lightFloor(texture, material = floorMaterial) {
  if (material.uniforms.uLight.value === texture) return;
  material.uniforms.uLight.value = texture;
  material.uniformsNeedUpdate = true;
}

/**
 * Around toys and Pip. The engine hides it on Battery saver. This game's own,
 * although the engine has the same one: Three.js draws materials in the order
 * they were made, and the lines go after the toys.
 */
export const actorInk = inkMaterial(0.022, { foot: 0, floor: 0 });
/** Around the room. The engine hides it below High. */
export const sceneInk = inkMaterial(0.022, { foot: FLOOR, floor: FLOOR + 0.045 });
