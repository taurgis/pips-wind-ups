/** @file A picture of one toy, for the card after a level. */

import { Color, PerspectiveCamera, Scene } from 'three';
import { lengthOf } from '../../core/toys.js';
import { addLights } from '../engine/lights.js';
import { KINDS } from '../toys/kinds.js';
import { createToyBatch } from '../toys/ToyBatch.js';
import { glance } from './prepare.js';

const SIZE = 192;
const PAPER = '#fffbf1';

/** A small stage with one toy on it. It stays, so that each shape is built once. */
function createStage(preset) {
  const batch = createToyBatch({ preset, capacity: 1 });
  const scene = new Scene();
  scene.background = new Color(PAPER);
  addLights(scene);
  scene.add(batch.root);
  // Far away with a narrow lens, like the board.
  const camera = new PerspectiveCamera(8, 1, 1, 100);
  return { batch, scene, camera };
}

/** @param {import('../../contracts.js').Engine} engine */
export function createPortraits(engine) {
  let stage = null;

  /** Put the toy on the stage, built at the board's quality. */
  function pose(kind, color, hat = false, finish = undefined) {
    stage ??= createStage(engine.preset);
    const { batch, camera } = stage;
    batch.setPreset(engine.preset);
    const [toy] = batch.setToys([{ kind, color, finish }]);
    toy.turn = 0.6;
    toy.hat = hat;
    batch.update(0);
    // A hat stands above the head, so the toy is framed a little higher.
    const framed = KINDS[kind]?.card ?? { middle: 0.45, tall: lengthOf(kind) > 1 ? 2.1 : 1.2 };
    const tall = framed.tall * (hat ? 1.02 : 1);
    const distance = tall / 2 / Math.tan((4 * Math.PI) / 180);
    const middle = framed.middle + (hat ? 0.08 : 0);
    camera.position.set(0, middle + distance * 0.5, distance * 0.87);
    camera.lookAt(0, middle, 0);
    return stage;
  }

  return {
    /**
     * The programs of the card's picture, which has lights of its own: made with those of the level,
     * so that the card at its end makes none.
     * @param {{ kind: string, color?: number, finish?: import('../../contracts.js').Finish }} toy
     */
    compile({ kind, color, finish }) {
      if (!engine.renderer?.compile) return;
      const { scene, camera } = pose(kind, color, false, finish);
      engine.renderer.compile(scene, camera);
    },
    /**
     * What the first picture costs once, ahead of time: two steps, see prepare.js.
     * @param {string} kind
     * @param {number} [color]
     * @param {import('../../contracts.js').Finish} [finish]
     * @yields {() => unknown} a step
     */
    *warm(kind, color, finish) {
      const { renderer } = engine;
      if (!renderer) return;
      yield () => {
        const { scene, camera } = pose(kind, color, false, finish);
        return renderer.compileAsync(scene, camera);
      };
      yield () => {
        const { scene, camera } = pose(kind, color, false, finish);
        glance(renderer, scene, camera);
      };
    },
    /**
     * Draws the toy in a corner of the game canvas, copies it, and draws the
     * board over it again, all before the browser shows a frame.
     *
     * @param {string} kind
     * @param {number} [color]
     * @param {string} [background] behind the toy; paper without one
     * @param {boolean} [hat] with a party hat on
     * @param {import('../../contracts.js').Finish} [finish]
     * @returns {HTMLCanvasElement | null}
     */
    take(kind, color, background = PAPER, hat = false, finish = undefined) {
      const { renderer, canvas } = engine;
      if (!renderer || typeof document === 'undefined') return null;
      const picture = document.createElement('canvas');
      picture.width = picture.height = SIZE;
      picture.style.width = picture.style.height = '96px';
      const context = picture.getContext('2d');
      if (!context) return null;

      const { scene, camera } = pose(kind, color, hat, finish);
      scene.background.set(background);

      const side = Math.min(SIZE, engine.width, engine.height);
      const ratio = renderer.getPixelRatio();
      renderer.setViewport(0, 0, side, side);
      renderer.setScissor(0, 0, side, side);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      context.drawImage(canvas, 0, canvas.height - side * ratio, side * ratio, side * ratio, 0, 0, SIZE, SIZE);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, engine.width, engine.height);
      renderer.render(engine.scene, engine.camera);
      return picture;
    },
    dispose() {
      stage?.batch.dispose();
      stage = null;
    },
  };
}
