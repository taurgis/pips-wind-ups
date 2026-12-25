// The mix graph and its levels. Music and effects meet on a master bus behind a
// gentle compressor and a safety limiter:
//   musicIn -> glue -> music -> duck -> body -> deep -> lowpass --\
//                                \-> highpass -> reverb -> lowpass ---> master -> compressor -> limiter
//   effects (and Pip) -----------------------------------/
//                       \-> lowpass -> reverb
// Songs play into musicIn, where a gentle compressor holds the struck notes
// together before the player's volume; `body` takes a little mud out of the low
// middle and `deep` gives the bass some weight; the echo gets no bass. The
// lowpass is open for the music and closes while a voice speaks.

import { createReverb } from './music/reverb.js';

// Levels of the buses at full volume. The player's volumes are fractions 0..1
// and are cubed, as in Pip's Pocket Forts, so that a step sounds like a similar
// change and a slider position means the same in both games. With the default
// volumes (shared/settings.js) the music bed lies between -21 and -25 LUFS and a
// reward sound a few above it: `node tools/sound-levels.mjs` measures it.
const MUSIC_BUS_GAIN = 0.31;
/** The effects' echo keeps the dull top it had when the whole music was that dull. */
const SFX_ECHO_HZ = 2000;
/** @internal */
export const SFX_BUS_GAIN = 1.17;
/** @internal */
export const MASTER_GAIN = 0.8;
export const DUCK_UNDER_SPEECH = 0.15; // -16 dB while a line is read aloud
/** Where the music's lowpass stands: open, or dull while a line is read aloud. */
export const MUSIC_CUTOFF_HZ = 12000;
export const SPEECH_CUTOFF_HZ = 800;

/** @internal */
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

/** @param {any} ctx @param {{ later?: boolean }} [options] `later`: the reverb waits for `fillRoom` */
export function buildGraph(ctx, { later = false } = {}) {
  const master = ctx.createGain();
  const sfx = ctx.createGain();
  const sfxSend = ctx.createGain();
  const sfxTone = ctx.createBiquadFilter();
  const music = ctx.createGain();
  const duck = ctx.createGain();
  const musicIn = ctx.createGain();
  const glue = ctx.createDynamicsCompressor();
  const body = ctx.createBiquadFilter();
  const deep = ctx.createBiquadFilter();
  const sendTone = ctx.createBiquadFilter();
  const musicFilter = ctx.createBiquadFilter();
  const reverbSend = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  const limiter = ctx.createDynamicsCompressor();
  const reverb = createReverb(ctx, { seconds: 1.5, seed: 11, later });
  sfxSend.gain.value = 0.1;
  sfxTone.type = 'lowpass';
  sfxTone.frequency.value = SFX_ECHO_HZ;
  sfxTone.Q.value = 0.35;
  reverbSend.gain.value = 0.3;
  reverb.output.gain.value = 0.72;
  glue.threshold.value = -26;
  glue.knee.value = 14;
  glue.ratio.value = 3;
  glue.attack.value = 0.006;
  glue.release.value = 0.16;
  // Measured against twelve finished tracks of this kind of music: less around 250 Hz, more under 120.
  body.type = 'peaking';
  body.frequency.value = 250;
  body.Q.value = 0.8;
  body.gain.value = -4;
  deep.type = 'lowshelf';
  deep.frequency.value = 120;
  deep.gain.value = 5;
  // The echo of a bass only makes a room dull.
  sendTone.type = 'highpass';
  sendTone.frequency.value = 220;
  sendTone.Q.value = 0.5;
  musicFilter.type = 'lowpass';
  musicFilter.frequency.value = MUSIC_CUTOFF_HZ;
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
  musicIn.connect(glue);
  glue.connect(music);
  music.connect(duck);
  duck.connect(body);
  body.connect(deep);
  deep.connect(musicFilter);
  duck.connect(sendTone);
  sendTone.connect(reverbSend);
  reverbSend.connect(reverb.input);
  reverb.output.connect(musicFilter);
  musicFilter.connect(master);
  sfx.connect(master);
  sfx.connect(sfxSend);
  sfxSend.connect(sfxTone);
  sfxTone.connect(reverb.input);
  master.connect(compressor);
  compressor.connect(limiter);
  limiter.connect(ctx.destination);
  return { master, sfx, music, musicIn, duck, musicFilter, reverbSend, fillRoom: reverb.fill };
}
