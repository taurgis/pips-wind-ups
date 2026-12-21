/**
 * @file Sparks, confetti and the "!" above a toy that wakes up. Two instanced
 * meshes, whatever happens. Nothing here is needed to follow the rules.
 */

import {
  BufferAttribute, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, OctahedronGeometry,
  Quaternion, BoxGeometry, Vector3, Euler,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK } from '../toys/palette.js';

export const CONFETTI = ['#ffc53d', '#2ec4b6', '#ff6f61', '#a98ae8', '#3a86ff'];
const MAX_SPARKS = 90;
const MAX_BANGS = 8;
const BANG_SECONDS = 0.9;

function bar(width, height, y, z, colour) {
  const geometry = new BoxGeometry(width, height, 0.04);
  geometry.deleteAttribute('uv');
  geometry.translate(0, y, z);
  const rgb = new Color(colour);
  const colours = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) rgb.toArray(colours, i);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

/** An exclamation mark with a dark rim, standing on y = 0. */
function bangGeometry() {
  const parts = [
    bar(0.24, 0.42, 0.37, 0, INK), bar(0.24, 0.22, 0.02, 0, INK),
    bar(0.13, 0.31, 0.37, 0.03, '#ffc53d'), bar(0.13, 0.11, 0.02, 0.03, '#ffc53d'),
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
  const root = new Group();
  root.add(sparks, bangs);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const euler = new Euler();
  const at = new Vector3();
  const size = new Vector3();
  const colour = new Color();
  let particles = [];
  let marks = [];
  let calm = false;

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
    get busy() { return particles.length + marks.length > 0; },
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
    confetti(cols, rows) {
      if (calm) return;
      for (let i = 0; i < MAX_SPARKS; i++) {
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
      if (calm) particles = [];
      draw();
    },
    update(dt) {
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
      draw();
    },
    dispose() {
      sparkGeometry.dispose();
      sparkMaterial.dispose();
      markGeometry.dispose();
      markMaterial.dispose();
      sparks.dispose();
      bangs.dispose();
    },
  };
}
