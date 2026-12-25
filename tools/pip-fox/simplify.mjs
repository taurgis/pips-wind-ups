/**
 * @file Fewer triangles: edges are collapsed one at a time, the one that changes
 * the shape least first (quadric error), and a change of colour counts as shape,
 * so that the edge of a white patch stays where it is.
 */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** How much a step in colour counts, against a step in shape. */
const COLOUR = 2e-4;

/** A binary heap on `cost`. */
function heap() {
  const list = [];
  const swap = (i, j) => { [list[i], list[j]] = [list[j], list[i]]; };
  return {
    get size() { return list.length; },
    push(item) {
      list.push(item);
      for (let i = list.length - 1; i > 0;) {
        const up = (i - 1) >> 1;
        if (list[up].cost <= list[i].cost) break;
        swap(i, up);
        i = up;
      }
    },
    pop() {
      const top = list[0];
      const last = list.pop();
      if (list.length) {
        list[0] = last;
        for (let i = 0; ;) {
          let best = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < list.length && list[c].cost < list[best].cost) best = c;
          if (best === i) break;
          swap(i, best);
          i = best;
        }
      }
      return top;
    },
  };
}

const zero = () => new Float64Array(10);
function addPlane(q, [a, b, c], d, w) {
  [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d].forEach((v, i) => { q[i] += v * w; });
}
const error = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x
  + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];

/**
 * @param {{ points: number[][], faces: number[][], colours: number[][], weights: Map<number, number>[] }} mesh
 * @param {number} most triangles to keep
 */
export function simplify({ points, faces, colours, weights }, most) {
  const quadrics = points.map(zero);
  const around = points.map(() => new Set());
  faces.forEach((face, f) => {
    const [a, b, c] = face.map((i) => points[i]);
    const n = cross(sub(b, a), sub(c, a));
    const area = Math.hypot(...n) || 1e-12;
    const unit = n.map((v) => v / area);
    for (const i of face) {
      addPlane(quadrics[i], unit, -dot(unit, a), area);
      around[i].add(f);
    }
  });
  const alive = faces.map(() => true);
  const version = points.map(() => 0);
  const queue = heap();
  const near = (i) => new Set([...around[i]].flatMap((f) => faces[f]).filter((j) => j !== i));
  function offer(a, b) {
    const q = quadrics[a].map((v, i) => v + quadrics[b][i]);
    const mid = points[a].map((v, i) => (v + points[b][i]) / 2);
    const [at, cost] = [points[a], points[b], mid].map((p) => [p, error(q, p)]).sort((x, y) => x[1] - y[1])[0];
    const hue = colours[a].reduce((sum, v, i) => sum + (v - colours[b][i]) ** 2, 0);
    const long = dot(sub(points[a], points[b]), sub(points[a], points[b]));
    queue.push({ a, b, at: [...at], cost: cost + COLOUR * long * (0.02 + hue), va: version[a], vb: version[b] });
  }
  points.forEach((_, i) => { for (const j of near(i)) if (i < j) offer(i, j); });

  let count = faces.length;
  while (count > most && queue.size) {
    const { a, b, at, va, vb } = queue.pop();
    if (version[a] !== va || version[b] !== vb || va < 0) continue;
    // Two shared neighbours, or the skin would pinch.
    const na = near(a);
    if ([...near(b)].filter((j) => na.has(j)).length !== 2) continue;
    // No triangle may turn over.
    const flips = [a, b].some((i) => [...around[i]].some((f) => {
      const face = faces[f];
      if (face.includes(a) && face.includes(b)) return false;
      const old = face.map((j) => points[j]);
      const next = face.map((j) => (j === i ? at : points[j]));
      const n0 = cross(sub(old[1], old[0]), sub(old[2], old[0]));
      const n1 = cross(sub(next[1], next[0]), sub(next[2], next[0]));
      return dot(n0, n1) <= 0.2 * Math.hypot(...n0) * Math.hypot(...n1);
    }));
    if (flips) continue;
    for (const f of [...around[b]]) {
      const face = faces[f];
      if (face.includes(a)) {
        alive[f] = false;
        count -= 1;
        for (const i of face) around[i].delete(f);
      } else {
        face[face.indexOf(b)] = a;
        around[a].add(f);
        around[b].delete(f);
      }
    }
    points[a] = at;
    colours[a] = colours[a].map((v, i) => (v + colours[b][i]) / 2);
    const mixed = new Map(weights[a]);
    for (const [bone, w] of weights[b]) mixed.set(bone, (mixed.get(bone) ?? 0) + w);
    weights[a] = new Map([...mixed].map(([bone, w]) => [bone, w / 2]));
    quadrics[a] = quadrics[a].map((v, i) => v + quadrics[b][i]);
    version[a] += 1;
    version[b] = -1;
    for (const j of near(a)) if (version[j] >= 0) offer(a, j);
  }

  const used = new Map();
  const out = { points: [], faces: [], weights: [] };
  faces.forEach((face, f) => {
    if (!alive[f]) return;
    out.faces.push(face.map((i) => {
      if (!used.has(i)) {
        used.set(i, out.points.length);
        out.points.push(points[i]);
        out.weights.push(weights[i]);
      }
      return used.get(i);
    }));
  });
  return out;
}
