/**
 * @file Where the chest and Pip stand for the level on the mat, and the room
 * built round them: below the mat, or beside it on a phone on its side.
 */

import { placeOf } from '../rooms/mist.js';
import { createLife } from './extras/life.js';
import { defaultAnchors } from './fit.js';

/**
 * @param {Object} deps
 * @param {{ readonly preset: import('../../contracts.js').QualityPreset, setPlace?(place: any): void }} deps.engine
 * @param {{ show(room: any, ...wanted: any[]): void }} deps.rooms (`scenery.js`)
 * @param {{ move(mouth: any): void }} deps.cast the toys, some of them in the chest
 * @param {{ stand(spot: any): void }} deps.pip
 * @param {{ sleep(): (() => void) | null }} deps.surprises the things of a room that are out to be tapped
 * @param {{ add(object: any): void }} deps.root the board, where what lives round the mat is put
 */
export function createPlaces({ engine, rooms, cast, pip, surprises, root }) {
  const life = createLife(root);
  let level = null;
  let room = null;
  let anchors = null;
  let beside = 0;

  function put(side) {
    beside = side;
    anchors = room.anchors?.(level.cols, level.rows, beside) ?? defaultAnchors(level.cols, level.rows);
    rooms.show(room, level.cols, level.rows, engine.preset, level.holes, beside);
    engine.setPlace?.(placeOf(room, level, anchors));
    life.show(room.life, level);
  }

  return {
    life,
    get anchors() { return anchors; },
    /**
     * @param {{ cols: number, rows: number, holes?: any[] }} next
     * @param {import('../../contracts.js').Room} its
     * @param {-1|0|1} [side] see `Insets.beside`
     */
    load(next, its, side = 0) {
      level = next;
      room = its;
      put(side);
    },
    /**
     * The screen was turned with a level up: the chest and Pip change places.
     * @param {-1|0|1} [side]
     * @returns {boolean} whether anything moved
     */
    turn(side = 0) {
      if (!level || side === beside) return false;
      const wake = surprises.sleep();
      put(side);
      cast.move(anchors.mouth);
      pip.stand(anchors.pip);
      wake?.();
      return true;
    },
  };
}
