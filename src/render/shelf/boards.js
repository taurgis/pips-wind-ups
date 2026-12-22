/**
 * @file The wall of the shelf and its planks as one mesh, and a soft outline for
 * every toy that is still to come: the shape of that toy in one flat colour.
 */

import {
  BufferAttribute, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DETAIL } from '../engine/geo.js';
import { KINDS } from '../toys/kinds.js';

/** One colour per room, the same as on the rooms screen. */
const TONES = ['#f9d0bb', '#c3e0fb', '#fbe29c', '#cbe8b6', '#dccff5'];
const WOOD = '#c28d5d';
const EDGE = '#9d6c44';
const PER_BOARD = 8;

const flat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const ghost = new MeshBasicMaterial({ toneMapped: false });

/** Thickness of a plank for places of this height. */
export const plankHeight = (cellHeight) => Math.max(5, Math.min(14, cellHeight * 0.11));

/** A flat rectangle, its place given in pixels from the top left. */
function rect(view, box, colour, z) {
  const geometry = new PlaneGeometry(box.width, box.height / view.cos);
  geometry.translate(...view.place(box.x + box.width / 2, box.y + box.height / 2, z));
  const { r, g, b } = new Color(colour);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

/**
 * @param {{ cos: number, place(x: number, y: number, z: number): [number, number, number] }} view
 * @param {ReturnType<typeof import('./layout.js').shelfLayout>} layout
 */
export function buildBoards(view, { boards, cells }) {
  const plank = plankHeight(cells[0].height);
  const parts = boards.map((board, i) => rect(view, board, TONES[i], -600));
  const rows = new Set(cells.map((cell) => cell.y + cell.height));
  for (const bottom of rows) {
    const width = boards[0].width;
    parts.push(rect(view, { x: 0, y: bottom - plank, width, height: plank }, WOOD, -500));
    parts.push(rect(view, { x: 0, y: bottom - plank * 0.3, width, height: plank * 0.3 }, EDGE, -480));
  }
  const mesh = new Mesh(mergeGeometries(parts), flat);
  mesh.name = 'boards';
  parts.forEach((part) => part.dispose());
  return mesh;
}

/**
 * @param {{ kind: string, index: number }[]} missing the places without a toy
 * @param {(mesh: InstancedMesh, i: number, kind: string, index: number) => void} place
 */
export function buildOutlines(missing, place) {
  const group = new Group();
  const kinds = new Map();
  for (const entry of missing) {
    const kind = KINDS[entry.kind] ? entry.kind : 'robot';
    if (!kinds.has(kind)) kinds.set(kind, []);
    kinds.get(kind).push(entry.index);
  }
  for (const [kind, indexes] of kinds) {
    const mesh = new InstancedMesh(KINDS[kind].body(DETAIL.saver), ghost, indexes.length);
    mesh.name = `${kind} outline`;
    mesh.frustumCulled = false;
    indexes.forEach((index, i) => {
      place(mesh, i, kind, index);
      mesh.setColorAt(i, new Color(TONES[Math.floor(index / PER_BOARD)]).multiplyScalar(0.82));
    });
    group.add(mesh);
  }
  return group;
}
