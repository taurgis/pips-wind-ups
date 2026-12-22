// The mix graph and its levels. Music and effects meet on a master bus behind a
// gentle compressor and a safety limiter:
//   music -> duck -> lowpass ----------\
//              \-> reverb -> lowpass ---> master -> compressor -> limiter
//   effects (and Pip) ---------------/

import { createReverb } from './music/reverb.js';

// Levels of the buses at full volume. The player's volumes are fractions 0..1
// and are cubed, as in Pip's Pocket Forts, so that a step sounds like a similar
// change and a slider position means the same in both games. With the default
// volumes (shared/settings.js) the music bed lies between -21 and -25 LUFS and a
// reward sound a few above it: `node tools/sound-levels.mjs` measures it.
const MUSIC_BUS_GAIN = 0.23;
export const SFX_BUS_GAIN = 1.17;
export const MASTER_GAIN = 0.8;
export const DUCK_UNDER_SPEECH = 0.15; // -16 dB while a line is read aloud

export function volumeGain(volume) {
  const v = Math.min(1, Math.max(0, Number(volume) || 0));
  return v * v * v;
}

/** Keep the old value for a field that is missing or not a number. */
export function mergeVolumes(current, next = {}) {
  const read = (key) => (Number.isFinite(next[key]) ? Math.min(1, Math.max(0, next[key])) : current[key]);
  return { master: read('master'), music: read('music'), sfx: read('sfx') };
}

/** Gain of the three buses for these volumes. */
export function busGains(volumes, muted = false) {
  return {
    master: muted ? 0 : MASTER_GAIN * volumeGain(volumes.master),
    music: MUSIC_BUS_GAIN * volumeGain(volumes.music),
    sfx: SFX_BUS_GAIN * volumeGain(volumes.sfx),
  };
}

export function buildGraph(ctx) {
  const master = ctx.createGain();
  const sfx = ctx.createGain();
  const sfxSend = ctx.createGain();
  const music = ctx.createGain();
  const duck = ctx.createGain();
  const musicFilter = ctx.createBiquadFilter();
  const reverbSend = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  const limiter = ctx.createDynamicsCompressor();
  const reverb = createReverb(ctx, { seconds: 1.0, seed: 11 });
  sfxSend.gain.value = 0.1;
  reverbSend.gain.value = 0.3;
  reverb.output.gain.value = 0.9;
  musicFilter.type = 'lowpass';
  musicFilter.frequency.value = 2000;
  musicFilter.Q.value = 0.35;
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 2.5;
  compressor.attack.value = 0.02;
  compressor.release.value = 0.25;
  // Never clip, never startle.
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.1;
  music.connect(duck);
  duck.connect(musicFilter);
  duck.connect(reverbSend);
  reverbSend.connect(reverb.input);
  reverb.output.connect(musicFilter);
  musicFilter.connect(master);
  sfx.connect(master);
  sfx.connect(sfxSend);
  sfxSend.connect(reverb.input);
  master.connect(compressor);
  compressor.connect(limiter);
  limiter.connect(ctx.destination);
  return { master, sfx, music, duck, musicFilter, reverbSend };
}
