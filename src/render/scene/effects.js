/**
 * @file Sparks, confetti, the dust behind a driving toy and the "!" above a toy
 * that wakes up. Three instanced meshes, whatever happens. Nothing here is needed
 * to follow the rules.
 */

import {
  BoxGeometry, BufferAttribute, CircleGeometry, Color, Euler, Group, InstancedMesh, Matrix4,
  MeshBasicMaterial, OctahedronGeometry, Quaternion, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintAll } from '../engine/geo.js';
import { GOLD, INK } from '../toys/palette.js';

export const CONFETTI = [GOLD, '#2ec4b6', '#ff6f61', '#a98ae8', '#3a86ff'];
const MAX_SPARKS = 90;
/** The confetti of a solved level; the large one is for what a child achieved. */
export const HANDFUL = 18;
const MAX_BANGS = 8;
const BANG_SECONDS = 0.9;
export const MAX_DUST = 24;
/** A puff of dust is this light in the middle and this dark at its rim, so it looks round without any light. */
const DUST = ['#f3e8d3', '#c4ab88'];
/** A flat puff leans back this far, towards the camera, so that it looks round. */
const FACING = -0.7;

/** A round puff of ten triangles. */
function dustGeometry() {
  const geometry = new CircleGeometry(0.14, 10);
  geometry.deleteAttribute('uv');
  const [middle, rim] = DUST.map((hex) => new Color(hex));
  const points = geometry.attributes.position;
  const colours = new Float32Array(points.count * 3);
  // The first point of a circle is its middle.
  for (let i = 0; i < points.count; i++) (i ? rim : middle).toArray(colours, i * 3);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

function bar(width, height, y, z, colour) {
  const geometry = new BoxGeometry(width, height, 0.04);
  geometry.deleteAttribute('uv');
  geometry.translate(0, y, z);
  return paintAll(geometry, colour);
}

/** An exclamation mark with a dark rim, standing on y = 0. */
function bangGeometry() {
  const parts = [
    bar(0.24, 0.42, 0.37, 0, INK), bar(0.24, 0.22, 0.02, 0, INK),
    bar(0.13, 0.31, 0.37, 0.03, GOLD), bar(0.13, 0.11, 0.02, 0.03, GOLD),
  ];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged;
}

function pool(name, geometry, material, max) {
  const mesh = new InstancedMesh(geometry, material, max);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  return mesh;
}

export function createEffects() {
  const sparkGeometry = new OctahedronGeometry(0.085);
  const sparkMaterial = new MeshBasicMaterial({ toneMapped: false });
  const sparks = pool('sparks', sparkGeometry, sparkMaterial, MAX_SPARKS);
  const markGeometry = bangGeometry();
  const markMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const bangs = pool('bangs', markGeometry, markMaterial, MAX_BANGS);
  const puffGeometry = dustGeometry();
  // `transparent` although it is solid: then it uses the chevrons' program, which the
  // first picture of a level has built, and the first drive does not wait for one.
  const puffMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true });
  const puffs = pool('dust', puffGeometry, puffMaterial, MAX_DUST);
  const root = new Group();
  root.add(sparks, bangs, puffs);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const euler = new Euler();
  const at = new Vector3();
  const size = new Vector3();
  const colour = new Color();
  let particles = [];
  let marks = [];
  let clouds = [];
  let calm = false;

  /** Each puff drifts back and slows down, swells at once and then shrinks away. */
  function drawDust() {
    turn.setFromEuler(euler.set(FACING, 0, 0));
    clouds.forEach((p, i) => {
      const k = p.time / p.seconds;
      const drift = p.time * (1 - k * 0.5);
      at.set(p.x + p.vx * drift, 0.14 + p.time * 0.45, p.z + p.vz * drift);
      size.setScalar(p.size * (k < 0.3 ? 0.5 + (k / 0.3) * 0.5 : 1 - ((k - 0.3) / 0.7) ** 2));
      puffs.setMatrixAt(i, matrix.compose(at, turn, size));
    });
    puffs.count = clouds.length;
    puffs.visible = puffs.count > 0;
    puffs.instanceMatrix.needsUpdate = true;
  }

  function draw() {
    const shown = particles.filter((p) => p.time >= 0).slice(0, MAX_SPARKS);
    shown.forEach((p, i) => {
      const t = p.time;
      at.set(p.x + p.vx * t, p.y + p.vy * t - p.gravity * t * t * 0.5, p.z + p.vz * t);
      turn.setFromEuler(euler.set(t * p.spin, t * p.spin * 0.7, 0));
      size.setScalar(p.size * (1 - (t / p.seconds) ** 2));
      sparks.setMatrixAt(i, matrix.compose(at, turn, size));
      sparks.setColorAt(i, colour.set(p.colour));
    });
    sparks.count = shown.length;
    sparks.visible = shown.length > 0;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;

    marks.slice(0, MAX_BANGS).forEach((mark, i) => {
      const pop = calm ? 1 : Math.min(1, mark.time * 7) * (1 + 0.35 * Math.max(0, Math.sin(mark.time * 14)) * (mark.time < 0.25 ? 1 : 0));
      const fade = Math.min(1, (BANG_SECONDS - mark.time) * 6);
      at.set(mark.x, mark.y, mark.z);
      turn.setFromEuler(euler.set(-0.7, 0, 0));
      size.setScalar(Math.max(0.001, pop * fade) * 1.15);
      bangs.setMatrixAt(i, matrix.compose(at, turn, size));
    });
    bangs.count = Math.min(marks.length, MAX_BANGS);
    bangs.visible = bangs.count > 0;
    bangs.instanceMatrix.needsUpdate = true;
  }

  const spark = (p) => particles.push({ time: 0, seconds: 0.6, gravity: 6, spin: 9, size: 1, ...p });

  return {
    root,
    get busy() { return particles.length + marks.length + clouds.length > 0; },
    /** Dust kicked up at a point by a toy that drives towards `heading` (rotation.y). */
    dust({ x, z }, heading, count, speed) {
      if (calm) return;
      for (let i = 0; i < count; i++) {
        const angle = heading + Math.PI + (Math.random() - 0.5) * 1.9;
        clouds.push({
          x, z, time: 0, seconds: 0.42 + Math.random() * 0.22, size: 0.7 + Math.random() * 0.7,
          vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed,
        });
      }
      // The oldest make room: they are nearly gone.
      if (clouds.length > MAX_DUST) clouds.splice(0, clouds.length - MAX_DUST);
      drawDust();
    },
    /** A small fountain at a point. */
    burst({ x, y, z }, colours, count = 8, power = 1.2) {
      if (calm) return;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
        const speed = power * (0.5 + Math.random() * 0.7);
        spark({ x, y, z, vx: Math.cos(angle) * speed, vy: 1.4 + Math.random() * power, vz: Math.sin(angle) * speed, colour: colours[i % colours.length] });
      }
    },
    /** A row of sparks that hops from one point to another: "that one woke you". */
    trail(from, to, colours) {
      if (calm) return;
      const seconds = 0.45;
      for (let i = 0; i < 6; i++) {
        spark({
          x: from.x, y: from.y, z: from.z, time: -i * 0.035, seconds,
          vx: (to.x - from.x) / seconds, vz: (to.z - from.z) / seconds,
          vy: (to.y - from.y) / seconds + 2.2, gravity: 2 * 2.2 / seconds,
          colour: colours[i % colours.length], size: 1.25,
        });
      }
    },
    /** Pieces raining down over the whole mat. */
    confetti(cols, rows, count = MAX_SPARKS) {
      if (calm) return;
      for (let i = 0; i < count; i++) {
        spark({
          x: (Math.random() - 0.5) * (cols + 1), y: 2 + Math.random() * 2, z: (Math.random() - 0.5) * (rows + 1),
          vx: Math.random() - 0.5, vy: Math.random(), vz: Math.random() - 0.5,
          gravity: 1.8, time: -Math.random() * 0.8, seconds: 1.8, size: 1.3, colour: CONFETTI[i % CONFETTI.length],
        });
      }
    },
    /** A "!" that stands at a point for a moment. */
    bang({ x, y, z }) {
      marks.push({ x, y, z, time: 0 });
      draw();
    },
    setCalm(next) {
      calm = next;
      if (calm) {
        particles = [];
        clouds = [];
      }
      draw();
      drawDust();
    },
    update(dt) {
      if (clouds.length) {
        for (const cloud of clouds) cloud.time += dt;
        clouds = clouds.filter((cloud) => cloud.time < cloud.seconds);
        drawDust();
      }
      if (!particles.length && !marks.length) return;
      for (const p of particles) p.time += dt;
      for (const mark of marks) mark.time += dt;
      particles = particles.filter((p) => p.time < p.seconds);
      marks = marks.filter((mark) => mark.time < BANG_SECONDS);
      draw();
    },
    clear() {
      particles = [];
      marks = [];
      clouds = [];
      draw();
      drawDust();
    },
    dispose() {
      sparkGeometry.dispose();
      sparkMaterial.dispose();
      markGeometry.dispose();
      markMaterial.dispose();
      sparks.dispose();
      bangs.dispose();
      puffGeometry.dispose();
      puffMaterial.dispose();
      puffs.dispose();
    },
  };
}
