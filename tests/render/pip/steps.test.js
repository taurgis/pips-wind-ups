/** His paws on the floor (fox/steps.js), and the leap that goes on without stops (fox/poses.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSteps } from '../../../src/render/pip/fox/steps.js';
import { leaping, sitting, springing, standing } from '../../../src/render/pip/fox/poses.js';
import { PAWS } from '../../../src/render/pip/fox/sheet.js';

const DT = 1 / 60;
const place = (sheet) => Object.fromEntries(PAWS.map((name) => [name, ['x', 'y', 'z'].map((axis) => sheet[name + axis])]));

test('a paw stays where it stands while its spot moves a little, and then steps up and over to it', () => {
  const steps = createSteps();
  const s = { ...sitting() };
  const { fLx: x, fLy: y } = s;
  steps.update(s, DT, 0, false);
  const near = { ...sitting(), fLx: x + 0.008 };
  steps.update(near, DT, 0, false);
  assert.ok(Math.abs(near.fLx - x) < 1e-9);
  let top = 0;
  let last = null;
  for (let t = 0; t < 0.6; t += DT) {
    last = { ...sitting(), fLx: x + 0.06 };
    steps.update(last, DT, 0, false);
    top = Math.max(top, last.fLy - y);
  }
  assert.ok(top > 0.02, `lifted ${top}`);
  assert.ok(Math.abs(last.fLx - x - 0.06) < 1e-6 && Math.abs(last.fLy - y) < 0.002);
});

test('turning on the spot he steps round, the paws of a pair one after the other', () => {
  const steps = createSteps();
  let both = 0;
  let moved = 0;
  let before = null;
  for (let t = 0; t < 1.4; t += DT) {
    const s = { ...standing() };
    const turn = Math.min(1, t) * 0.8;
    steps.update(s, DT, turn, false);
    const up = PAWS.map((name) => s[`${name}y`] > standing()[`${name}y`] + 0.004);
    both += Number((up[0] && up[1]) || (up[2] && up[3]));
    moved += Number(up.some(Boolean));
    before = s;
  }
  assert.ok(moved > 10, 'he steps');
  assert.ok(both < moved * 0.3, `${both} of ${moved} pictures with a pair off the floor`);
  for (const name of PAWS) assert.ok(Math.abs(before[`${name}x`] - standing()[`${name}x`]) < 0.02, name);
});

test('in calm motion his paws are at once where they should be', () => {
  const steps = createSteps();
  steps.update({ ...sitting() }, DT, 0, false);
  const s = { ...standing() };
  steps.update(s, 0, 0, false);
  for (const name of PAWS) place(s)[name].forEach((v, i) => assert.ok(Math.abs(v - place(standing())[name][i]) < 1e-9));
});

test('a leap never stops between its pictures, and comes down on the front paws first', () => {
  for (const [name, leap] of /** @type {const} */ ([['joy', springing], ['far', leaping]])) {
    const speed = [];
    for (let k = 0.12; k < 0.88; k += 0.02) {
      const [a, b] = [leap(k), leap(k + 0.02)];
      speed.push([...PAWS.map((paw) => `${paw}z`), 'hy', 'py', 't5y'].reduce((all, key) => all + Math.abs(b[key] - a[key]), 0));
    }
    const mean = speed.reduce((all, v) => all + v, 0) / speed.length;
    assert.ok(Math.min(...speed) > mean * 0.18, `${name}: ${Math.min(...speed).toFixed(4)} of ${mean.toFixed(4)}`);
    const end = leap(0.96);
    assert.ok(Math.min(end.fLy, end.fRy) < Math.min(end.hLy, end.hRy), `${name}: front paws first`);
  }
});
