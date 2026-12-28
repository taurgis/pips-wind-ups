/**
 * @file Sparks, the stars of a won level, the dust behind a driving toy, the "!"
 * above a toy that wakes up and the notes of the music box. Four instanced
 * meshes, whatever happens: the notes and the "!" share one, since a music box
 * wakes nobody. Nothing here is needed to follow the rules.
 */

import {
  BoxGeometry, BufferAttribute, CircleGeometry, Color, Euler, Group, InstancedMesh, Matrix4,
  MeshBasicMaterial, OctahedronGeometry, Quaternion, Vector3,
} from 'three';
import { createBurst } from 'pips-engine/feel/burst.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintAll } from '../engine/geo.js';
import { GOLD, INK } from '../toys/palette.js';

export const CONFETTI = [GOLD, '#2ec4b6', '#ff6f61', '#a98ae8', '#3a86ff'];
const MAX_SPARKS = 90;
/** How many places of a won level burst: the chest, and some of where the toys stood. */
const PLACES = 5;
const MAX_BANGS = 8;
const BANG_SECONDS = 0.9;
/** The colour of what the music box does, on the mat and in the air. */
const LULL = '#7449cf';
/** A note that stays behind a driving music box, */
const PUFF_NOTE = 0.7;
/** @internal */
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

/** A note: its head with a pale rim, a stem and a flag, as large as the "!". */
function noteGeometry() {
  const head = (radius, z, colour) => {
    const geometry = new CircleGeometry(radius, 10);
    geometry.deleteAttribute('uv');
    geometry.scale(1.2, 0.85, 1);
    geometry.translate(-0.06, 0.1, z);
    return paintAll(geometry, colour);
  };
  const stem = bar(0.055, 0.42, 0.3, 0, LULL);
  stem.translate(0.045, 0, 0);
  const flag = bar(0.17, 0.08, 0, 0, LULL);
  flag.rotateZ(-0.6);
  flag.translate(0.13, 0.46, 0);
  const parts = [head(0.15, 0, '#fffbf1'), head(0.11, 0.02, LULL), stem, flag];
  const merged = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)), false);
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

/** @param {import('three').Camera} camera whom the stars face */
export function createEffects(camera) {
  const sparkGeometry = new OctahedronGeometry(0.085);
  const sparkMaterial = new MeshBasicMaterial({ toneMapped: false });
  const sparks = pool('sparks', sparkGeometry, sparkMaterial, MAX_SPARKS);
  const markGeometry = bangGeometry();
  const tuneGeometry = noteGeometry();
  const markMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const bangs = pool('bangs', markGeometry, markMaterial, MAX_BANGS);
  const puffGeometry = dustGeometry();
  // `transparent` although it is solid: then it uses the chevrons' program, which the
  // first picture of a level has built, and the first drive does not wait for one.
  const puffMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true });
  const puffs = pool('dust', puffGeometry, puffMaterial, MAX_DUST);
  const root = new Group();
  root.add(sparks, bangs, puffs);
  const stars = createBurst({ parent: root, camera, shape: 'star', colours: CONFETTI, pull: 3, most: 160 });

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const euler = new Euler();
  const at = new Vector3();
  const size = new Vector3();
  const colour = new Color();
  // The colours are there from the start: a mesh that gets them later needs another program then.
  sparks.setColorAt(0, colour);
  let particles = [];
  let marks = [];
  let clouds = [];
  let calm = false;
  let clear = false; // "Extra clear": no stars

  /** Notes and "!" share their mesh, so the newer sort takes it over. */
  function mark(entry, note) {
    marks = marks.filter((other) => Boolean(other.note) === note);
    bangs.geometry = note ? tuneGeometry : markGeometry;
    marks.push({ time: 0, note, ...entry });
    draw();
  }

  /** A "!" stands where it is; a note floats from where it was born to where it goes. */
  function placeMark(m) {
    if (!m.note) {
      const pop = calm ? 1 : Math.min(1, m.time * 7) * (1 + 0.35 * Math.max(0, Math.sin(m.time * 14)) * (m.time < 0.25 ? 1 : 0));
      const fade = Math.min(1, (BANG_SECONDS - m.time) * 6);
      at.set(m.x, m.y, m.z);
      turn.setFromEuler(euler.set(-0.7, 0, 0));
      size.setScalar(Math.max(0.001, pop * fade) * 1.15);
      return;
    }
    const k = m.time / m.seconds;
    const sway = Math.sin(k * Math.PI * 3 + m.phase) * 0.09;
    at.set(m.x + (m.tx - m.x) * k + sway, m.y + (m.ty - m.y) * k + Math.sin(k * Math.PI) * m.lift, m.z + (m.tz - m.z) * k);
    turn.setFromEuler(euler.set(-0.7, 0, sway));
    size.setScalar(Math.max(0.001, Math.min(1, k * 8, (1 - k) * 5)) * m.size);
  }

  const lifeOf = (m) => (m.note ? m.seconds : BANG_SECONDS);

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

    marks.slice(0, MAX_BANGS).forEach((m, i) => {
      placeMark(m);
      bangs.setMatrixAt(i, matrix.compose(at, turn, size));
    });
    bangs.count = Math.min(marks.length, MAX_BANGS);
    bangs.visible = bangs.count > 0;
    bangs.instanceMatrix.needsUpdate = true;
  }

  const spark = (p) => particles.push({ time: 0, seconds: 0.6, gravity: 6, spin: 9, size: 1, ...p });

  /** The first place, and others spread evenly over the rest, a toy's height above the mat. */
  function burstAt([first, ...rest], how) {
    if (calm || clear) return;
    const step = Math.max(1, rest.length / (PLACES - 1));
    const picked = Array.from({ length: Math.min(rest.length, PLACES - 1) }, (_, i) => rest[Math.floor(i * step)]);
    stars.burst([first, ...picked].map(({ x, y = 0, z }) => /** @type {[number, number, number]} */ ([x, Math.max(y, 0.4), z])), how);
  }

  return {
    root,
    get busy() { return stars.active || particles.length + marks.length + clouds.length > 0; },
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
    /** Stars from where the last move ended, then from where the toys stood, one after another. */
    win(places) {
      burstAt(places, { count: 12, size: 0.3, speed: 3.2, late: 0.14, long: 1.2 });
    },
    /** More and larger ones on top, for what a child achieved. */
    winMore(places) {
      burstAt(places, { count: 14, size: 0.42, speed: 4.2, late: 0.14, long: 1.4 });
    },
    /** A "!" that stands at a point for a moment. */
    bang({ x, y, z }) {
      mark({ x, y, z }, false);
    },
    /**
     * A note of the music box: it drifts up where it is left, or with `to`
     * floats over to a toy. With calm motion only the one that goes to a toy
     * is shown, standing over it.
     */
    note({ x, y, z }, to, seconds = PUFF_NOTE) {
      if (calm) {
        if (to) mark({ x: to.x, y: to.y, z: to.z, tx: to.x, ty: to.y, tz: to.z, seconds, lift: 0, size: 1, phase: 0 }, true);
        return;
      }
      const end = to ?? { x: x + (Math.random() - 0.5) * 0.4, y: y + 0.55, z: z - 0.2 };
      mark({ x, y, z, tx: end.x, ty: end.y, tz: end.z, seconds, lift: to ? 0.45 : 0, size: to ? 1.15 : 0.8, phase: Math.random() * 6 }, true);
    },
    /** @param {boolean} on "Extra clear": a win without stars. */
    setExtraClear(on) {
      clear = on;
      if (on) stars.clear();
    },
    setCalm(next) {
      calm = next;
      if (calm) {
        particles = [];
        clouds = [];
        stars.clear();
      }
      draw();
      drawDust();
    },
    update(dt) {
      stars.update(dt);
      if (clouds.length) {
        for (const cloud of clouds) cloud.time += dt;
        clouds = clouds.filter((cloud) => cloud.time < cloud.seconds);
        drawDust();
      }
      if (!particles.length && !marks.length) return;
      for (const p of particles) p.time += dt;
      for (const m of marks) m.time += dt;
      particles = particles.filter((p) => p.time < p.seconds);
      marks = marks.filter((m) => m.time < lifeOf(m));
      draw();
    },
    clear() {
      particles = [];
      marks = [];
      clouds = [];
      stars.clear();
      draw();
      drawDust();
    },
    dispose() {
      stars.dispose();
      sparkGeometry.dispose();
      sparkMaterial.dispose();
      markGeometry.dispose();
      tuneGeometry.dispose();
      markMaterial.dispose();
      sparks.dispose();
      bangs.dispose();
      puffGeometry.dispose();
      puffMaterial.dispose();
      puffs.dispose();
    },
  };
}
