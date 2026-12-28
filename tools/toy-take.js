/**
 * @file A toy's voice on its own in a take of the sound meter (sound-levels.mjs), which runs this in
 * its page. A take that asks for no toy plays nothing here.
 */
import { keyNote } from 'pips-engine/audio/steps.js';
import { voicePlan } from '../src/audio/toy-voices.js';

/** @param {any} take what the meter has made ready, and the `kind` of toy that was asked for */
export default function playToy({ ctx, graph, theme, seed, modules: { player, theory }, kind }) {
  if (!kind) return;
  const rng = theory.mulberry32(theory.hashSeed(seed, 'sfx'));
  player.playEffect(ctx, graph.sfx, voicePlan(kind, (index, octave) => keyNote(theme, index, octave), rng), 0.1);
}
