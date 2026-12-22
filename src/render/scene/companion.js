/** @file Pip beside the chest: where he stands and how he reacts to the mat. */

import { createPip } from '../pip/Pip.js';

/** The rugs lie this much above the floor; on it, his boots would stand inside them. */
const RUG = 0.045;
/** Seconds he cheers at full rate. He hops on, but by then the card covers him. */
const CHEER_SECONDS = 4;

/**
 * @param {any} parent the scene group he stands in
 * @param {import('../../contracts.js').QualityPreset} preset
 */
export function createCompanion(parent, preset) {
  let detail = preset;
  let pip = createPip({ preset });
  let calm = false;
  let left = 0;
  let cheering = 0;
  parent.add(pip.group);

  const rest = () => {
    left = 0;
    cheering = 0;
    pip.setPose('idle');
  };

  return {
    get pose() { return pip.pose; },
    get group() { return pip.group; },
    /** A pose that ends by itself, or the first cheering: both are more than breathing. */
    get busy() { return left > 0 || (!calm && cheering > 0); },
    /** @param {{ x: number, y: number, z: number, turn?: number }} spot */
    place({ x, y, z, turn = 0 }) {
      pip.group.position.set(x, y + RUG, z);
      pip.group.rotation.y = turn;
      rest();
    },
    /** A pose for a while; without `seconds` until the next one. */
    strike(name, seconds = 0) {
      pip.setPose(name);
      left = seconds;
      cheering = name === 'jump' ? CHEER_SECONDS : 0;
    },
    rest,
    perk: () => pip.perk(),
    setCalm(next) {
      calm = next;
      pip.setCalm(calm);
    },
    setPreset(next) {
      if (next === detail) return;
      detail = next;
      const { position, rotation } = pip.group;
      const fresh = createPip({ preset: detail });
      fresh.group.position.copy(position);
      fresh.group.rotation.copy(rotation);
      fresh.setCalm(calm);
      fresh.setPose(pip.pose);
      parent.remove(pip.group);
      pip.dispose();
      pip = fresh;
      parent.add(pip.group);
    },
    update(dt) {
      cheering = Math.max(0, cheering - dt);
      if (left > 0) {
        left -= dt;
        if (left <= 0) rest();
      }
      pip.update(dt);
    },
    dispose() {
      parent.remove(pip.group);
      pip.dispose();
    },
  };
}
