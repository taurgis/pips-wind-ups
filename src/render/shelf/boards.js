/**
 * @file The wall of the shelf and its planks as one mesh, and a soft outline for
 * every toy that is still to come: the shape of that toy in one flat colour.
 */

import {
  Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEVELS_PER_SET, ROOM_TONES, roomOfSet } from '../../shared/campaign.js';
import { DETAIL, paintAll } from '../engine/geo.js';
import { KINDS } from '../toys/kinds.js';

const WOOD = '#c28d5d';
const EDGE = '#9d6c44';

const flat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const ghost = new MeshBasicMaterial({ toneMapped: false });

/** Board `i` holds set `i + 1` and has its room's colour. */
const toneOf = (i) => ROOM_TONES[roomOfSet(i + 1) - 1];

/** Thickness of a plank for places of this height. */
export const plankHeight = (cellHeight) => Math.max(5, Math.min(14, cellHeight * 0.11));

/** A flat rectangle, its place given in pixels from the top left. */
function rect(view, box, colour, z) {
  const geometry = new PlaneGeometry(box.width, box.height / view.cos);
  geometry.translate(...view.place(box.x + box.width / 2, box.y + box.height / 2, z));
  return paintAll(geometry, colour);
}

/**
 * @param {{ cos: number, place(x: number, y: number, z: number): [number, number, number] }} view
 * @param {ReturnType<typeof import('./layout.js').shelfLayout>} layout
 */
export function buildBoards(view, { boards, cells }) {
  const plank = plankHeight(cells[0].height);
  const parts = boards.map((board, i) => rect(view, board, toneOf(i), -600));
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
      mesh.setColorAt(i, new Color(toneOf(Math.floor(index / LEVELS_PER_SET))).multiplyScalar(0.82));
    });
    group.add(mesh);
  }
  return group;
}
