/**
 * @file What the second canvas shows: the toys of the shelf, each in the place
 * that the page gives it, or Pip for the start screen. Only Three.js objects, so
 * tests can count them; ShelfView.js draws them.
 *
 * One world unit is one CSS pixel. The camera looks down a little, and `place`
 * turns a point of the canvas into a point of the world.
 */

import { CircleGeometry, Mesh, MeshBasicMaterial, OrthographicCamera, Scene } from 'three';
import { addLights } from '../engine/lights.js';
import { installToonShading } from '../engine/materials.js';
import { createPip } from '../pip/Pip.js';
import { KINDS } from '../toys/kinds.js';
import { createToyBatch } from '../toys/ToyBatch.js';

installToonShading();

/** How far the camera looks down, in radians. */
const TILT = 0.33;
/** A toy on the shelf shows its face and a bit of its side. */
const TURN = 0.55;
const WIND_S = 0.55;
const DANCE_S = 1.7;
const JUMP_S = 1.3;
/** Pip with ears and tail, in his own units, and room above him to jump. */
const PIP_SIZE = { width: 1.7, height: 2.58 };
const RUG = '#f7b7a3';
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
    const geometry = batchGeometry(kind);
    const { min, max } = geometry.boundingBox;
    const [wide, deep, high] = [max.x - min.x, max.z - min.z, max.y];
    const across = wide * Math.cos(TURN) + deep * Math.sin(TURN);
    const depth = wide * Math.sin(TURN) + deep * Math.cos(TURN);
    const tall = high * view.cos + depth * Math.sin(TILT);
    const scale = Math.min((box.width * 0.9) / across, (box.height * 0.94) / tall);
    const [x, y] = view.place(box.x + box.width / 2, box.y + box.height - FOOT - (depth / 2) * Math.sin(TILT) * scale);
    return { x, y, scale };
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
  }

  function clearPip() {
    if (!pip) return;
    scene.remove(pip.group, rug);
    pip.dispose();
    rug.geometry.dispose();
    rug.material.dispose();
    pip = null;
    rug = null;
    jumping = 0;
  }

  function addPip() {
    if (pip) return;
    // Nothing else casts or competes here, so he can be his roundest.
    pip = createPip({ preset: 'high' });
    pip.setCalm(calm);
    const disc = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
    rug = new Mesh(disc, new MeshBasicMaterial({ color: RUG, toneMapped: false }));
    scene.add(rug, pip.group);
  }

  /** Pip on his rug in a box. */
  function placePip(box) {
    const scale = Math.min(box.width / PIP_SIZE.width, box.height / PIP_SIZE.height);
    // Under his feet there is room for the rug, which reaches 0.8 x sin(TILT) = 0.26.
    const feet = box.y + (box.height + scale * PIP_SIZE.height) / 2 - scale * 0.28;
    const at = view.place(box.x + box.width / 2, feet);
    pip.group.position.set(...at);
    pip.group.scale.setScalar(scale);
    pip.group.rotation.y = 0.25;
    rug.position.set(...at);
    rug.scale.setScalar(scale * 0.8);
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
    shapes = batch.setToys(toys.map(({ kind, color }) => ({ kind, color }))).map((toy, i) => {
      const rest = { key: toys[i].key, ...fitToy(toys[i].kind, toys[i].box) };
      Object.assign(toy, { x: rest.x, y: rest.y, scale: rest.scale, turn: TURN });
      return rest;
    });
    batch.update(0);
    scene.add(batch.root);
  }

  function apply() {
    if (mode === 'shelf') placeShelf();
    else if (mode === 'pip') placePip({ x: 0, y: 0, width, height });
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
    toy.turn = TURN + (moves ? Math.sin(k * Math.PI * 4) * 0.55 : 0);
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
    showPip() {
      clearShelf();
      dancing.clear();
      mode = 'pip';
      addPip();
      apply();
    },
    /** A toy of the shelf winds up and dances; on the start screen Pip jumps. */
    dance(key) {
      if (mode === 'pip') {
        if (calm) return;
        jumping = JUMP_S;
        pip.setPose('jump');
      } else if (shapes.some((shape) => shape.key === key) && !dancing.has(key)) {
        dancing.set(key, 0);
      }
    },
    setCalm(next) {
      calm = Boolean(next);
      pip?.setCalm(calm);
      dirty = true;
    },
    /** @returns {boolean} whether the picture changed */
    update(dt) {
      if (pip && !calm) {
        if (jumping > 0) {
          jumping -= dt;
          if (jumping <= 0) pip.setPose('idle');
        }
        pip.update(dt);
        dirty = true;
      }
      if (mode === 'shelf' && dancing.size) {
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
