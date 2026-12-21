/**
 * @file STUB for package B1: toys are boxes with a nose that shows their direction.
 * B1 replaces this with a conductor plus files for camera, motion and effects.
 */

import {
  BoxGeometry, ConeGeometry, Group, Mesh, MeshLambertMaterial, Plane, Raycaster, Vector2, Vector3,
} from 'three';
import { fitCamera } from './fit.js';

const COLORS = { robot: 0x3a86ff, mouse: 0xff6f61, train: 0x7bc043 };
const TURN = { D: 0, R: Math.PI / 2, U: Math.PI, L: -Math.PI / 2 };
const STEP = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] };

/**
 * @param {import('../../contracts.js').Engine} engine
 * @returns {import('../../contracts.js').Board}
 */
export function createBoard(engine) {
  const root = new Group();
  engine.scene.add(root);
  let level = null;
  let toys = [];
  let tween = null;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let fitted = '';

  const at = (c, r) => new Vector3(c - (level.cols - 1) / 2, 0.3, r - (level.rows - 1) / 2);

  function home(i) {
    const toy = level.toys[i];
    const spot = at(...toy.at);
    if (toy.kind === 'train') {
      spot.x += STEP[toy.dir][0] / 2;
      spot.z += STEP[toy.dir][1] / 2;
    }
    return spot;
  }

  function buildToy(toy) {
    const long = toy.kind === 'train' ? 1.7 : 0.7;
    const material = new MeshLambertMaterial({ color: COLORS[toy.kind] ?? 0xffc53d });
    const body = new Mesh(new BoxGeometry(0.6, 0.5, long), material);
    const nose = new Mesh(new ConeGeometry(0.16, 0.25, 8), new MeshLambertMaterial({ color: 0xfffbf1 }));
    nose.rotation.x = Math.PI / 2;
    nose.position.z = long / 2 + 0.1;
    const chevron = new Mesh(new ConeGeometry(0.2, 0.3, 3), new MeshLambertMaterial({ color: 0xffc53d }));
    chevron.rotation.x = Math.PI / 2;
    chevron.position.set(0, -0.25, long / 2 + 0.35);
    const group = new Group();
    group.add(body, nose, chevron);
    group.rotation.y = TURN[toy.dir];
    return { group, chevron };
  }

  function clear() {
    root.traverse((child) => {
      child.geometry?.dispose();
      child.material?.dispose();
    });
    root.clear();
  }

  function stop() {
    const running = tween;
    tween = null;
    running?.done();
  }

  /** Move along `points` in `seconds`; resolves when done or cancelled. */
  function animate(object, points, seconds) {
    return new Promise((done) => {
      tween = { object, points, seconds, time: 0, done };
    });
  }

  function refit() {
    const key = `${engine.width}x${engine.height}:${Object.values(insets)}`;
    if (!level || key === fitted) return;
    fitted = key;
    fitCamera(engine, level, insets);
  }

  async function playDrive(step, onCue, chest) {
    for (const [n, driver] of step.drivers.entries()) {
      const { group } = toys[driver.toy];
      const points = [home(driver.toy), ...driver.path.map((p) => at(...p.cell))];
      const last = points[points.length - 1];
      const [dx, dz] = STEP[driver.exit];
      points.push(new Vector3(last.x + dx, last.y, last.z + dz));
      onCue?.('drive', { toy: driver.toy });
      await animate(group, points, 0.5);
      if (!group.parent) return;
      group.visible = false;
      onCue?.('chest', { step: chest + n, toy: driver.toy });
    }
  }

  return {
    load(next, position, room) {
      stop();
      clear();
      level = next;
      fitted = '';
      engine.setBackground(room.background);
      root.add(room.build(level.cols, level.rows, engine.preset));
      toys = level.toys.map((toy) => buildToy(toy));
      toys.forEach(({ group }, i) => {
        group.position.copy(home(i));
        group.visible = !((position.gone >> i) & 1);
        root.add(group);
      });
      refit();
    },
    async play(outcome, onCue) {
      stop();
      if (outcome.type === 'blocked') {
        const { group } = toys[outcome.toy];
        const start = home(outcome.toy);
        const [dx, dz] = STEP[level.toys[outcome.toy].dir];
        const reach = outcome.path.length + 0.15;
        onCue?.('bump', { toy: outcome.toy });
        await animate(group, [start, new Vector3(start.x + dx * reach, start.y, start.z + dz * reach), start], 0.35);
      } else if (outcome.type === 'drive') {
        let chest = 0;
        for (const step of outcome.steps) {
          if (step.kind !== 'drive') continue;
          await playDrive(step, onCue, chest);
          chest += step.drivers.length;
        }
      }
    },
    show(position, canGo) {
      stop();
      toys.forEach(({ group, chevron }, i) => {
        group.visible = !((position.gone >> i) & 1);
        group.position.copy(home(i));
        chevron.visible = canGo.includes(i);
      });
    },
    pick(x, y) {
      if (!level) return -1;
      const box = engine.canvas.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), engine.camera);
      const point = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -0.3), new Vector3());
      if (!point) return -1;
      let best = -1;
      let distance = 0.6;
      toys.forEach(({ group }, i) => {
        if (!group.visible) return;
        const half = level.toys[i].kind === 'train' ? 0.5 : 0;
        const [dx, dz] = STEP[level.toys[i].dir];
        for (const s of [-half, half]) {
          const d = Math.hypot(point.x - group.position.x - dx * s, point.z - group.position.z - dz * s);
          if (d <= distance) {
            best = i;
            distance = d;
          }
        }
      });
      return best;
    },
    screenOf(what) {
      const spot = typeof what === 'number' ? home(what) : new Vector3(what === 'pip' ? -1 : 0.8, 0, level.rows / 2 + 0.7);
      spot.project(engine.camera);
      const box = engine.canvas.getBoundingClientRect();
      return { x: box.left + ((spot.x + 1) / 2) * box.width, y: box.top + ((1 - spot.y) / 2) * box.height };
    },
    setCalm() {},
    setQuality(preset) {
      engine.setQuality(preset);
    },
    setInsets(next) {
      insets = next;
      refit();
    },
    portrait: () => null,
    update(dt) {
      refit();
      if (!tween) return;
      tween.time += dt;
      const part = Math.min(1, tween.time / tween.seconds) * (tween.points.length - 1);
      const index = Math.min(Math.floor(part), tween.points.length - 2);
      tween.object.position.lerpVectors(tween.points[index], tween.points[index + 1], part - index);
      if (tween.time >= tween.seconds) stop();
    },
    dispose() {
      stop();
      clear();
      engine.scene.remove(root);
    },
  };
}
