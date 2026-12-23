/**
 * @file The end of a tidied room (docs/fun-plan.md, F5): the room's own toy comes
 * out of the chest, hops to the empty mat, yawns and falls asleep on a cushion
 * with its nightcap on, and stays there until the next level is loaded.
 */

import { createToyBatch } from '../toys/ToyBatch.js';
import { BOXED } from './cast.js';
import { arc, ease } from './timeline.js';

/** Where it sleeps: the middle of the mat. */
export const BED = Object.freeze({ x: 0, z: 0 });
/** A little larger than in a level: it is the only toy left to see. */
const SIZE = 1.3;
/** Turned a little, so that its face and its key are both in view. */
const TURNED = 0.45;
const HOP = 0.8;
const YAWN = 0.9;
const CAP = 0.5;

/**
 * @param {import('../../contracts.js').QualityPreset} preset
 * @param {ReturnType<typeof import('./timeline.js').createTimeline>} timeline
 */
export function createBedtime(preset, timeline) {
  const batch = createToyBatch({ preset, capacity: 1, contact: true });
  batch.root.name = 'bedtime';
  let toy = null;
  let asleep = false;
  let time = 0;

  /** The toy as it lies once it is asleep. */
  function lie() {
    Object.assign(toy, {
      x: BED.x, y: 0, z: BED.z, turn: TURNED, scale: SIZE, squash: 0, roll: 0, eyesOpen: false, zzz: true,
    });
    asleep = true;
  }

  return {
    root: batch.root,
    /** The toy on the mat, or null. */
    get toy() { return toy; },
    get asleep() { return asleep; },
    /**
     * @param {{ kind: string, color: number, finish?: import('../../contracts.js').Finish }} of the toy
     * @param {{ x: number, y: number, z: number }} mouth of the chest
     * @param {boolean} calm it is asleep at once
     * @param {(cue: 'wind'|'doze') => void} [cue]
     */
    async play(of, mouth, calm, cue) {
      [toy] = batch.setToys([{ kind: of.kind, color: of.color, finish: of.finish }]);
      asleep = false;
      toy.cushion = { x: BED.x, z: BED.z, turn: TURNED };
      if (calm) {
        lie();
        toy.caps = 1;
        batch.update(0);
        cue?.('doze');
        return;
      }
      Object.assign(toy, { x: mouth.x, y: mouth.y, z: mouth.z, scale: BOXED, turn: TURNED });
      const one = toy;
      cue?.('wind');
      const landed = await timeline.tween(HOP, (k) => {
        one.x = mouth.x + (BED.x - mouth.x) * k;
        one.z = mouth.z + (BED.z - mouth.z) * k;
        one.y = mouth.y * (1 - k) + arc(k) * 1.8;
        one.scale = BOXED + (SIZE - BOXED) * ease(k);
        // Once round in the air, for joy.
        one.turn = TURNED + ease(k) * Math.PI * 2;
        one.keyTurn = k * 12;
      });
      if (!landed || one !== toy) return;
      // The yawn: it stretches up tall, leans, and sinks back.
      const yawned = await timeline.tween(YAWN, (k) => {
        one.squash = -arc(k) * 0.18;
        one.roll = arc(k) * 0.1;
      });
      if (!yawned || one !== toy) return;
      lie();
      cue?.('doze');
      // Its nightcap drops onto its head.
      const covered = await timeline.tween(CAP, (k) => { one.loose = Math.max(0.001, 1 - k); });
      if (!covered || one !== toy) return;
      one.caps = 1;
      one.loose = 0;
    },
    clear() {
      if (!toy) return;
      toy = null;
      asleep = false;
      batch.setToys([]);
      batch.update(0);
    },
    /** @param {number} dt @param {boolean} calm */
    update(dt, calm) {
      if (!toy) return;
      time += dt;
      if (asleep) toy.squash = calm ? 0 : Math.sin(time * 2) * 0.03;
      // Without a time the letters z stand still.
      batch.update(calm ? 0 : time);
    },
    setPreset: (next) => batch.setPreset(next),
    dispose: () => batch.dispose(),
  };
}
