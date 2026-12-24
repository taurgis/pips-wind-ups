/** @file Soft shapes as signed distance fields, joined softly, and the surface of them as triangles. */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

/** A cone between a ball of r1 at a and one of r2 at b. */
export function cone(a, b, r1, r2) {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = bx * bx + by * by + bz * bz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const along = px * bx + py * by + pz * bz;
    const past = along - l2;
    const [qx, qy, qz] = [px * l2 - bx * along, py * l2 - by * along, pz * l2 - bz * along];
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = along * along * l2;
    const z2 = past * past * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(past) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(along) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + along * rr) * il2 - r1;
  };
}

/** An egg at c with radii r, tipped nose up by `pitch` (nearly its distance). */
export function egg(c, r, pitch = 0) {
  const [cos, sin] = [Math.cos(pitch), Math.sin(pitch)];
  return (x, y, z) => {
    const px = x - c[0];
    const [dy, dz] = [y - c[1], z - c[2]];
    const [py, pz] = [dy * cos - dz * sin, dy * sin + dz * cos];
    const k0 = len(px / r[0], py / r[1], pz / r[2]);
    const k1 = len(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
    return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
}

/** The union of two distances, rounded over `k`. */
export function smin(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
}

/** @param {{ f: (x: number, y: number, z: number) => number, k: number }[]} parts joined in order */
export const join = (parts) => (x, y, z) => {
  let d = 1e9;
  for (const { f, k } of parts) d = smin(d, f(x, y, z), k);
  return d;
};

const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/** The surface where the field is 0 (surface nets). @returns {{ points: number[][], faces: number[][] }} */
export function surface(field, lo, hi, cell) {
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1);
  const values = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) values[id(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    }
  }
  const vertex = new Int32Array(nx * ny * nz).fill(-1);
  const points = [];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const v = CORNERS.map(([a, b, c]) => values[id(i + a, j + b, k + c)]);
        const inside = v.filter((d) => d < 0).length;
        if (inside === 0 || inside === 8) continue;
        const sum = [0, 0, 0];
        let count = 0;
        for (const [a, b] of EDGES) {
          if ((v[a] < 0) === (v[b] < 0)) continue;
          const t = v[a] / (v[a] - v[b]);
          for (let x = 0; x < 3; x++) sum[x] += CORNERS[a][x] + (CORNERS[b][x] - CORNERS[a][x]) * t;
          count++;
        }
        vertex[id(i, j, k)] = points.length;
        points.push([lo[0] + (i + sum[0] / count) * cell, lo[1] + (j + sum[1] / count) * cell, lo[2] + (k + sum[2] / count) * cell]);
      }
    }
  }
  const faces = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) faces.push([a, c, b], [b, c, d]);
    else faces.push([a, b, c], [b, d, c]);
  };
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const here = values[id(i, j, k)] < 0;
        if (here !== values[id(i + 1, j, k)] < 0) quad(vertex[id(i, j - 1, k - 1)], vertex[id(i, j, k - 1)], vertex[id(i, j - 1, k)], vertex[id(i, j, k)], !here);
        if (here !== values[id(i, j + 1, k)] < 0) quad(vertex[id(i - 1, j, k - 1)], vertex[id(i - 1, j, k)], vertex[id(i, j, k - 1)], vertex[id(i, j, k)], !here);
        if (here !== values[id(i, j, k + 1)] < 0) quad(vertex[id(i - 1, j - 1, k)], vertex[id(i, j - 1, k)], vertex[id(i - 1, j, k)], vertex[id(i, j, k)], !here);
      }
    }
  }
  onto(field, points, cell * 0.25);
  return { points, faces };
}

/** Each point moved onto the true surface. */
export function onto(field, points, e) {
  for (const p of points) {
    for (let step = 0; step < 2; step++) {
      const g = slope(field, p, e);
      const d = field(...p) / Math.max(0.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2);
      for (let a = 0; a < 3; a++) p[a] -= g[a] * d;
    }
  }
}

export const slope = (field, [x, y, z], e) => [
  field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e),
].map((v) => v / (2 * e));
