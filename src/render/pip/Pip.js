/**
 * @file Pip as every game uses him: a fox on four legs (fox/), in his scarf, with
 * the moods of the contract. His moods are numbers (motion.js, gestures.js) and
 * what his body does with them is fox/moves.js. This file, fox/, motion.js and
 * gestures.js are the same in every Pip game that has him; only extras.js differs.
 */

import { Group, Vector3 } from 'three';
import { createFigure } from './fox/figure.js';
import { createMoves } from './fox/moves.js';
import { pipGeometry, pipShapes, SIZE } from './fox/shape.js';
import { createMotion } from './motion.js';

/** The moods of the contract that have no pose of their own name. 'talk' keeps the pose he rests in. */
const POSE_OF = { cheer: 'jump' };
/** Seconds after which a short mood ends by itself, so that he goes on living. */
const LASTS = { oops: 3, point: 4, wave: 2.9, shake: 1.25, heave: 1.1 };
/** Seconds his mouth moves for one line. */
const TALK_S = 2.4;
/** How many leaps a cheer makes before it can be ended. */
const LEAPS = 2;
/** His eyes, over the floor, as he sits. */
const EYES = 0.55;

/** Shapes made ahead, waiting for their Pip. */
const ahead = new Map();

/**
 * The longest part of making Pip, in steps of one picture each. Run them all,
 * then `createPip` of the same quality takes what they made.
 * @internal
 * @param {import('../../contracts.js').QualityPreset} [preset]
 * @returns {(() => void)[]}
 */
export function pipSteps(preset = 'balanced') {
  const { steps, join } = pipShapes(preset);
  return [...steps, () => { ahead.set(preset, join()); }];
}

/**
 * Place and turn `group`; its origin is the floor under him. `chin`: how far he holds it up, in
 * radians, for a camera that looks down on him. `sits`: he points without getting up, for a game
 * in which what he points at lies behind him. `side`: which way he turns to cheer, 1 to his left (right
 * on the screen), -1 to his right: where he has the most room for his nose.
 * @param {{ preset?: import('../../contracts.js').QualityPreset, seed?: number, chin?: number,
 *           sits?: boolean, side?: number }} [options]
 */
export function createPip({ preset = 'balanced', seed = 7, chin = 0, sits = false, side = 1 } = {}) {
  const figure = createFigure({ preset, geometry: ahead.get(preset) ?? pipGeometry(preset) });
  ahead.delete(preset);
  const motion = createMotion({ seed, side });
  // The caller places `group`; inside it he hops and turns.
  const group = new Group();
  group.add(figure.group);
  const moves = createMoves(figure, motion, chin, group, sits);
  const spot = new Vector3();

  let calm = false;
  /** The pose he goes back to: sitting, or holding what is in front of him. */
  let rest = 'idle';
  /** Seconds the present pose has been held. */
  let held = 0;
  /** A cheer that was ended before its leaps were made. */
  let owed = 0;
  let ending = false;

  /** @param {any} next a pose of gestures.js */
  function take(next) {
    motion.setPose(next);
    held = 0;
    ending = false;
  }

  // Sitting, before anybody asks anything of him.
  moves.update(0, 0);

  return {
    group,
    bones: figure.bones,
    get pose() { return motion.pose; },
    /** He needs every frame now: a leap or the start of a pose. */
    get busy() { return motion.busy || moves.moving; },
    get landed() { return motion.landed; },
    /** Whether he has something to hold down: then he rests with his paws on it. @param {boolean} on */
    holds(on) {
      const next = on ? 'lean' : 'idle';
      if (next === rest) return;
      if (motion.pose === rest) take(next);
      rest = next;
    },
    /** @param {string|null} mood a mood of the contract or a pose of gestures.js; null is sitting as usual */
    setPose(mood) {
      const next = mood === null || mood === 'talk' ? rest : POSE_OF[mood] ?? mood;
      // Ending a cheer early would leave out a leap.
      if (mood === null && motion.pose === 'jump' && !calm && motion.landed < owed) {
        ending = true;
        return;
      }
      // With both paws on something he does not point: he keeps holding and says it.
      if (next === 'point' && (motion.pose === 'lean' || motion.pose === 'heave')) {
        motion.say(TALK_S);
        if (motion.pose !== rest) take(rest);
        return;
      }
      if (mood === 'talk') motion.say(TALK_S);
      if (next === 'jump' && motion.pose === 'jump') {
        ending = false;
        return;
      }
      if (next === 'jump') owed = motion.landed + LEAPS;
      // The same short mood again starts it again.
      if (next in LASTS && motion.pose === next) take(rest);
      take(next);
    },
    /**
     * A leap that the caller carries him through: gathered (`k` 0 to 1), in the air (0 to 1),
     * standing where he came down, and null to sit again. The caller places and turns `group`.
     * @param {'gather'|'leap'|'stand'|null} how @param {number} [k]
     */
    act(how, k = 0) { moves.set(how && { how, k }); },
    /** Which way he turns to cheer from now on, as `side` above. @param {number} next */
    turnsTo(next) { motion.turnsTo(next); },
    /** Prick up both ears, once per thing in a chain. */
    perk() { motion.perk(); },
    /** One hop on the spot. @param {number} [height] */
    hop(height) { motion.hop(height); },
    /** Move his mouth for so many seconds. @param {number} seconds */
    say(seconds) { motion.say(seconds); },
    /** Look at a point of the world, and point there; null lets him look round again.
     *  @param {[number, number, number]|null} at */
    look(at) {
      if (!at) {
        motion.look(null);
        motion.aim(null);
        moves.aim(null);
        return;
      }
      group.updateWorldMatrix(true, false);
      group.worldToLocal(spot.set(...at));
      spot.y -= EYES * SIZE;
      motion.look(Math.atan2(spot.x, Math.max(0.2, spot.z)), -Math.atan2(spot.y, Math.hypot(spot.x, spot.z)));
      spot.y += 0.26 * SIZE;
      const { x, y, z } = spot.normalize();
      motion.aim([x, y, z]);
      moves.aim([x, y, z]);
    },
    /** 0 on land, 1 under water: he falls slower, and what hangs loose floats. @param {number} next */
    setWet(next) { motion.setWet(next); },
    /** What he has round his head and keeps his front paws out of; null: nothing.
     *  @param {import('./fox/moves.js').Guard|null} ball */
    setGuard(ball) { moves.setGuard(ball); },
    setCalm(next) {
      calm = Boolean(next);
      if (calm) ending = false;
      motion.setCalm(calm);
      moves.setCalm(calm);
      moves.update(0, held);
    },
    /** @param {number} dt in seconds */
    update(dt) {
      held += dt;
      if ((ending && motion.landed >= owed) || held >= (LASTS[motion.pose] ?? Infinity)) take(rest);
      motion.step(dt);
      moves.update(dt, held);
    },
    dispose() {
      figure.dispose();
    },
  };
}
