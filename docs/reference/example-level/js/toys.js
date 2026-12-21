// Procedural soft-toy models in the Pocket Forts style: smooth blobs, vertex
// colour, toon light and a teal ink outline. Every toy faces +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, ring, detailFor, paint, smooth } from './geo.js';
import { createOutlineMaterial } from './materials.js';

const D = detailFor('high');
export const INK = '#173f45';
const WHITE = '#ffffff';
const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
const ink = createOutlineMaterial({ thickness: 0.022 });

const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const tint = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(WHITE), k).getHexString();
const soft = (hex) => ({ dark: shade(hex, 0.72), light: tint(hex, 0.12) });

function box(w, h, d, radius, c, color, rot = null) {
  const g = new RoundedBoxGeometry(w, h, d, 3, radius);
  if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  g.translate(...c);
  return paint(smooth(g), color);
}

function cyl(r, len, c, color, axis = 'y', sides = 18) {
  const g = new THREE.CylinderGeometry(r, r, len, sides, 1);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(...c);
  // Keep the flat caps crisp: toy wheels and boilers, not beans.
  g.deleteAttribute('uv');
  return paint(g, color);
}

export function mesh(geos, { outline = true } = {}) {
  const list = geos.map((g) => (g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()])));
  for (const g of list) for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n);
  const geometry = mergeGeometries(list, false);
  const m = new THREE.Mesh(geometry, bodyMat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline) m.add(new THREE.Mesh(geometry, ink));
  return m;
}

/** Eyes on a face plate that looks up and forward, so they read from above. */
function face(at, { spread = 0.12, size = 0.062, tilt = -0.75 } = {}) {
  const open = [], shut = [];
  for (const s of [-1, 1]) {
    open.push(blob({ c: [s * spread, 0, 0.01], r: [size * 1.25, size * 1.4, 0.03], seg: D.mid }, WHITE));
    open.push(blob({ c: [s * spread * 0.95, -0.004, 0.034], r: [size * 0.78, size * 0.95, 0.024], seg: D.mid }, INK));
    open.push(blob({ c: [s * spread * 0.95 + 0.02, size * 0.42, 0.058], r: [0.017, 0.019, 0.008], seg: D.tiny }, WHITE));
    shut.push(ring({ c: [s * spread, 0.012, 0.03], radius: size * 0.95, tube: 0.014, seg: [6, 24], color: INK }));
  }
  // Keep only the lower half of each ring: a sleepy closed lid.
  for (const g of shut) cutAbove(g, 0.012);
  const blush = [-1, 1].map((s) => blob({ c: [s * (spread + size * 1.3), -size * 1.25, -0.005], r: [0.038, 0.024, 0.016], seg: D.tiny }, '#ff9f93'));
  const group = new THREE.Group();
  const openMesh = mesh(open, { outline: false });
  const shutMesh = mesh(shut, { outline: false });
  shutMesh.visible = false;
  group.add(openMesh, shutMesh, mesh(blush, { outline: false }));
  group.position.set(...at);
  group.rotation.x = tilt;
  return { group, open: openMesh, shut: shutMesh };
}

function cutAbove(g, y) {
  const pos = g.attributes.position;
  const keep = [];
  const idx = g.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    if ([0, 1, 2].every((k) => pos.getY(idx[i + k]) <= y + 0.004)) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
}

/** The wind-up key: a brass butterfly on a stem, flat enough to read from above. */
export function windKey(scale = 1) {
  const gold = { dark: '#d8930f', light: '#ffd65c' };
  const stem = mesh([cyl(0.035, 0.18, [0, 0.07, 0], gold)]);
  const wings = mesh([
    ...[-1, 1].map((s) => ring({ c: [s * 0.105, 0.17, 0], radius: 0.072, tube: 0.034, rot: [Math.PI / 2, 0, 0], seg: [8, 20], color: gold })),
    blob({ c: [0, 0.17, 0], r: [0.055, 0.05, 0.055], seg: D.mid }, gold),
  ]);
  const group = new THREE.Group();
  group.add(stem, wings);
  group.scale.setScalar(scale);
  return { group, wings };
}

const ROBOT_COLORS = ['#3a86ff', '#ff6f61', '#2ec4b6', '#b79ced'];
function robot(color) {
  const c = ROBOT_COLORS[color];
  const body = mesh([
    ...[-1, 1].map((s) => box(0.2, 0.14, 0.34, 0.06, [s * 0.15, 0.08, 0.1], soft('#3f5c70'))), // feet point forward
    box(0.52, 0.32, 0.42, 0.11, [0, 0.29, -0.02], soft(c)),
    ...[-1, 1].map((s) => blob({ c: [s * 0.32, 0.28, 0.08], r: [0.075, 0.075, 0.15], seg: D.mid }, soft(tint(c, 0.25)))),
    box(0.6, 0.34, 0.48, 0.15, [0, 0.58, 0.04], soft(tint(c, 0.12)), [-0.25, 0, 0]),
    ...[-1, 1].map((s) => cyl(0.07, 0.07, [s * 0.32, 0.58, 0.04], soft('#ffc53d'), 'x')),
    cyl(0.018, 0.14, [0, 0.79, -0.08], soft('#3f5c70')),
    blob({ c: [0, 0.87, -0.08], r: [0.055, 0.055, 0.055], seg: D.mid }, soft('#ff6f61')),
  ]);
  const eyes = face([0, 0.755, 0.17], { spread: 0.125, size: 0.068, tilt: -1.2 });
  const key = windKey(0.95);
  key.group.position.set(0, 0.4, -0.26);
  key.group.rotation.x = -0.45;
  return { parts: [body], eyes, key, capAt: [-0.04, 0.73, -0.12] };
}

const MOUSE_COLORS = ['#b9b3c9', '#f2b95f', '#9fc3d8'];
function mouse(color) {
  const c = MOUSE_COLORS[color];
  const body = mesh([
    // round rump, pointed snout: the shape itself is the arrow
    blob({ c: [0, 0.27, -0.06], r: [0.29, 0.25, 0.33], seg: D.big }, soft(c)),
    blob({ c: [0, 0.31, 0.22], r: [0.2, 0.17, 0.22], seg: D.big, shape: (v, u) => { const k = Math.max(0, u.z); v.x *= 1 - 0.6 * k; v.y *= 1 - 0.55 * k; } }, soft(tint(c, 0.3))),
    blob({ c: [0, 0.31, 0.44], r: [0.062, 0.055, 0.05], seg: D.mid }, soft('#ff7f8f')),
    ...[-1, 1].flatMap((s) => [
      blob({ c: [s * 0.24, 0.55, -0.01], r: [0.15, 0.15, 0.055], seg: D.big, rot: [-0.5, s * 0.25, 0] }, soft(c)),
      blob({ c: [s * 0.24, 0.57, 0.03], r: [0.095, 0.095, 0.03], seg: D.mid, rot: [-0.5, s * 0.25, 0] }, soft('#ffb4bd')),
      blob({ c: [s * 0.19, 0.07, 0.17], r: [0.075, 0.05, 0.11], seg: D.small }, soft('#ffb4bd')),
      blob({ c: [s * 0.23, 0.07, -0.19], r: [0.085, 0.055, 0.12], seg: D.small }, soft('#ffb4bd')),
    ]),
    ...[0, 1, 2, 3].map((i) => blob({ c: [Math.sin(i * 1.25) * 0.09, 0.13, -0.36 - i * 0.035], r: [0.04, 0.04, 0.05], seg: D.small }, soft('#ffb4bd'))),
  ]);
  const eyes = face([0, 0.5, 0.17], { spread: 0.092, size: 0.052, tilt: -0.95 });
  const key = windKey(0.85);
  key.group.position.set(0, 0.42, -0.21);
  key.group.rotation.x = -0.3;
  return { parts: [body], eyes, key, capAt: [0, 0.49, -0.1] };
}

const TRAIN_COLORS = ['#ff6f61', '#3a86ff', '#ffc53d', '#57b868'];
function train(color) {
  const c = TRAIN_COLORS[color];
  const dark = soft('#3f5c70');
  const wheels = [-0.6, -0.2, 0.22, 0.6].flatMap((z) => [-1, 1].flatMap((s) => [
    cyl(0.14, 0.11, [s * 0.3, 0.14, z], dark, 'x'),
    cyl(0.055, 0.13, [s * 0.3, 0.14, z], soft('#ffe9b0'), 'x'),
  ]));
  const body = mesh([
    ...wheels,
    box(0.56, 0.13, 1.64, 0.05, [0, 0.23, 0], dark),
    cyl(0.25, 0.96, [0, 0.49, 0.24], soft(c), 'z', 24),
    blob({ c: [0, 0.57, 0.6], r: [0.28, 0.23, 0.22], seg: D.big }, soft('#ffe9d2')),
    box(0.6, 0.36, 0.5, 0.11, [0, 0.46, -0.52], soft(c)),
    box(0.5, 0.08, 0.4, 0.035, [0, 0.66, -0.52], soft(shade(c, 0.78))),
    ...[-1, 1].map((s) => box(0.03, 0.15, 0.24, 0.012, [s * 0.3, 0.48, -0.5], soft('#cdefff'))),
    cyl(0.08, 0.2, [0, 0.79, 0.27], dark),
    cyl(0.115, 0.06, [0, 0.9, 0.27], soft('#ffc53d')),
    blob({ c: [0, 0.73, -0.06], r: [0.11, 0.085, 0.11], seg: D.mid }, soft('#ffc53d')),
    box(0.54, 0.1, 0.12, 0.04, [0, 0.2, 0.84], soft('#ffc53d')),
  ]);
  const eyes = face([0, 0.77, 0.66], { spread: 0.11, size: 0.062, tilt: -1.15 });
  const key = windKey(1.15);
  key.group.position.set(0, 0.66, -0.55);
  return { parts: [body], eyes, key, capAt: [0, 0.74, 0.3] };
}

function nightcap() {
  const g = new THREE.Group();
  const cone = new THREE.ConeGeometry(0.19, 0.42, 20, 6);
  cone.translate(0, 0.21, 0);
  const pos = cone.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = Math.max(0, pos.getY(i)) / 0.42;
    pos.setX(i, pos.getX(i) + 0.3 * k * k);
    pos.setY(i, pos.getY(i) - 0.16 * k * k * k);
  }
  g.add(mesh([
    paint(smooth(cone), soft('#8f6fe0')),
    ring({ c: [0, 0.02, 0], radius: 0.18, tube: 0.045, rot: [Math.PI / 2, 0, 0], seg: [8, 24], color: soft('#fff6de') }),
    blob({ c: [0.31, 0.25, 0], r: [0.075, 0.075, 0.075], seg: D.mid }, soft('#fff6de')),
  ]));
  return g;
}

let zTexture = null;
function zSprite() {
  if (!zTexture) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const x = cv.getContext('2d');
    x.font = '900 46px system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 10;
    x.strokeStyle = '#1c2b4a';
    x.lineJoin = 'round';
    x.strokeText('z', 32, 32);
    x.fillStyle = '#ffffff';
    x.fillText('z', 32, 32);
    zTexture = new THREE.CanvasTexture(cv);
    zTexture.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: zTexture, depthTest: false, transparent: true }));
}

const BUILDERS = { robot, mouse, train };

/** A complete toy with a sleeping and an awake look. */
export function makeToy(def) {
  const built = BUILDERS[def.kind](def.color);
  const root = new THREE.Group(); // position on the mat
  const model = new THREE.Group(); // bounce and squash
  root.add(model);
  model.add(...built.parts, built.eyes.group, built.key.group);
  const toy = { root, model, key: built.key, eyes: built.eyes, cap: null, zs: [], cushion: null, asleep: false };
  if (def.asleep) {
    toy.cap = nightcap();
    toy.cap.position.set(...built.capAt);
    toy.cap.scale.setScalar(0.78);
    toy.cap.rotation.x = -0.55;
    toy.capHome = toy.cap.position.clone();
    model.add(toy.cap);
    toy.cushion = mesh([box(0.9, 0.1, 0.9, 0.05, [0, 0.03, 0], soft('#cdbdf2'))]);
    root.add(toy.cushion);
    for (let i = 0; i < 3; i++) {
      const z = zSprite();
      toy.zs.push(z);
      root.add(z);
    }
  }
  toy.setAsleep = (asleep) => {
    toy.asleep = asleep;
    toy.eyes.open.visible = !asleep;
    toy.eyes.shut.visible = asleep;
    for (const z of toy.zs) z.visible = asleep;
    if (toy.cap) {
      toy.cap.visible = asleep;
      toy.cap.position.copy(toy.capHome);
      toy.cap.rotation.set(-0.55, 0, 0);
    }
  };
  toy.setAsleep(def.asleep);
  return toy;
}

export { box, cyl, soft, bodyMat };
