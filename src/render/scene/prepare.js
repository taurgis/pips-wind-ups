/**
 * @file The first picture of a level, made ahead. While something else covers
 * the board, the programs are built and the shapes sent to the graphics chip,
 * one object at a time: all at once, that is most of the wait between Play and
 * the level.
 */

/** The meshes that the next picture would draw. */
function meshesOf(scene) {
  const meshes = [];
  scene.traverseVisible((object) => {
    const shown = object.isMesh && [object.material].flat().some((material) => material.visible);
    if (shown && (!object.isInstancedMesh || object.count > 0)) meshes.push(object);
  });
  return meshes;
}

/**
 * A picture of one pixel. It makes the browser do all that a first picture costs
 * once (the program's first use, the shapes), and next to nothing else.
 */
export function glance(renderer, scene, camera) {
  renderer.setScissor(0, 0, 1, 1);
  renderer.setScissorTest(true);
  try {
    renderer.render(scene, camera);
  } finally {
    renderer.setScissorTest(false);
  }
}

/**
 * One object, under the board's own lights, so that the program is the one the
 * level will use. The others move off the camera's layer for this one picture;
 * a child of theirs is still drawn when its own turn comes.
 *
 * @param {{ renderer: any, scene: any, camera: any }} engine
 * @param {any} part
 * @param {boolean} shadows draw its shadow too, with a program of its own
 */
function drawAlone({ renderer, scene, camera }, part, shadows) {
  const others = meshesOf(scene).filter((mesh) => mesh !== part);
  for (const mesh of others) mesh.layers.disable(0);
  try {
    renderer.shadowMap.needsUpdate = shadows;
    glance(renderer, scene, camera);
  } finally {
    for (const mesh of others) mesh.layers.enable(0);
  }
}

/**
 * Steps for what stands on the board now.
 * @param {import('../../contracts.js').Engine} engine
 * @param {(mesh: import('three').Object3D) => boolean} [wanted] which of its meshes are still to be made
 * @yields {() => unknown} a step
 */
export function* firstPicture(engine, wanted = () => true) {
  const { renderer, scene, camera } = engine;
  if (!renderer) return;
  for (const part of meshesOf(scene).filter((mesh) => wanted(mesh))) {
    // Where the browser compiles beside the page (KHR_parallel_shader_compile)
    // the promise waits without holding anything up. `compileAsync` takes
    // children along, also those that are not drawn, so a parent is left to the draw.
    // Pip's bones are children too, and are no reason.
    if (!part.children.some((child) => child.isMesh)) yield () => renderer.compileAsync(part, camera, scene);
    yield () => drawAlone(engine, part, false);
    // A step of its own, so that no picture waits for two programs at once.
    if (part.castShadow && renderer.shadowMap.enabled) yield () => drawAlone(engine, part, true);
  }
}
