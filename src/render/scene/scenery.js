/**
 * @file What lies under and between the toys: the room, which stays from level
 * to level, and how a shape that goes away is thrown out.
 */

/** Free what an object holds on the graphics chip. */
export function discard(object) {
  object.traverse((child) => {
    child.geometry?.dispose();
    // What only this object holds, like the painted light of a floor.
    child.userData.free?.();
    // The places of an instanced mesh have a buffer of their own.
    if (child.isInstancedMesh) child.dispose();
  });
}

/**
 * Building a room is most of the work of loading a level, so the last one is
 * kept and built again only when it would look different.
 *
 * That is safe as long as nothing changes a room after `build`, and `build` uses
 * nothing but the room object and its arguments. Another light or a mat with
 * holes must therefore be another room object or another argument. What a level
 * sets outside `build`, like the background, is set on every load.
 *
 * @param {any} parent where the room stands
 */
export function createRoomKeeper(parent) {
  let room = null;
  let args = '';
  let built = null;

  function dispose() {
    if (!built) return;
    parent.remove(built);
    discard(built);
    built = null;
    room = null;
  }

  return {
    /** The room that stands, or null. */
    get built() { return built; },
    /**
     * @param {import('../../contracts.js').Room} next
     * @param {...any} wanted what `build` gets: numbers, texts and plain objects
     */
    show(next, ...wanted) {
      const key = JSON.stringify(wanted);
      if (next === room && key === args) return;
      dispose();
      built = next.build(.../** @type {Parameters<typeof next.build>} */ (wanted));
      room = next;
      args = key;
      parent.add(built);
    },
    dispose,
  };
}
