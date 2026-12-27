/**
 * @file Light on the mat: tiles that glow for a moment (where to drive past a
 * sleeper, what a toy bumped into) and the marker of the keyboard.
 */

import {
  Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Path,
  Shape, ShapeGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintAll } from '../engine/geo.js';
import { GOLD as SUN, INK } from '../toys/palette.js';

export const CORAL = '#ff6f61';
/** How much higher a light or the marker lies on a sleeper's tile: its cushion would hide it. */
export const ON_CUSHION = 0.065;

/** A square with round corners, traced into `path`. */
function square(path, size, radius) {
  const h = size / 2;
  path.moveTo(-h + radius, -h);
  path.lineTo(h - radius, -h);
  path.quadraticCurveTo(h, -h, h, -h + radius);
  path.lineTo(h, h - radius);
  path.quadraticCurveTo(h, h, h - radius, h);
  path.lineTo(-h + radius, h);
  path.quadraticCurveTo(-h, h, -h, h - radius);
  path.lineTo(-h, -h + radius);
  path.quadraticCurveTo(-h, -h, -h + radius, -h);
  return path;
}

function flat(shape, y, colour) {
  const geometry = new ShapeGeometry(shape, 4);
  geometry.deleteAttribute('uv');
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, y, 0);
  return colour ? paintAll(geometry, colour) : geometry;
}

function frame(size, hole, y, colour) {
  const shape = square(new Shape(), size, 0.18);
  shape.holes.push(square(new Path(), hole, 0.12));
  return flat(shape, y, colour);
}

export function createHighlights(capacity = 24) {
  const root = new Group();

  const tileGeometry = flat(square(new Shape(), 0.9, 0.14), 0);
  const tileMaterial = new MeshBasicMaterial({
    side: DoubleSide, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false,
  });
  const tiles = new InstancedMesh(tileGeometry, tileMaterial, capacity);
  tiles.name = 'tile lights';
  tiles.frustumCulled = false;
  tiles.count = 0;
  tiles.visible = false;

  const outer = frame(1.02, 0.76, 0, INK);
  const inner = frame(0.95, 0.83, 0.006, '#fffbf1');
  const markGeometry = mergeGeometries([outer, inner], false);
  outer.dispose();
  inner.dispose();
  const markMaterial = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false });
  const marker = new Mesh(markGeometry, markMaterial);
  marker.name = 'marker';
  marker.visible = false;

  root.add(tiles, marker);

  const matrix = new Matrix4();
  const colour = new Color();
  // The colours are there from the start: a mesh that gets them later needs another program then.
  tiles.setColorAt(0, colour);
  let lights = [];

  function draw() {
    tiles.count = Math.min(lights.length, capacity);
    tiles.visible = tiles.count > 0;
    lights.slice(0, capacity).forEach((light, i) => {
      // Comes up at once, stays, and shrinks away at the end.
      const size = Math.max(0.001, Math.min(1, light.time * 8, (light.seconds - light.time) * 3)) * light.wide;
      tiles.setMatrixAt(i, matrix.makeScale(size, 1, size).setPosition(light.x, 0.014 + light.lift, light.z));
      tiles.setColorAt(i, colour.set(light.colour));
    });
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }

  return {
    root,
    get lit() { return lights.length; },
    get marker() { return marker; },
    /** @param {{ x: number, z: number }[]} spots @param {number} [wide] over 1 rings what stands on the tile */
    light(spots, seconds = 1.4, hex = SUN, lift = 0, wide = 1) {
      for (const { x, z } of spots) lights.push({ x, z, lift, wide, colour: hex, time: 0, seconds });
      draw();
    },
    /** @param {{ x: number, z: number, turn: number, length: number, lift?: number } | null} spot */
    mark(spot) {
      marker.visible = Boolean(spot);
      if (!spot) return;
      marker.position.set(spot.x, 0.02 + (spot.lift ?? 0), spot.z);
      marker.rotation.y = spot.turn;
      marker.scale.set(1, 1, spot.length);
    },
    update(dt) {
      if (!lights.length) return;
      for (const light of lights) light.time += dt;
      lights = lights.filter((light) => light.time < light.seconds);
      draw();
    },
    clear() {
      lights = [];
      draw();
    },
    dispose() {
      tileGeometry.dispose();
      tileMaterial.dispose();
      markGeometry.dispose();
      markMaterial.dispose();
      tiles.dispose();
    },
  };
}
