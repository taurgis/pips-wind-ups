/**
 * @file The wall behind Pip on the start screen, or the land behind a garden:
 * one drawing for each room, with its light painted in. No lamp shines on it.
 * What moves in it is drawn apart (`moving`), over the picture of the rest.
 */

import { Color, Group, Mesh, MeshBasicMaterial } from 'three';
import { AIR, OUTDOORS } from './walls-outdoor.js';
import { INDOORS } from './walls-indoor.js';
import { drawing, wall } from './wall-shapes.js';

/** Both sides are drawn: some shapes hang upside down. */
const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: 2 });

/** What is left of each colour in the evening: in the corners, and by the lamp at the name. */
const DUSK = [0.4, 0.4, 0.66];
const LAMP = [0.92, 0.8, 0.74];
const MORNING = [1, 0.92, 0.9];
/** A wall cloud drifts this far a second, the big wheel turns once in this many seconds. */
const DRIFT = 0.1;
const TURN_S = 60;
/** A cloud that leaves on the right comes back on the left. */
const SPAN = 11;

/** How much of the lamp falls on a point of the wall: 1 where the name is, 0 far from it. */
function lamp(x, y, tall) {
  const [dx, dy] = tall ? [x / 5, (y - 2) / 3.2] : [(x - 4) / 8, (y - 1) / 3.2];
  return Math.max(0, 1 - Math.max(0, Math.hypot(dx, dy) - 0.35) * 1.3);
}

/** Haze, and the light of the hour, into the colours of the corners. */
function tinted(made, air, light, tall) {
  const geometry = made.build();
  const { position, color, haze } = geometry.attributes;
  if (!color) return geometry;
  for (let i = 0; i < color.count; i += 1) {
    const h = haze.getX(i);
    const k = light === 'evening' ? lamp(position.getX(i), position.getY(i), tall) : 0;
    const by = (c) => (light === 'evening' ? DUSK[c] + (LAMP[c] - DUSK[c]) * k : light === 'morning' ? MORNING[c] : 1);
    color.setXYZ(
      i,
      (color.getX(i) + (air.r - color.getX(i)) * h) * by(0),
      (color.getY(i) + (air.g - color.getY(i)) * h) * by(1),
      (color.getZ(i) + (air.b - color.getZ(i)) * h) * by(2),
    );
  }
  geometry.deleteAttribute('haze');
  return geometry;
}

/** One cabin at each place of the wheel, moved there without turning. */
function hang(geometry, base, { r, count }, turn) {
  const { position } = geometry.attributes;
  const each = position.count / count;
  for (let i = 0; i < count; i += 1) {
    const a = turn + (i / count) * Math.PI * 2;
    const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
    for (let v = i * each; v < (i + 1) * each; v += 1) position.setXY(v, base[v * 3] + dx, base[v * 3 + 1] + dy);
  }
  position.needsUpdate = true;
}

/**
 * How one kind of moving part stands after `time` seconds.
 * @param {Mesh} mesh
 * @param {{ kind: string, at: number[], data?: any }} part
 */
function mover(mesh, { kind, at, data }) {
  if (kind === 'cloud') {
    return (time) => {
      mesh.position.x = ((at[0] + SPAN + time * DRIFT) % (2 * SPAN)) - SPAN;
    };
  }
  if (kind === 'wheel') {
    return (time) => {
      mesh.rotation.z = (time / TURN_S) * Math.PI * 2;
    };
  }
  if (kind === 'pendulum') {
    return (time) => {
      mesh.rotation.z = Math.sin(time * Math.PI) * 0.22;
    };
  }
  if (kind === 'cabins') {
    const base = Float32Array.from(mesh.geometry.attributes.position.array);
    return (time) => hang(mesh.geometry, base, data, (time / TURN_S) * Math.PI * 2);
  }
  return () => {};
}

/**
 * @param {number} number the room
 * @param {Object} how
 * @param {'day'|'evening'|'morning'} how.light
 * @param {boolean} how.tall the toys stand beside Pip and the name is above him
 * @returns {{ still: Group, moving: Group, things: { name: string, stands: boolean, from: number, to: number }[],
 *   window: import('./wall-shapes.js').Drawing['windows'][number] | null, move(time: number): void, dispose(): void }}
 */
export function createWall(number, { light, tall }) {
  const w = drawing(tall, light === 'evening');
  const indoors = INDOORS[number];
  if (indoors) indoors(w, wall);
  else (OUTDOORS[number] ?? OUTDOORS[4])(w);
  const air = new Color(AIR[number] ?? '#ffffff');
  const still = new Group();
  const moving = new Group();
  const picture = new Mesh(tinted(w.made, air, light, tall), material);
  picture.name = 'wall';
  still.add(picture);
  if (w.moon.count) {
    const moon = new Mesh(tinted(w.moon, air, 'day', tall), material);
    moon.name = 'moon';
    still.add(moon);
  }
  const moves = w.parts.map((part) => {
    const mesh = new Mesh(tinted(part.made, air, light, tall), material);
    mesh.name = part.kind;
    mesh.position.set(part.at[0], part.at[1], part.at[2]);
    // Its corners move under its feet: never leave it out.
    mesh.frustumCulled = false;
    moving.add(mesh);
    return mover(mesh, part);
  });
  const move = (time) => moves.forEach((step) => step(time));
  move(0);
  return {
    still,
    moving,
    things: w.marks,
    /** The window that lets light in, or null: outdoors and in a room without one. */
    window: w.windows[0] ?? null,
    move,
    dispose() {
      for (const mesh of /** @type {Mesh[]} */ ([...still.children, ...moving.children])) mesh.geometry.dispose();
    },
  };
}
