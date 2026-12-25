/**
 * @file The soft-toy look, taken from Pip's Pocket Forts (MIT, same author):
 * toon light in three steps and a thin teal ink line drawn as an inverted hull.
 * Toys are tin: they alone get a crisp streak of light, their brass keys also
 * the bands of a bright room. It is arithmetic from the normal and the lamps,
 * with no texture. Everything else stays matt, so the toys stand out.
 *
 * Every material is shared by the whole game. Disposing one only frees its
 * program; Three.js builds it again when it is next drawn.
 */

import {
  BackSide, Color, MeshStandardMaterial, ShaderChunk, ShaderMaterial, UniformsLib, UniformsUtils,
} from 'three';
import { FLOOR } from '../rooms/anchors.js';
import { AREA } from '../rooms/light.js';

const INK_LINE = '#2e5a5f';

/** The light in three steps. */
const RAMP = /* glsl */`
float toonRamp( const in float x ) {
	float a = smoothstep( 0.11, 0.21, x );
	float b = smoothstep( 0.53, 0.63, x );
	return 0.52 * a + 0.48 * b;
}
`;

const toonGlsl = /* glsl */`
#undef RE_Direct
#undef RE_IndirectDiffuse
#undef RE_IndirectSpecular
${RAMP}
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	reflectedLight.directDiffuse += toonRamp( dotNL ) * directLight.color * BRDF_Lambert( material.diffuseContribution );
	#ifdef PIP_TIN
	// One hard-edged streak with a faint halo, as on lacquered tin.
	float shine = dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) );
	reflectedLight.directSpecular += directLight.color * ( smoothstep( 0.955, 0.970, shine ) * 0.26 + smoothstep( 0.86, 1.0, shine ) * 0.02 );
	#endif
}

void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
	float rim = smoothstep( 0.58, 0.92, 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ) );
	#ifdef PIP_BRASS
	// Polished brass mirrors a room: darker below, a pale warm strip above.
	float up = dot( reflect( - geometryViewDir, geometryNormal ), normalize( ( viewMatrix * vec4( -0.3, 1.0, 0.25, 0.0 ) ).xyz ) );
	reflectedLight.indirectDiffuse *= mix( 0.55, 1.05, smoothstep( -0.35, 0.25, up ) );
	reflectedLight.indirectSpecular += vec3( 1.0, 0.83, 0.42 ) * smoothstep( 0.52, 0.62, up ) * ( 1.0 - 0.75 * smoothstep( 0.80, 0.9, up ) ) * 0.42;
	#endif
	#ifdef PIP_TIN
	// The rim of tin keeps more of the toy's own colour.
	reflectedLight.indirectDiffuse += ( material.diffuseContribution * 0.7 + vec3( 0.05, 0.07, 0.1 ) ) * rim * 0.45;
	#else
	reflectedLight.indirectDiffuse += ( material.diffuseContribution * 0.35 + vec3( 0.10, 0.14, 0.2 ) ) * rim * 0.45;
	#endif
}

void RE_IndirectSpecular_Toon( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {}

#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
#define RE_IndirectSpecular RE_IndirectSpecular_Toon
`;

let installed = false;

/** Swaps the light model of every MeshStandardMaterial. Call before the first draw. */
export function installToonShading() {
  if (installed) return;
  const chunk = ShaderChunk.lights_physical_pars_fragment;
  if (typeof chunk !== 'string' || !chunk.includes('#define RE_IndirectSpecular')) {
    console.warn('Toon shading skipped: the Three.js light chunk has changed');
    return;
  }
  ShaderChunk.lights_physical_pars_fragment = chunk + toonGlsl;
  installed = true;
}

const soft = () => new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });

/** Vertex colours only, and matt: the room, Pip and the eyes, cushions and letters of toys. */
export const plainMaterial = soft();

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
export const floorMaterial = floorShader(true);
/** The floor of a room without: by day on Battery saver, which has no time for the lookup. */
export const bareFloorMaterial = floorShader(false);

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
 * Back faces pushed out along `inkNormal` (geo.js), or along the normal for a
 * shape that has none. Works on plain, instanced and skinned meshes.
 *
 * What stands on `foot` or higher keeps its line above `floor`, or the line
 * would sink into what it stands on. Both are heights in the model's own space.
 */
function inkMaterial(thickness, { foot, floor }) {
  return new ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness }, uInk: { value: new Color(INK_LINE) },
      uFoot: { value: foot - 0.001 }, uFloor: { value: floor + 0.004 },
    },
    vertexShader: /* glsl */`
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 inkNormal;
      uniform float uThickness;
      uniform float uFoot;
      uniform float uFloor;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        // Not normalised: at a hard edge it is longer than one.
        transformed += ( dot( inkNormal, inkNormal ) > 0.5 ? inkNormal : normalize( normal ) ) * uThickness;
        #include <skinning_vertex>
        if ( position.y >= uFoot ) transformed.y = max( transformed.y, uFloor );
        #include <project_vertex>
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uInk;
      void main() {
        gl_FragColor = vec4( uInk, 1.0 );
        #include <colorspace_fragment>
      }
    `,
    side: BackSide,
    toneMapped: false,
  });
}

/** Around toys and Pip. The engine hides it on Battery saver. */
export const actorInk = inkMaterial(0.022, { foot: 0, floor: 0 });
/** Around the room. The engine hides it below High. */
export const sceneInk = inkMaterial(0.022, { foot: FLOOR, floor: FLOOR + 0.045 });
