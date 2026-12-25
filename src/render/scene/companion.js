/** @file Pip beside the chest: where he stands and how he reacts to the mat. */

import { createPip } from '../pip/Pip.js';

/** The rugs lie this much above the floor; on it, his boots would stand inside them. */
const RUG = 0.045;
/** One pounce of his cheer with the play bow after it. He is on the floor again by then. */
export const CHEER_S = 1.9;
/** The pose of each mood the play screen asks for, and how long it lasts; 0 = until the next one. */
const MOODS = { point: ['point', 2.5], tired: ['tired', 0], cheer: ['jump', CHEER_S] };
/** The mat is seen from above, so he holds his chin up. */
const CHIN = 0.35;
/** He sits turned this much further than his place says, so that his key shows beside his head. */
const KEY_SHOWS = 0.3;
/** Where he looks to point at a toy: this high over the floor and this far before him. */
const SPOTTED_UP = 2;
const SPOTTED_AHEAD = 1.6;
/** How high above its wheels he looks at a toy. */
const AT_TOY = 0.3;
/** How long his eyes stay on a toy after nothing happens to it any more, in seconds. */
const LINGER = 0.6;
/** In these he looks at the child, not at a toy. */
const AT_CHILD = ['jump', 'wave', 'tired'];

/**
 * @param {any} parent the scene group he stands in
 * @param {import('../../contracts.js').QualityPreset} preset
 */
export function createCompanion(parent, preset) {
  let detail = preset;
  let pip = createPip({ preset, chin: CHIN, sits: true });
  let calm = false;
  let left = 0;
  /** The board's own object of the toy he looks at, so his eyes follow it; or null. */
  let watched = null;
  let linger = 0;
  /** Which way he turns to cheer (`createPip`). */
  let cheersTo = 1;
  parent.add(pip.group);

  const see = () => {
    const { y, z } = pip.group.position;
    // Pointing he stays seated: up on the screen is up for him, on the side where the toy is.
    // Turned to where it really lies, the child would see the back of his head.
    if (pip.pose === 'point') pip.look([watched.x, y + SPOTTED_UP, z + SPOTTED_AHEAD]);
    else pip.look([watched.x, watched.y + AT_TOY, watched.z]);
  };
  const unwatch = () => {
    if (!watched) return;
    watched = null;
    pip.look(null);
  };
  const rest = () => {
    left = 0;
    unwatch();
    pip.setPose('idle');
  };
  /** A pose for a while; without `seconds` until the next one. */
  const strike = (name, seconds = 0) => {
    // A cheer that is running goes on as it is: timed anew, it could end with him in the air.
    if (name === 'jump' && pip.pose === 'jump') return;
    if (AT_CHILD.includes(name)) unwatch();
    pip.setPose(name);
    left = seconds;
  };
  /** Look at this toy, and point there if he is asked to point. */
  const watch = (toy) => {
    watched = toy;
    linger = LINGER;
    see();
  };

  /** @param {{ x: number, y: number, z: number, turn?: number, side?: number }} spot */
  function stand({ x, y, z, turn = 0, side = 1 }) {
    pip.group.position.set(x, y + RUG, z);
    pip.group.rotation.y = turn + KEY_SHOWS;
    cheersTo = side;
    pip.turnsTo(side);
  }

  return {
    get pose() { return pip.pose; },
    /** The toy his eyes are on, or null. */
    get watching() { return watched; },
    get group() { return pip.group; },
    /** More than breathing: see `busy` in Pip.js. */
    get busy() { return left > 0 || pip.busy; },
    /** @param {{ x: number, y: number, z: number, turn?: number, side?: number }} spot */
    place(spot) {
      stand(spot);
      rest();
    },
    /** The same without ending what he does: the screen was turned. */
    stand,
    strike,
    rest,
    watch,
    perk: () => pip.perk(),
    /**
     * A mood of the play screen; false for one that shows no pose. `toy` is the one a hint means.
     * @returns {boolean}
     */
    mood(name, toy) {
      if (!(name in MOODS)) return false;
      if (toy) watch(toy);
      else unwatch();
      strike(...MOODS[name]);
      return true;
    },
    setCalm(next) {
      calm = next;
      pip.setCalm(calm);
    },
    setPreset(next) {
      if (next === detail) return;
      detail = next;
      const { position, rotation } = pip.group;
      const fresh = createPip({ preset: detail, chin: CHIN, sits: true, side: cheersTo });
      fresh.group.position.copy(position);
      fresh.group.rotation.copy(rotation);
      fresh.setCalm(calm);
      fresh.setPose(pip.pose);
      // The new Pip begins his cheer at its start, so it gets its full time again.
      if (left > 0 && pip.pose === 'jump') left = CHEER_S;
      parent.remove(pip.group);
      pip.dispose();
      pip = fresh;
      parent.add(pip.group);
      if (watched) see();
    },
    /** @param {number} dt @param {boolean} [moving] a toy is still on its way */
    update(dt, moving = false) {
      if (left > 0) {
        left -= dt;
        if (left <= 0) {
          left = 0;
          pip.setPose('idle');
        }
      }
      if (watched) {
        linger = moving || left > 0 ? LINGER : linger - dt;
        if (linger <= 0) unwatch();
        else see();
      }
      pip.update(dt);
    },
    dispose() {
      parent.remove(pip.group);
      pip.dispose();
    },
  };
}
