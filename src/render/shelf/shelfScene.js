/**
 * @file What the second canvas shows: the toys of the shelf, each in the place
 * that the page gives it, or Pip with a few toys on his rug for the start screen
 * (startLayout.js says where). Only Three.js objects, so tests can count them;
 * ShelfView.js draws them.
 *
 * One world unit is one CSS pixel. The camera looks down a little, and `place`
 * turns a point of the canvas into a point of the world.
 */

import { CircleGeometry, Group, Mesh, MeshBasicMaterial, OrthographicCamera, Scene } from 'three';
import { addLights } from '../engine/lights.js';
import { installToonShading } from '../engine/materials.js';
import { createPip } from '../pip/Pip.js';
import { KINDS } from '../toys/kinds.js';
import { INK } from '../toys/palette.js';
import { createToyBatch } from '../toys/ToyBatch.js';
import { PIP_SIZE, startLayout } from './startLayout.js';

installToonShading();

/** How far the camera looks down, in radians. */
const TILT = 0.33;
/** A toy on the shelf shows its face and a bit of its side. */
const TURN = 0.55;
const WIND_S = 0.55;
const DANCE_S = 1.7;
const JUMP_S = 1.3;
const RUG = '#f7b7a3';
const RUG_EDGE = '#fff1d6';
/** The width of the rug's edge, as a part of the rug. */
const EDGE = 0.07;
/** A finger finds a toy on the start screen in a square of at least this many pixels. */
const FINGER = 48;
/** Pip is on screen for this many steps before the toys are first built, which takes a moment. */
const PIP_FIRST = 3;
/** Pixels between the feet of a toy and the bottom of its box. */
const FOOT = 2;

export function createShelfScene() {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.position.set(0, Math.sin(TILT) * 2000, Math.cos(TILT) * 2000);
  camera.lookAt(0, 0, 0);
  addLights(scene);

  let width = 300;
  let height = 300;
  let mode = null;
  /** Asks the page where the toys stand. */
  let places = () => [];
  let batch = null;
  let shapes = [];
  let pip = null;
  let rug = null;
  /** The start screen: its toys, where a finger finds them, and their shades. */
  let front = [];
  let hits = [];
  let shades = null;
  let floor = 0;
  /** Steps still to wait before the toys of the start screen are built for the first time. */
  let wait = PIP_FIRST;
  let calm = false;
  let dirty = true;
  /** key of the toy -> seconds it has been dancing */
  const dancing = new Map();
  let jumping = 0;

  const view = {
    cos: Math.cos(TILT),
    /** The world point that shows at x, y of the canvas, at this depth. */
    place: (x, y, z = 0) => [x - width / 2, (height / 2 - y + z * Math.sin(TILT)) / Math.cos(TILT), z],
  };

  /** How large a toy of this kind may be in a box, and where its feet go. `drawn`: a batch that has its body. */
  function fitToy(kind, box, drawn) {
    const geometry = drawn ? bodyOf(drawn, kind) : batchGeometry(kind);
    const { min, max } = geometry.boundingBox;
    const [wide, deep, high] = [max.x - min.x, max.z - min.z, max.y];
    const across = wide * Math.cos(TURN) + deep * Math.sin(TURN);
    const depth = wide * Math.sin(TURN) + deep * Math.cos(TURN);
    const tall = high * view.cos + depth * Math.sin(TILT);
    const scale = Math.min((box.width * 0.9) / across, (box.height * 0.94) / tall);
    /** Where its feet show in the canvas. */
    const feet = box.y + box.height - FOOT - (depth / 2) * Math.sin(TILT) * scale;
    const [x, y] = view.place(box.x + box.width / 2, feet);
    return { x, y, z: 0, scale, turn: TURN, feet, across: across * scale };
  }

  /** The body of a kind as this batch draws it, after its first update. */
  function bodyOf(drawn, kind) {
    const { geometry } = /** @type {Mesh} */ (drawn.root.getObjectByName(KINDS[kind] ? kind : 'robot'));
    geometry.computeBoundingBox();
    return geometry;
  }

  const measured = new Map();
  /** The body of a kind, built once, to know how large it is. */
  function batchGeometry(kind) {
    const known = KINDS[kind] ? kind : 'robot';
    if (!measured.has(known)) {
      const probe = createToyBatch({ preset: 'saver', capacity: 1 });
      probe.setToys([{ kind: known }]);
      probe.update(0);
      const body = /** @type {Mesh} */ (probe.root.getObjectByName(known));
      body.geometry.computeBoundingBox();
      measured.set(known, { boundingBox: body.geometry.boundingBox.clone() });
      probe.dispose();
    }
    return measured.get(known);
  }

  function clearShelf() {
    batch?.dispose();
    if (batch) scene.remove(batch.root);
    batch = null;
    shapes = [];
    hits = [];
    if (shades) {
      scene.remove(shades.group);
      shades.geometry.dispose();
      shades.material.dispose();
    }
    shades = null;
  }

  function clearPip() {
    if (!pip) return;
    scene.remove(pip.group, rug);
    pip.dispose();
    rug.geometry.dispose();
    for (const disc of [rug, ...rug.children]) disc.material.dispose();
    pip = null;
    rug = null;
    jumping = 0;
  }

  function addPip() {
    if (pip) return;
    // Nothing else casts or competes here, so he can be his roundest.
    pip = createPip({ preset: 'high' });
    pip.setCalm(calm);
    const disc = new CircleGeometry(1, 48).rotateX(-Math.PI / 2);
    // The edge lies under the middle, half a pixel lower: closer and the two flicker.
    rug = new Mesh(disc, new MeshBasicMaterial({ color: RUG_EDGE, toneMapped: false }));
    const middle = new Mesh(disc, new MeshBasicMaterial({ color: RUG, toneMapped: false }));
    middle.scale.set(1 - EDGE, 1, 1 - EDGE);
    middle.position.y = 0.5;
    rug.add(middle);
    scene.add(rug, pip.group);
  }

  /** Pip with his feet at this point of the canvas, `unit` pixels to one of his. */
  function standPip(x, feet, unit) {
    const at = view.place(x, feet);
    pip.group.position.set(...at);
    pip.group.scale.setScalar(unit);
    pip.group.rotation.y = 0.25;
    return at;
  }

  /** Pip on his round rug in a box. */
  function placePip(box) {
    const scale = Math.min(box.width / PIP_SIZE.width, box.height / PIP_SIZE.height);
    // Under his feet there is room for the rug, which reaches 0.8 x sin(TILT) = 0.26.
    const feet = box.y + (box.height + scale * PIP_SIZE.height) / 2 - scale * 0.28;
    rug.position.set(...standPip(box.x + box.width / 2, feet, scale));
    // Not in height: the edge stays just under the middle.
    rug.scale.set(scale * 0.8, 1, scale * 0.8);
  }

  /** Where a point of the canvas lies on the floor that Pip stands on. */
  const onFloor = (x, y, feet) => [x - width / 2, (height / 2 - feet) / view.cos, (y - feet) / Math.sin(TILT)];

  /** The start screen: Pip, the rug under all of them, and then the toys on it. */
  function placeStart() {
    const layout = startLayout(width, height);
    floor = layout.floor;
    addPip();
    standPip(layout.middle, layout.feet, layout.unit);
    // A pixel below the floor, so that nothing on it is cut into; the point it is aimed at is as much higher.
    const [rx, ry, rz] = onFloor(layout.rug.x, layout.rug.y - view.cos, layout.feet);
    rug.position.set(rx, ry - 1, rz);
    rug.scale.set(layout.rug.rx, 1, layout.rug.ry / Math.sin(TILT));

    clearShelf();
    if (!wait) standToys(layout);
  }

  /** @param {ReturnType<typeof startLayout>} layout */
  function standToys(layout) {
    if (!front.length) return;
    const shown = front.slice(0, layout.toys.length);
    batch = createToyBatch({ preset: 'balanced', capacity: shown.length });
    shades = {
      group: new Group(),
      geometry: new CircleGeometry(1, 24).rotateX(-Math.PI / 2),
      material: new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false }),
    };
    const toys = batch.setToys(shown.map(({ kind, color, finish }) => ({ kind, color, finish })));
    // Draws nothing yet: it makes the bodies, which the sizes come from.
    batch.update(0);
    shapes = toys.map((toy, i) => {
      const { box, face } = layout.toys[i];
      const fit = fitToy(shown[i].kind, box, batch);
      const [x, y, z] = onFloor(box.x + box.width / 2, fit.feet, layout.feet);
      const rest = { key: shown[i].key, x, y, z, scale: fit.scale, turn: face * TURN };
      Object.assign(toy, { x, y, z, scale: fit.scale, turn: rest.turn });

      const shade = new Mesh(shades.geometry, shades.material);
      shade.position.set(x, y - 0.5, z);
      shade.scale.set(fit.across * 0.55, 1, fit.across * 0.4);
      shades.group.add(shade);

      const wide = Math.max(FINGER, box.width);
      const high = Math.max(FINGER, box.height);
      hits.push({
        key: rest.key, feet: fit.feet,
        box: { x: box.x + (box.width - wide) / 2, y: box.y + box.height - high, width: wide, height: high },
      });
      return rest;
    });
    // The nearest is asked first.
    hits.sort((a, b) => b.feet - a.feet);
    batch.update(0);
    scene.add(shades.group, batch.root);
  }

  function placeShelf() {
    clearShelf();
    const spots = places();
    const toys = spots.filter((spot) => !spot.pip);
    const seat = spots.find((spot) => spot.pip);
    if (seat) {
      addPip();
      placePip(seat.box);
    } else clearPip();

    batch = createToyBatch({ preset: 'saver', capacity: Math.max(1, toys.length) });
    shapes = batch.setToys(toys.map(({ kind, color, finish }) => ({ kind, color, finish }))).map((toy, i) => {
      const { x, y, z, scale, turn } = fitToy(toys[i].kind, toys[i].box);
      Object.assign(toy, { x, y, z, scale, turn });
      return { key: toys[i].key, x, y, z, scale, turn };
    });
    batch.update(0);
    scene.add(batch.root);
  }

  function apply() {
    if (mode === 'shelf') placeShelf();
    else if (mode === 'pip') placeStart();
    dirty = true;
  }

  /** One step of one dancing toy; true when it is done. */
  function dance(toy, rest, time) {
    const k = Math.min(1, Math.max(0, (time - WIND_S) / (DANCE_S - WIND_S)));
    const done = time >= DANCE_S;
    const moves = !calm && !done;
    toy.keyTurn = done ? 0 : time * (time < WIND_S ? 14 : 6);
    toy.squash = moves && time < WIND_S ? 0.1 * Math.sin((time / WIND_S) * Math.PI) : 0;
    toy.y = rest.y + (moves ? Math.abs(Math.sin(k * Math.PI * 2)) * 0.22 * rest.scale : 0);
    toy.turn = rest.turn + (moves ? Math.sin(k * Math.PI * 4) * 0.55 : 0);
    toy.roll = moves ? Math.sin(k * Math.PI * 6) * 0.12 : 0;
    toy.eyesOpen = done || time < WIND_S;
    return done;
  }

  return {
    scene,
    camera,
    /** Pip jumps or a toy dances: more than breathing, so every frame is drawn. */
    get lively() { return jumping > 0 || dancing.size > 0; },
    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      Object.assign(camera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
      camera.updateProjectionMatrix();
      apply();
    },
    /** @param {() => import('../../contracts.js').ShelfSpot[]} next */
    show(next) {
      mode = 'shelf';
      places = next;
      dancing.clear();
      apply();
    },
    /** @param {import('../../contracts.js').FrontToy[]} [toys] */
    showPip(toys = []) {
      clearShelf();
      dancing.clear();
      mode = 'pip';
      front = toys;
      addPip();
      apply();
    },
    /** Where the floor meets the wall behind Pip on the start screen. */
    get floor() { return floor; },
    /** The toy of the start screen at this point of the canvas. */
    pick(x, y) {
      if (mode !== 'pip') return null;
      return hits.find(({ box }) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height)?.key ?? null;
    },
    /** A toy winds up and dances; on the start screen Pip jumps, and with calm motion nothing moves there. */
    dance(key) {
      if (mode === 'pip' && calm) return;
      if (shapes.some((shape) => shape.key === key)) {
        if (!dancing.has(key)) dancing.set(key, 0);
      } else if (mode === 'pip') {
        jumping = JUMP_S;
        pip.setPose('jump');
      }
    },
    setCalm(next) {
      calm = Boolean(next);
      pip?.setCalm(calm);
      dirty = true;
    },
    /** @returns {boolean} whether the picture changed */
    update(dt) {
      if (mode === 'pip' && wait && front.length && dt > 0 && --wait === 0) {
        placeStart();
        dirty = true;
      }
      if (pip && !calm) {
        if (jumping > 0) {
          jumping -= dt;
          if (jumping <= 0) pip.setPose('idle');
        }
        pip.update(dt);
        dirty = true;
      }
      if (batch && dancing.size) {
        for (const [key, before] of dancing) {
          const i = shapes.findIndex((shape) => shape.key === key);
          const time = before + dt;
          if (dance(batch.toys[i], shapes[i], time)) dancing.delete(key);
          else dancing.set(key, time);
        }
        batch.update(0);
        dirty = true;
      }
      const changed = dirty;
      dirty = false;
      return changed;
    },
    dispose() {
      clearShelf();
      clearPip();
    },
  };
}
