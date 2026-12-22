/**
 * @file The ribbon between two friends: a satin band with darker edges that hangs
 * from toy to toy, with a bow half way. Every ribbon of a level is drawn with two
 * instanced meshes: the pieces of the bands, and the bows.
 */

import {
  BoxGeometry, BufferAttribute, Color, InstancedMesh, Matrix4, MeshBasicMaterial, OctahedronGeometry,
  Quaternion, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LINKS = 10;
/** Friends that drive apart let go of the ribbon. */
const SNAP = 2.6;

const SATIN = '#ff4f8b';
const SHINE = '#ff8fb5';
/** Dark enough to show the band on a pale mat, also without colour. */
const EDGE = '#a8215c';

/** One colour for a whole shape, without the attributes merging cannot use. */
function coloured(geometry, hex) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  const rgb = new Color(hex);
  const colours = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) rgb.toArray(colours, i);
  flat.setAttribute('color', new BufferAttribute(colours, 3));
  return flat;
}

function join(parts) {
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged;
}

const bar = (w, h, d, x, y, hex) => coloured(new BoxGeometry(w, h, d).translate(x, y, 0), hex);

/** A piece of band, 1 long along z and 1 wide. */
const band = () => join([
  bar(0.74, 0.8, 1, 0, 0, SATIN),
  bar(0.13, 1, 1, -0.435, 0, EDGE),
  bar(0.13, 1, 1, 0.435, 0, EDGE),
]);

/** A bow lying flat: two loops to the sides, two tails and a knot. */
function bow() {
  const loop = (s, radius, tube, y, hex) => coloured(
    new TorusGeometry(radius, tube, 4, 10).rotateX(Math.PI / 2).scale(1.25, 1, 0.8).translate(s * 0.125, y, 0), hex,
  );
  const tail = (s) => coloured(
    new BoxGeometry(0.075, 0.035, 0.22).translate(0, 0, 0.11).rotateY(s * 0.6).translate(0, -0.01, 0.02), SATIN,
  );
  return join([
    ...[-1, 1].flatMap((s) => [loop(s, 0.095, 0.042, 0, EDGE), loop(s, 0.095, 0.028, 0.02, SATIN), tail(s)]),
    coloured(new OctahedronGeometry(0.085, 1).scale(1, 0.8, 1).translate(0, 0.02, 0), SHINE),
  ]);
}

/** @param {import('../../../contracts.js').Level} level */
export function createRibbons(level) {
  const pairs = [];
  level.toys.forEach((toy, i) => {
    if (toy.pair > i) pairs.push([i, toy.pair]);
  });
  if (!pairs.length) return null;

  const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const geometry = band();
  const mesh = new InstancedMesh(geometry, material, pairs.length * LINKS);
  mesh.name = 'ribbons';
  mesh.frustumCulled = false;
  const bowGeometry = bow();
  const bows = new InstancedMesh(bowGeometry, material, pairs.length);
  bows.name = 'bows';
  bows.frustumCulled = false;
  mesh.add(bows);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const from = new Vector3();
  const to = new Vector3();
  const along = new Vector3();
  const middle = new Vector3();
  const size = new Vector3();
  const one = new Vector3(1, 1, 1);
  const FORWARD = new Vector3(0, 0, 1);
  const UP = new Vector3(0, 1, 0);

  /** The band at `k` between two toys: tied on top, sagging, with a loose wave in it. */
  function point(out, a, b, k) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const wave = (Math.sin(k * Math.PI * 2) * 0.11) / (Math.hypot(dx, dz) || 1);
    return out.set(
      a.x + dx * k - dz * wave,
      0.68 + a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 0.17,
      a.z + dz * k + dx * wave,
    );
  }

  return {
    mesh,
    /** @param {{ x: number, y: number, z: number, scale: number }[]} toys */
    update(toys) {
      let count = 0;
      let tied = 0;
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
          const knot = n === 0 || n === LINKS - 1;
          size.set(knot ? 0.2 : 0.14, knot ? 0.08 : 0.045, length * 1.14);
          mesh.setMatrixAt(count++, matrix.compose(middle.addVectors(from, to).multiplyScalar(0.5), turn, size));
        }
        // The loops of the bow lie across the band.
        point(middle, a, b, 0.5);
        turn.setFromAxisAngle(UP, Math.atan2(b.x - a.x, b.z - a.z));
        middle.y += 0.04;
        bows.setMatrixAt(tied++, matrix.compose(middle, turn, one));
      }
      mesh.count = count;
      bows.count = tied;
      // A hidden parent would hide the bows too, and there are none without bands.
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      bows.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      bowGeometry.dispose();
      material.dispose();
      bows.dispose();
      mesh.dispose();
    },
  };
}
