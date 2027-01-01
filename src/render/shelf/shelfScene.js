/**
 * @file What the second canvas shows: the toys of the shelf, each in the place
 * that the page gives it, or Pip with a few toys on his rug for the start screen
 * (startLayout.js says where). Only Three.js objects, so tests can count them;
 * ShelfView.js draws them.
 *
 * One world unit is one CSS pixel. The camera looks down a little, and `place`
 * turns a point of the canvas into a point of the world.
 */

import { CircleGeometry, Mesh, MeshBasicMaterial, OrthographicCamera, Scene } from 'three';
import { addLights } from '../engine/lights.js';
import { actorInk, installFreshShade, installToonShading, sceneInk } from '../engine/materials.js';
import { createPip } from '../pip/Pip.js';
import { KINDS } from '../toys/kinds.js';
import { createToyBatch } from '../toys/ToyBatch.js';
import { fitBody, TILT, SHELF_TURN } from './fit.js';
import { PIP_SIZE, startLayout } from './startLayout.js';
import { createShades } from './shades.js';
import { CHEER_S } from '../scene/companion.js';
import { createStartRoom } from './startRoom.js';
import { createStartToys } from './startToys.js';

installToonShading();
// The start screen draws before there is a board, so it asks for the fresh shade and the
// lines in the hue of their figure itself (engine `createEngine({ fresh: true })`).
installFreshShade();
for (const line of [actorInk, sceneInk]) line.uniforms.uOwn.value = 1;

const WIND_S = 0.55;
const DANCE_S = 1.7;
const RUG = '#f7b7a3';
const RUG_EDGE = '#fff1d6';
/** The width of the rug's edge, as a part of the rug. */
const EDGE = 0.07;

export function createShelfScene() {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.position.set(0, Math.sin(TILT) * 2000, Math.cos(TILT) * 2000);
  camera.lookAt(0, 0, 0);
  addLights(scene);

  const room = createStartRoom();
  /** Pip's own part of the canvas, when the canvas is the whole screen. */
  let own = null;
  const shades = createShades();

  let width = 300;
  let height = 300;
  let mode = null;
  /** Asks the page where the toys stand. */
  let places = () => [];
  let batch = null;
  let shapes = [];
  let pip = null;
  let rug = null;
  /** The start screen: its toys, and where its wall meets the floor. */
  const corner = createStartToys(scene, camera, shades);
  let front = [];
  let floor = 0;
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

  /** How large a toy of this kind may be in a box, and where its feet go. */
  function fitToy(kind, box) {
    const { scale, feet } = fitBody(batchGeometry(kind), box);
    const [x, y] = view.place(box.x + box.width / 2, feet);
    return { x, y, z: 0, scale, turn: SHELF_TURN };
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
    corner.clear();
  }

  function clearPip() {
    if (!pip) return;
    scene.remove(pip.group, rug, shades.pip);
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
    // He sits turned already, so for a cheer he turns only half as far as elsewhere.
    pip = createPip({ preset: 'high', chin: 0.2, side: 0.6 });
    pip.setCalm(calm);
    const disc = new CircleGeometry(1, 48).rotateX(-Math.PI / 2);
    // The edge lies under the middle, half a pixel lower: closer and the two flicker.
    rug = new Mesh(disc, new MeshBasicMaterial({ color: RUG_EDGE, toneMapped: false }));
    const middle = new Mesh(disc, new MeshBasicMaterial({ color: RUG, toneMapped: false }));
    middle.scale.set(1 - EDGE, 1, 1 - EDGE);
    middle.position.y = 0.5;
    rug.add(middle);
    scene.add(rug, pip.group, shades.pip);
  }

  /** Pip with his feet at this point of the canvas, `unit` pixels to one of his. */
  function standPip(x, feet, unit) {
    const at = view.place(x, feet);
    pip.group.position.set(...at);
    pip.group.scale.setScalar(unit);
    pip.group.rotation.y = 0.45;
    return at;
  }

  /** The rug lies there until the room has its own floor under him. */
  function cover() {
    const behind = mode === 'pip' && Boolean(room.behind);
    if (rug) rug.visible = !behind;
    shades.show(behind);
  }

  /** Pip on his round rug in a box. */
  function placePip(box) {
    rug.visible = true;
    shades.show(false);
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
    const part = own ?? { x: 0, y: 0, width, height };
    const layout = startLayout(part.width, part.height);
    layout.middle += part.x;
    layout.feet += part.y;
    layout.rug.x += part.x;
    layout.rug.y += part.y;
    for (const { box } of layout.toys) {
      box.x += part.x;
      box.y += part.y;
    }
    floor = layout.floor;
    addPip();
    room.aim(width, height, { middle: layout.middle, feet: layout.feet, unit: layout.unit, tall: layout.tall });
    const at = standPip(layout.middle, layout.feet, layout.unit);
    shades.under(at, layout.unit);
    // A pixel below the floor, so that nothing on it is cut into; the point it is aimed at is as much higher.
    const [rx, ry, rz] = onFloor(layout.rug.x, layout.rug.y - view.cos, layout.feet);
    rug.position.set(rx, ry - 1, rz);
    rug.scale.set(layout.rug.rx, 1, layout.rug.ry / Math.sin(TILT));

    clearShelf();
    corner.lay({ toys: front, layout, onFloor: (x, y) => onFloor(x, y, layout.feet) });
    cover();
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

  /** The toys on screen: the start screen's or the shelf's. */
  const standing = () => (mode === 'pip' ? corner : { batch, shapes });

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
    /** What is drawn first, behind everything. */
    get behind() { return mode === 'pip' ? room.behind : null; },
    /** The room itself, for the tests. */
    room,
    /** Pip jumps or a toy dances: more than breathing, so every frame is drawn. */
    get lively() { return jumping > 0 || dancing.size > 0; },
    resize(nextWidth, nextHeight, part = null) {
      own = part;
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
    /**
     * @param {import('../../contracts.js').FrontToy[]} [toys]
     * @param {import('../../contracts.js').StartRoom | null} [behind] the room behind him
     */
    showPip(toys = [], behind = null) {
      room.want(behind);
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
      return corner.pick(x, y);
    },
    /** A toy winds up and dances; on the start screen Pip jumps, and with calm motion nothing moves there. */
    dance(key) {
      if (mode === 'pip' && calm) return;
      if (standing().shapes.some((shape) => shape.key === key)) {
        if (!dancing.has(key)) dancing.set(key, 0);
      } else if (mode === 'pip' && jumping <= 0) {
        // A key that is tapped while he cheers leaves him to finish: see companion.js.
        jumping = CHEER_S;
        pip.setPose('jump');
      }
    },
    /** @param {boolean} plain an old tablet or Battery saver */
    setPlain(plain) { room.setPlain(plain); },
    setCalm(next) {
      calm = Boolean(next);
      room.setCalm(calm);
      pip?.setCalm(calm);
      dirty = true;
    },
    /**
     * @param {number} dt
     * @param {import('three').WebGLRenderer} [renderer] for the first pictures of the start screen's toys
     * @returns {boolean} whether the picture changed
     */
    update(dt, renderer) {
      if (mode === 'pip' && dt > 0) {
        // The room first, then the toys on its floor.
        if (room.building) {
          room.step(renderer);
          if (!room.building) {
            cover();
            dirty = true;
          }
        } else if (corner.step(renderer)) dirty = true;
        if (room.update(dt)) dirty = true;
      }
      if (pip && !calm) {
        if (jumping > 0) {
          jumping -= dt;
          if (jumping <= 0) pip.setPose('idle');
        }
        pip.update(dt);
        dirty = true;
      }
      if (dancing.size) {
        const shown = standing();
        for (const [key, before] of dancing) {
          const i = shown.shapes.findIndex((shape) => shape.key === key);
          const time = before + dt;
          if (dance(shown.batch.toys[i], shown.shapes[i], time)) dancing.delete(key);
          else dancing.set(key, time);
        }
        shown.batch.update(0);
        dirty = true;
      }
      const changed = dirty;
      dirty = false;
      return changed;
    },
    dispose() {
      clearShelf();
      clearPip();
      corner.dispose();
      room.dispose();
    },
  };
}
