import assert from 'node:assert/strict';
import { actorInk, sceneInk } from '../../src/render/engine/materials.js';

/**
 * What a renderer would be asked to draw: draw calls and triangles of everything
 * visible under `roots`, with the shadow and ink passes.
 *
 * @param {any[]} roots
 * @param {{ shadows: boolean, actorInk: boolean, sceneInk: boolean }} settings of `QUALITY`, or the like
 */
export function workload(roots, settings) {
  let calls = 0;
  let triangles = 0;
  const visit = (object) => {
    if (!object.visible) return;
    if (object.isMesh) {
      const count = object.isInstancedMesh ? object.count : 1;
      const ink = Boolean(object.userData.ink);
      if (ink) assert.ok([actorInk, sceneInk].includes(object.material), 'an ink line of an unknown kind');
      const inked = object.material === actorInk ? settings.actorInk : settings.sceneInk;
      if (count > 0 && (!ink || inked)) {
        const passes = !ink && object.castShadow && settings.shadows ? 2 : 1;
        const corners = object.geometry.index?.count ?? object.geometry.attributes.position.count;
        calls += passes;
        triangles += (corners / 3) * count * passes;
      }
    }
    object.children.forEach(visit);
  };
  roots.forEach(visit);
  return { calls, triangles };
}
