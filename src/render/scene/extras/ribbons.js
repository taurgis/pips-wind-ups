/**
 * @file STAND-IN for package C3: the ribbon between two friends, a row of little
 * links that sags to the mat and ends in a knot on each toy.
 */

import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three';

const LINKS = 12;
/** Friends that drive apart let go of the ribbon. */
const SNAP = 2.6;

/** @param {import('../../../contracts.js').Level} level */
export function createRibbons(level) {
  const pairs = [];
  level.toys.forEach((toy, i) => {
    if (toy.pair > i) pairs.push([i, toy.pair]);
  });
  if (!pairs.length) return null;

  const geometry = new BoxGeometry(1, 1, 1);
  const material = new MeshBasicMaterial({ color: '#ff4f8b', toneMapped: false });
  const mesh = new InstancedMesh(geometry, material, pairs.length * LINKS);
  mesh.name = 'ribbons';
  mesh.frustumCulled = false;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const from = new Vector3();
  const to = new Vector3();
  const along = new Vector3();
  const middle = new Vector3();
  const size = new Vector3();
  const FORWARD = new Vector3(0, 0, 1);

  const point = (out, a, b, k) => out.set(
    a.x + (b.x - a.x) * k,
    // Tied on top of the toys, sagging a little in between.
    0.68 + a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 0.14,
    a.z + (b.z - a.z) * k,
  );

  return {
    mesh,
    /** @param {{ x: number, y: number, z: number, scale: number }[]} toys */
    update(toys) {
      let count = 0;
      for (const [i, j] of pairs) {
        const a = toys[i];
        const b = toys[j];
        // In the chest they are small and need no ribbon.
        if (a.scale < 0.6 || b.scale < 0.6 || Math.hypot(a.x - b.x, a.z - b.z) > SNAP) continue;
        for (let n = 0; n < LINKS; n++) {
          point(from, a, b, n / LINKS);
          point(to, a, b, (n + 1) / LINKS);
          const length = along.subVectors(to, from).length();
          turn.setFromUnitVectors(FORWARD, along.normalize());
          // A knot on each toy and a bow half way, so it reads as one ribbon.
          const knot = n === 0 || n === LINKS - 1;
          const bow = n === LINKS / 2 - 1 || n === LINKS / 2;
          size.set(bow ? 0.34 : knot ? 0.22 : 0.15, knot ? 0.14 : 0.07, length * 1.08);
          mesh.setMatrixAt(count++, matrix.compose(middle.addVectors(from, to).multiplyScalar(0.5), turn, size));
        }
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
