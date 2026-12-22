/**
 * @file A mat with missing tiles: its thick edge follows the tiles that are
 * there, around the outside, into every notch and round every hole. It works for
 * any set of missing tiles, also one that cuts the mat in two.
 */

import { ExtrudeGeometry, Path, Shape } from 'three';
import { paint } from '../engine/geo.js';

/** How far the edge reaches past the tiles: as on a whole mat outwards, less into a gap. */
const OUT = 0.25;
const IN = 0.11;
/** The corners are rounded by this much. */
const ROUNDING = 0.11;
const THICK = 0.3;
const BOTTOM = -0.32;

/** Which cells are missing, as keys "column,row". */
export const missing = (holes = []) => new Set(holes.map(([c, r]) => `${c},${r}`));

/**
 * The missing cells that have tiles all round them: a hole. The others are
 * notches, open to the side of the mat.
 */
export function enclosed(cols, rows, holes) {
  const left = missing(holes);
  const open = [...left].map((key) => key.split(',').map(Number)).filter(([c, r]) => !c || !r || c === cols - 1 || r === rows - 1);
  while (open.length) {
    const [c, r] = open.pop();
    if (!left.delete(`${c},${r}`)) continue;
    open.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return left;
}

/**
 * The borders between a tile and no tile, as closed loops of grid points. Each
 * step has the tiles on its right as seen on screen.
 */
function loopsOf(cols, rows, gone) {
  const there = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !gone.has(`${c},${r}`);
  const from = new Map();
  const add = (x, y, dx, dy) => {
    const key = `${x},${y}`;
    from.set(key, [...(from.get(key) ?? []), { x, y, dx, dy }]);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!there(c, r)) continue;
      if (!there(c, r - 1)) add(c, r, 1, 0);
      if (!there(c + 1, r)) add(c + 1, r, 0, 1);
      if (!there(c, r + 1)) add(c + 1, r + 1, -1, 0);
      if (!there(c - 1, r)) add(c, r + 1, 0, -1);
    }
  }
  const take = (x, y, dx, dy) => {
    const out = from.get(`${x},${y}`) ?? [];
    // Where two gaps touch at a corner, turn left: each gap keeps its own border.
    const turns = [[dy, -dx], [dx, dy], [-dy, dx]];
    for (const [tx, ty] of turns) {
      const i = out.findIndex((edge) => edge.dx === tx && edge.dy === ty);
      if (i >= 0) return out.splice(i, 1)[0];
    }
    return null;
  };
  const loops = [];
  for (const out of from.values()) {
    while (out.length) {
      const loop = [out.shift()];
      let edge = loop[0];
      for (;;) {
        const next = take(edge.x + edge.dx, edge.y + edge.dy, edge.dx, edge.dy);
        if (!next) break;
        edge = next;
        loop.push(edge);
      }
      loops.push(loop);
    }
  }
  return loops;
}

/** The corners of a loop, each moved out past the tiles, in world units (x, z). */
function cornersOf(loop, cols, rows) {
  const turning = loop.filter((edge, i) => {
    const before = loop[(i + loop.length - 1) % loop.length];
    return before.dx !== edge.dx || before.dy !== edge.dy;
  });
  return turning.map((edge, i) => {
    const before = turning[(i + turning.length - 1) % turning.length];
    let { x, y } = edge;
    for (const side of [before, edge]) {
      // The side of this border without a tile.
      const [ox, oy] = [side.dy, -side.dx];
      const rim = ox ? edge.x === 0 || edge.x === cols : edge.y === 0 || edge.y === rows;
      const reach = rim ? OUT : IN;
      x += ox * reach;
      y += oy * reach;
    }
    return [x - cols / 2, y - rows / 2];
  });
}

/** Twice the area; positive for the border round a piece of mat, negative round a hole in it. */
const area = (points) => points.reduce((sum, [x, z], i) => {
  const [nx, nz] = points[(i + 1) % points.length];
  return sum + x * nz - nx * z;
}, 0);

function contains(points, [x, z]) {
  let inside = false;
  points.forEach(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length];
    if ((az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * (bx - ax)) inside = !inside;
  });
  return inside;
}

/** A path with round corners. Its y is -z, so that it can be laid flat. */
function trace(path, points) {
  const near = ([ax, az], [bx, bz]) => {
    const long = Math.hypot(bx - ax, bz - az);
    const k = Math.min(ROUNDING, long / 2) / long;
    return [ax + (bx - ax) * k, az + (bz - az) * k];
  };
  points.forEach((corner, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];
    const [ix, iz] = near(corner, before);
    const [ox, oz] = near(corner, after);
    if (i) path.lineTo(ix, -iz);
    else path.moveTo(ix, -iz);
    path.quadraticCurveTo(corner[0], -corner[1], ox, -oz);
  });
  path.closePath();
  return path;
}

/** Leave out the face that lies on the floor: nobody sees it. */
function withoutBottom(geometry) {
  const { position, normal } = geometry.attributes;
  const keep = [];
  for (let i = 0; i < position.count; i += 3) if (normal.getY(i) > -0.5) keep.push(i, i + 1, i + 2);
  geometry.setIndex(keep);
  return geometry;
}

/**
 * The edge of a shaped mat, from below the tiles to the floor.
 *
 * @param {number} cols
 * @param {number} rows
 * @param {import('../../contracts.js').Cell[]} holes
 * @param {{ level: number }} detail
 * @param {any} colour for `paint`
 */
export function shapedEdge(cols, rows, holes, detail, colour) {
  const borders = loopsOf(cols, rows, missing(holes)).map((loop) => cornersOf(loop, cols, rows));
  const pieces = borders.filter((points) => area(points) > 0).map((points) => ({ points, shape: trace(new Shape(), points) }));
  for (const points of borders.filter((b) => area(b) < 0)) {
    const around = pieces.find((piece) => contains(piece.points, points[0]));
    around?.shape.holes.push(trace(new Path(), points));
  }
  const geometry = new ExtrudeGeometry(pieces.map((piece) => piece.shape), {
    depth: THICK, bevelEnabled: false, curveSegments: detail.level > 1 ? 4 : 2,
  });
  geometry.deleteAttribute('uv');
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, BOTTOM, 0);
  return paint(withoutBottom(geometry), colour);
}
