/**
 * @file The ribbon between two friends: a satin band with darker edges that hangs
 * from toy to toy, with a heart half way. Every ribbon of a level is drawn with
 * two instanced meshes: the pieces of the bands, and the hearts.
 */

import {
  BoxGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, MeshBasicMaterial,
  Quaternion, Shape, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintAll } from '../../engine/geo.js';

const LINKS = 10;
/** Friends that drive apart let go of the ribbon. */
const SNAP = 2.6;

/** How far the band of friends that stand one behind the other swings out to the side. */
const BOW = 0.46;

const SATIN = '#ff4f8b';
/** Dark enough to show the band on a pale mat, also without colour. */
const EDGE = '#a8215c';

/** One colour for a whole shape, without the attributes merging cannot use. */
function coloured(geometry, hex) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  return paintAll(flat, hex);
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

/** A flat heart, its tip towards the child: it says "friends" by its shape, and no key looks like it. */
function heart(size, height, hex) {
  const outline = new Shape();
  outline.moveTo(0, -0.5);
  outline.bezierCurveTo(-0.2, -0.3, -0.56, -0.08, -0.52, 0.2);
  outline.bezierCurveTo(-0.46, 0.52, -0.08, 0.52, 0, 0.22);
  outline.bezierCurveTo(0.08, 0.52, 0.46, 0.52, 0.52, 0.2);
  outline.bezierCurveTo(0.56, -0.08, 0.2, -0.3, 0, -0.5);
  const flat = new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false, curveSegments: 6 });
  return coloured(flat.rotateX(-Math.PI / 2).scale(size, 1, size), hex);
}

/** The knot of the ribbon: a heart on a darker rim. */
const heartOnRim = () => join([heart(0.42, 0.05, EDGE), heart(0.3, 0.075, SATIN)]);

/** @param {import('../../../contracts.js').Level} level */
export function createRibbons(level) {
  const pairs = [];
  const taken = new Set(level.toys.map(({ at }) => String(at)));
  level.toys.forEach((toy, i) => {
    if (!(toy.pair > i)) return;
    // To the left, unless more toys stand there than on the right.
    const busy = (side) => [toy, level.toys[toy.pair]].filter(({ at }) => at && taken.has(String([at[0] + side, at[1]]))).length;
    pairs.push([i, toy.pair, busy(-1) > busy(1) ? 1 : -1]);
  });
  if (!pairs.length) return null;

  const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const geometry = band();
  const mesh = new InstancedMesh(geometry, material, pairs.length * LINKS);
  mesh.name = 'ribbons';
  mesh.frustumCulled = false;
  const heartGeometry = heartOnRim();
  const hearts = new InstancedMesh(heartGeometry, material, pairs.length);
  hearts.name = 'hearts';
  hearts.frustumCulled = false;
  mesh.add(hearts);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const from = new Vector3();
  const to = new Vector3();
  const along = new Vector3();
  const middle = new Vector3();
  const size = new Vector3();
  const FORWARD = new Vector3(0, 0, 1);

  /** One behind the other: the band then runs over faces and keys, unless it swings aside. */
  const inLine = (a, b) => Math.abs(b.z - a.z) > Math.abs(b.x - a.x);

  /** The band at `k` between two toys: tied on top, sagging, with a loose wave in it. */
  function point(out, a, b, k, side) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const wave = (Math.sin(k * Math.PI * 2) * 0.11) / (Math.hypot(dx, dz) || 1);
    const bow = inLine(a, b) ? side * BOW * Math.sin(k * Math.PI) : 0;
    return out.set(
      a.x + dx * k - dz * wave + bow,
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
      for (const [i, j, side] of pairs) {
        const a = toys[i];
        const b = toys[j];
        // In the chest they are small and need no ribbon.
        if (a.scale < 0.6 || b.scale < 0.6 || Math.hypot(a.x - b.x, a.z - b.z) > SNAP) continue;
        for (let n = 0; n < LINKS; n++) {
          point(from, a, b, n / LINKS, side);
          point(to, a, b, (n + 1) / LINKS, side);
          const length = along.subVectors(to, from).length();
          turn.setFromUnitVectors(FORWARD, along.normalize());
          const knot = n === 0 || n === LINKS - 1;
          size.set(knot ? 0.2 : 0.14, knot ? 0.08 : 0.045, length * 1.14);
          mesh.setMatrixAt(count++, matrix.compose(middle.addVectors(from, to).multiplyScalar(0.5), turn, size));
        }
        // The heart stays upright, whichever way the friends stand, and above their keys.
        point(middle, a, b, 0.5, side);
        middle.y += inLine(a, b) ? 0.12 : 0.24;
        hearts.setMatrixAt(tied++, matrix.makeTranslation(middle));
      }
      mesh.count = count;
      hearts.count = tied;
      // A hidden parent would hide the hearts too, and there are none without bands.
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      hearts.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      heartGeometry.dispose();
      material.dispose();
      hearts.dispose();
      mesh.dispose();
    },
  };
}
