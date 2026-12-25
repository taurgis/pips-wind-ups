/**
 * @file Makes Pip's skin from its soft shapes and writes it to
 * src/render/pip/fox/data.js, in three sizes: `npm run pip`. The game only reads
 * the numbers; nothing of this runs on a device.
 */

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { BONES, HEAD_CENTRE, HEAD_SCALE } from '../../src/render/pip/fox/rig.js';
import { surface } from './field.mjs';
import { muzzle, MUZZLE_BOX, muzzleColour } from './muzzle.mjs';
import { simplify } from './simplify.mjs';
import { BOX, carriers, colour, inked, ramp, skin } from './shapes.mjs';

/** Triangles of his skin and of his muzzle, per quality. */
export const SIZES = { high: [3000, 260], balanced: [1520, 150], saver: [700, 70] };
/** What the numbers are made from. */
export const SOURCES = ['build.mjs', 'field.mjs', 'muzzle.mjs', 'shapes.mjs', 'simplify.mjs', '../../src/render/pip/fox/rig.js'];
export const stamp = () => SOURCES.reduce((hash, name) => hash.update(readFileSync(new URL(name, import.meta.url))), createHash('sha256'))
  .digest('hex').slice(0, 16);

/** Positions are whole numbers of this. */
export const STEP = 1 / 20000;

/** Carried bones per point, smoothed over the fine mesh so that a joint bends softly. */
function smoothed(mesh) {
  const near = mesh.points.map(() => new Set());
  for (const face of mesh.faces) for (const a of face) for (const b of face) if (a !== b) near[a].add(b);
  let table = mesh.points.map((p) => carriers(p).bones);
  for (let pass = 0; pass < 26; pass++) {
    table = table.map((own, i) => {
      const w = new Map();
      for (const [bone, x] of own) w.set(bone, x * 0.4);
      for (const n of near[i]) for (const [bone, x] of table[n]) w.set(bone, (w.get(bone) ?? 0) + (x * 0.6) / near[i].size);
      return w;
    });
  }
  // Down the middle of his underside the skin goes with his hips and not with his legs, which
  // would draw it out between them as they swing.
  const pelvis = BONES.findIndex(([name]) => name === 'pelvis');
  table.forEach((w, i) => {
    const [x, y, z] = mesh.points[i];
    const k = ramp(0.055, 0.02, Math.abs(x)) * ramp(0.15, 0.2, y) * ramp(-0.1, -0.16, z) * ramp(-0.36, -0.3, z);
    for (const [bone, share] of [...w]) {
      if (!/^(thigh|shank|foot|toes)/.test(BONES[bone][0])) continue;
      w.set(bone, share * (1 - k));
      w.set(pelvis, (w.get(pelvis) ?? 0) + share * k);
    }
  });
  return table;
}

function pack({ points, faces, weights }, paint, ink) {
  const n = points.length;
  const position = new Int16Array(n * 3);
  const colours = new Uint8Array(n * 3);
  const bone = new Uint8Array(n * 4);
  const weight = new Uint8Array(n * 4);
  const line = new Uint8Array(n);
  points.forEach((p, i) => {
    p.forEach((v, a) => { position[i * 3 + a] = Math.round(v / STEP); });
    paint(p).forEach((v, a) => { colours[i * 3 + a] = Math.round(v * 255); });
    const top = [...weights[i]].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((a, b) => a + b[1], 0);
    let left = 255;
    top.forEach(([b, w], k) => {
      const share = k === top.length - 1 ? left : Math.min(left, Math.round((w / sum) * 255));
      bone[i * 4 + k] = b;
      weight[i * 4 + k] = share;
      left -= share;
    });
    line[i] = ink(p, weights[i]) ? 1 : 0;
  });
  const index = Uint16Array.from(faces.flat());
  const base64 = (list) => Buffer.from(list.buffer, list.byteOffset, list.byteLength).toString('base64');
  return { position: base64(position), colour: base64(colours), bone: base64(bone), weight: base64(weight), ink: base64(line), index: base64(index) };
}

export function build() {
  const body = surface(skin, BOX[0], BOX[1], 0.0095);
  body.weights = smoothed(body);
  const nose = surface(muzzle, MUZZLE_BOX[0], MUZZLE_BOX[1], 0.0065);
  nose.weights = nose.points.map(() => new Map([[0, 1]]));
  // In the head's own numbers, as the head is put on his neck.
  const place = (p) => p.map((v, a) => (v - HEAD_CENTRE[a]) * HEAD_SCALE);
  const sizes = {};
  for (const [name, [most, noseMost]] of Object.entries(SIZES)) {
    const reduce = (mesh, paint, count) => simplify({
      points: mesh.points.map((p) => [...p]), faces: mesh.faces.map((f) => [...f]),
      colours: mesh.points.map(paint), weights: mesh.weights,
    }, count);
    const small = reduce(body, colour, most);
    const little = reduce(nose, muzzleColour, noseMost);
    const painted = little.points.map(muzzleColour);
    const moved = { points: little.points.map(place), faces: little.faces, weights: little.weights };
    let i = 0;
    const { position, colour: hue, index } = pack(moved, () => painted[i++], () => true);
    // The muzzle goes with his head: it needs no bones of its own.
    sizes[name] = { body: pack(small, colour, inked), muzzle: { position, colour: hue, index } };
  }
  return sizes;
}

export function text(sizes) {
  const lines = Object.entries(sizes).map(([name, parts]) => `  ${name}: {\n${Object.entries(parts)
    .map(([part, fields]) => `    ${part}: {\n${Object.entries(fields).map(([key, value]) => `      ${key}: '${value}',`).join('\n')}\n    },`)
    .join('\n')}\n  },`);
  return `/**
 * @file Pip's skin as numbers, made by tools/pip-fox/build.mjs from the soft
 * shapes there: do not edit by hand, run \`npm run pip\`.
 */

/** What these numbers were made from. @internal */
export const STAMP = '${stamp()}';
export const STEP = ${STEP};

export const SIZES = Object.freeze({
${lines.join('\n')}
});
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const from = Date.now();
  writeFileSync(new URL('../../src/render/pip/fox/data.js', import.meta.url), text(build()));
  console.log(`data.js written in ${((Date.now() - from) / 1000).toFixed(1)} s`);
}
