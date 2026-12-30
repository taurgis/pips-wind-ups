/** His wind-up key goes into his back, and through nothing else, whatever he does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { namesWith, pipGeometry } from 'pips-engine/fox/shape.js';
import { AT, KEY as EXTRAS, STEM } from '../../../src/render/pip/extras.js';
import { createPip } from '../../../src/render/pip/Pip.js';
import { partOnly } from 'pips-engine/testing/part.mjs';

const NAMES = namesWith(EXTRAS);
const geometry = pipGeometry('balanced', EXTRAS);
const { position, skinIndex, skinWeight } = geometry.attributes;
const index = geometry.index.array;
const KEY = NAMES.indexOf('key');
/** Which bone carries a point most. */
const carrier = (i) => {
  let best = 0;
  for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k;
  return NAMES[skinIndex.getComponent(i, best)];
};
const keyPoints = [...Array(position.count).keys()].filter((i) => skinIndex.getX(i) === KEY);

/** The closed shapes he is made of: points that share a place belong together. */
function shapes() {
  const owner = new Map();
  const find = (a) => {
    while (owner.get(a) !== a) {
      owner.set(a, owner.get(owner.get(a)));
      a = owner.get(a);
    }
    return a;
  };
  const places = new Map();
  const at = (i) => {
    const name = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 2e4)).join();
    if (!places.has(name)) {
      places.set(name, i);
      owner.set(i, i);
    }
    return places.get(name);
  };
  const faces = [];
  for (let f = 0; f < index.length; f += 3) {
    const face = [index[f], index[f + 1], index[f + 2]];
    if (skinIndex.getX(face[0]) === KEY) continue;
    const [a, b, c] = face.map(at);
    owner.set(find(b), find(a));
    owner.set(find(c), find(a));
    faces.push(face);
  }
  const all = new Map();
  for (const face of faces) {
    const root = find(at(face[0]));
    if (!all.has(root)) all.set(root, []);
    all.get(root).push(face);
  }
  return [...all.values()].map((list) => ({
    faces: list,
    part: carrier(list[0][0]),
    points: [...new Set(list.flat())],
  }));
}

const way = new Vector3(0.531, 0.713, 0.459).normalize();
const [e1, e2, p, q, s] = Array.from({ length: 5 }, () => new Vector3());
const turn = new Quaternion();
/** Whether a ray from `from` passes through the triangle. */
function crosses(from, a, b, c) {
  e1.subVectors(b, a);
  e2.subVectors(c, a);
  p.crossVectors(way, e2);
  const det = e1.dot(p);
  if (Math.abs(det) < 1e-12) return false;
  s.subVectors(from, a);
  const u = s.dot(p) / det;
  if (u < 0 || u > 1) return false;
  q.crossVectors(s, e1);
  const v = way.dot(q) / det;
  return v >= 0 && u + v <= 1 && e2.dot(q) / det > 0;
}

for (const side of [1, -1]) test(`the key goes through his head, ears, scarf and tail in no pose, and its bows stay outside him, side ${side}`, () => {
  const pip = createPip({ chin: 0.35, sits: true, side });
  const skin = pip.group.getObjectByName('pip');
  const parts = shapes();
  const posed = Array.from({ length: position.count }, () => new Vector3());
  // Where along the shaft each point of the key lies, as he is built: its top part is the bows.
  const root = new Vector3(...AT.map((v) => v * 2));
  const reach = (i) => new Vector3().fromBufferAttribute(position, i).distanceTo(root);
  const far = Math.max(...keyPoints.map(reach));
  const found = new Set();

  function look(when) {
    pip.group.updateMatrixWorld(true);
    for (let i = 0; i < position.count; i++) skin.applyBoneTransform(i, posed[i].fromBufferAttribute(position, i));
    // The key turns: where it is at every eighth of a turn.
    const spun = pip.bones.key.quaternion.clone();
    const swept = [];
    for (let n = 0; n < 8; n++) {
      // A turn on top of how it leans in this pose.
      pip.bones.key.quaternion.copy(spun).multiply(turn.setFromAxisAngle(STEM, (n * Math.PI) / 8));
      pip.bones.key.updateMatrixWorld(true);
      for (const k of keyPoints) swept.push({ k, point: skin.applyBoneTransform(k, new Vector3().fromBufferAttribute(position, k)) });
    }
    pip.bones.key.quaternion.copy(spun);
    for (const shape of parts) {
      const low = new Vector3(Infinity, Infinity, Infinity);
      const high = low.clone().negate();
      for (const i of shape.points) {
        low.min(posed[i]);
        high.max(posed[i]);
      }
      const body = shape.points.some((i) => carrier(i) === 'pelvis');
      for (const { k, point } of swept) {
        // The foot of the shaft is in his back, where it belongs.
        if (body && reach(k) < far * 0.55) continue;
        if (point.x < low.x || point.y < low.y || point.z < low.z || point.x > high.x || point.y > high.y || point.z > high.z) continue;
        let times = 0;
        for (const [a, b, c] of shape.faces) if (crosses(point, posed[a], posed[b], posed[c])) times++;
        if (times % 2) found.add(`${when}: ${shape.part}`);
      }
    }
  }

  // Every third picture, and in the quick check every twenty-fourth.
  const every = partOnly(import.meta.url) ? 24 : 3;
  let frame = 0;
  const step = (seconds, when) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      pip.update(1 / 30);
      if (frame++ % every === 0) look(when);
    }
  };
  step(6, 'sitting');
  for (const mood of ['talk', 'wave', 'oops', 'tired', 'shake', 'cheer']) {
    pip.setPose(mood);
    step(6, mood);
    pip.setPose(null);
    step(1, `after ${mood}`);
  }
  // The game ends a cheer after one pounce, and a tap on a toy ends it sooner: also then.
  for (const seconds of [0.3, 0.7, 1.1, 1.9]) {
    pip.setPose('cheer');
    step(seconds, `cheer of ${seconds} s`);
    pip.setPose('idle');
    step(1.5, `after a cheer of ${seconds} s`);
  }
  for (const at of [[-4, 0, 1], [3, 1, 1.6], [0, 3, 1]]) {
    pip.look(at);
    pip.setPose('point');
    step(4, 'point');
  }
  assert.deepEqual([...found], []);
  pip.dispose();
});
