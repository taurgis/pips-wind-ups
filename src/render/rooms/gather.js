/** @file Which shapes of a room make up one thing. */

/**
 * Shapes that touch, gathered into things.
 * @param {import('three').BufferGeometry[]} shapes
 * @returns {{ box: import('three').Box3, shapes: import('three').BufferGeometry[] }[]}
 */
export function gather(shapes) {
  const things = [];
  for (const shape of shapes) {
    shape.computeBoundingBox();
    let thing = { box: shape.boundingBox.clone(), shapes: [shape] };
    const near = () => thing.box.clone().expandByScalar(0.02);
    for (let i = things.length - 1; i >= 0; i--) {
      if (!near().intersectsBox(things[i].box)) continue;
      thing = { box: thing.box.union(things[i].box), shapes: [...things[i].shapes, ...thing.shapes] };
      things.splice(i, 1);
      i = things.length;
    }
    things.push(thing);
  }
  return things;
}
