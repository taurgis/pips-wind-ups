// The arrangement of a theme with a tune: (theme, seed, bar index) -> note events,
// in the same shape as composer.js, so the engine needs no second path.
//
// The piece goes in phrases of four bars. Each phrase has a role for the tune
// (lines.js) and a part for the band: it starts with tune, chords and bass, other
// layers join every four bars, then it thins out and another instrument takes the
// tune. Where the tune holds or breathes, the accompaniment keeps moving, and no
// accompanying note is struck a semitone from a sounding tune note.
// Pure: a phrase depends only on the theme, the seed and its number.

import { hashSeed, mulberry32, triad, scaleNote, nearestScaleIndex } from './theory.js';
import { express } from './express.js';
import { phraseAt, ROLES, BARS_PER_PHRASE } from './lines.js';

// The band per phrase of four bars, in step with ROLES; chords are always there. `lead`: 1 the first
// instrument, 2 the second, 3 the first with a bell an octave up, 4 bells.
const PARTS = Object.freeze([
  { lead: 1, bass: 1, gain: 0.86 },
  { lead: 1, bass: 2, arp: true, gain: 0.9 },
  { lead: 1, bass: 2, arp: true, counter: true, perc: true, gain: 0.98, grace: true },
  { lead: 1, bass: 2, arp: true, counter: true, perc: true, top: true, thirds: true, gain: 1.04, grace: true },
  { lead: 4, bass: 1, arp: true, counter: true, gain: 0.84 },
  { lead: 2, bass: 1, arp: true, gain: 0.86, grace: true },
  { lead: 2, bass: 2, arp: true, counter: true, perc: true, gain: 0.96 },
  { lead: 3, bass: 2, arp: true, counter: true, perc: true, top: true, gain: 1.04 },
]);

/** The step on which the second chord of a bar comes in. */
const HALF = 8;

const BROKEN = Object.freeze([[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 3, 2, 1, 2, 1], [2, 1, 0, 1, 2, 3, 2, 1]]);

/** The bass is this much louder than its velocity says, before the theme's `low` turns it down. */
const BASS_TRIM = 0.8 / 0.6;

const fold = (note, low, high) => {
  let n = note;
  while (n > high) n -= 12;
  while (n < low) n += 12;
  return n;
};

/** A clarinet or a felt piano takes a high tune an octave down. */
function octaveFor(theme, instrument) {
  if (instrument === 'clarinet') return -12;
  return instrument === 'felt' && Math.max(...theme.song.tune.map((note) => note[1])) > 84 ? -12 : 0;
}

/** The instrument that plays the tune in this part. */
function leadOf(band, lead) {
  if (lead === 4) return band.lead === 'celesta' ? 'kalimba' : 'celesta';
  return lead === 2 ? band.lead2 : band.lead;
}

/**
 * Every part and instrument of a theme with the lowest and highest note it can
 * get, the most audible first: `[voice, layer, low, high]`. bank.js builds these.
 */
export function songRanges(theme) {
  const { band, tune } = theme.song;
  const pitches = tune.map((note) => note[1]);
  const [low, high] = [Math.min(...pitches), Math.max(...pitches)];
  // A variation goes at most a step above or below the written tune.
  const lead = (voice) => [voice, 'melody', low - 2 + octaveFor(theme, voice), high + 2 + octaveFor(theme, voice)];
  const chordsAt = (voice) => (voice === 'pizz' ? [60, 74] : [54, 67]);
  const ranges = [
    lead(band.lead),
    ['bass', 'bass', 33, 52],
    [band.keys, 'keys', ...chordsAt(band.keys)],
    [band.arp, 'arp', 58, 76],
    // Under a clarinet, the second voice goes lower.
    [band.counter, 'counter', [band.lead, band.lead2].includes('clarinet') ? 49 : 57, 74],
    lead(band.lead2),
    lead(leadOf(band, 4)),
    // The second voice under the tune.
    [band.lead === 'organ' ? 'organ' : band.lead2, 'counter', low - 9 + octaveFor(theme, band.lead), high - 3 + octaveFor(theme, band.lead)],
    [band.top, 'bell', 74, 96],
  ];
  if (theme.song.beats === 3) ranges.push(['marimba', 'arp', 64, 80]);
  if (band.pad || band.keys !== 'pad') ranges.push(['pad', 'pad', 55, 70]);
  if (band.shaker || band.wood) ranges.push(['brush', 'shaker', 60, 60]);
  if (band.wood) ranges.push(['wood', 'tick', 60, 60]);
  return ranges;
}

/** The notes of a phrase counted from one bar of it, moved by `up` semitones. */
const inBar = (line, bar, s, up) => line.map(([step, midi, dur]) => [step - bar * s, midi + up, dur]);

/** How hard each step of a bar is played: the first and third beat most. */
function accent(step, beats) {
  if (step === 0) return 1;
  if (step === 8 && beats === 4) return 0.94;
  if (step % 4 === 0) return 0.88;
  return step % 2 === 0 ? 0.8 : 0.74;
}

/** What one bar of a phrase knows, and `put`, the only way a note gets into it. */
function openBar(phraseCtx, bar) {
  const { theme, seed, index, part, phrase, before, up, base } = phraseCtx;
  const s = theme.song.beats * 4;
  const inPiece = index * BARS_PER_PHRASE + bar;
  const inTune = (phrase.half * BARS_PER_PHRASE + bar) % 8;
  const degrees = theme.song.chords[inTune];
  const same = degrees[0] === degrees[1];
  const tones = degrees.map((degree) => triad('major', base, degree));
  const roots = degrees.map((degree) => scaleNote('major', base, degree));
  const byStep = Array.from({ length: s }, () => []);
  const onsets = new Set();
  const sung = inBar(phrase.line, bar, s, up);
  // With the last bar of the phrase before, whose long note may still sound.
  const near = bar ? sung : [...inBar(before, BARS_PER_PHRASE, s, up), ...sung];
  const rubs = (midi, step) => near.some(([at, pitch, dur]) => step < at + dur && step + 2 > at && [1, 11].includes(Math.abs(pitch - midi) % 12));

  // A phrase swells to its third bar and breathes out; its last beats lag a little.
  const swell = (step) => 0.84 + 0.2 * Math.sin(Math.PI * Math.min(1, ((bar + step / s) / BARS_PER_PHRASE) * 1.02) ** 1.3);
  const late = (step) => (bar === BARS_PER_PHRASE - 1 && step >= HALF ? 0.022 * ((step - HALF) / HALF) ** 2 : 0);

  /**
   * One note; `off` in seconds, `force`: also where it rubs against the tune.
   * @param {string} layer
   * @param {string} voice
   * @param {number} midi
   * @param {number} step
   * @param {number} dur
   * @param {number} velocity
   * @param {{ off?: number, side?: number, force?: boolean }} [more]
   */
  const put = (layer, voice, midi, step, dur, velocity, { off = 0, side, force = false } = {}) => {
    if (step >= s || (!force && rubs(midi, step))) return;
    if (voice !== 'pad' && voice !== 'brush' && voice !== 'wood') onsets.add(step);
    const loud = Math.min(1, velocity * part.gain * swell(step));
    const vel = loud ** 1.35 * (loud > 0.62 ? 1 : 1.25) * (layer === 'bass' ? BASS_TRIM * theme.song.band.low : 1);
    byStep[step].push({ step, layer, voice, midi, dur, vel, side: side ?? midi % 2, off: off + late(step) });
  };

  return {
    ...phraseCtx, s, inTune, same, tones, roots, byStep, onsets, rubs, put,
    rng: mulberry32(hashSeed(seed, theme.id, 'bar', inPiece)),
    chordOf: (step) => tones[step < HALF ? 0 : 1],
    melody: sung.filter(([step]) => step >= 0 && step < s),
    /** The halves of the bar with a chord of their own, and how long each lasts. */
    halves: (same ? [0] : [0, 1]).map((j) => ({ j, step: j * HALF, length: same ? s : j ? s - HALF : HALF })),
  };
}

/** The tune, with a grace note now and then, a bell an octave up or thirds under it. */
function sing({ theme, part, name, up, base, rng, s, melody, inTune, chordOf, put }) {
  const { band } = theme.song;
  const each = express(melody, { song: theme.song, from: inTune * s, rootOf: (step) => chordOf(step)[0] });
  melody.forEach(([step, midi, length], k) => {
    const dur = Math.max(1.1, length * each[k].hold);
    const velocity = (part.lead === 4 ? 0.8 : 0.9) * accent(step, theme.song.beats) * each[k].gain;
    if (part.grace && dur >= 3 && step % 4 === 0 && rng() < 0.3) {
      // A grace note from the step above, not where it would rub against the chord.
      const above = scaleNote('major', base, nearestScaleIndex('major', base, midi) + 1);
      const clear = !chordOf(step).some((tone) => [1, 11].includes(Math.abs(tone - above) % 12));
      if (clear) put('melody', name, above, step, 1, velocity * 0.5, { off: -0.075, side: 1, force: true });
    }
    put('melody', name, midi, step, dur, velocity, { side: k % 2, force: true });
    if (part.lead === 3 && step % 4 === 0) put('bell', band.top, fold(midi - up + 12, 74, 96), step, 6, velocity * 0.5, { off: 0.004 });
    if (!part.thirds || step % 4 || dur < 2) return;
    for (let pitch = midi - 3; pitch > midi - 10; pitch--) {
      if (!chordOf(step).some((tone) => (tone - pitch) % 12 === 0)) continue;
      put('counter', name === 'organ' ? 'organ' : band.lead2, pitch, step, dur, velocity * 0.55, { off: 0.006, side: 1 });
      break;
    }
  });
}

/** Chords, the lowest first, a little apart as a hand plays them, and a pad under some. */
function chords({ theme, part, section, s, same, tones, halves, chordOf, put }) {
  const { band, beats } = theme.song;
  const strum = (chord, step, dur, velocity) => {
    const [low, high] = band.keys === 'pizz' ? [60, 74] : [54, 67];
    chord.map((tone) => fold(tone, low, high)).sort((a, b) => a - b)
      .forEach((midi, k) => put('keys', band.keys, midi, step, dur, velocity * (k === 2 ? 1 : 0.86), { off: 0.011 * k, side: k % 2 }));
  };
  if (beats === 3) {
    for (const step of [4, 8]) strum(chordOf(step), step, 2, step === 4 ? 0.52 : 0.44);
  } else {
    strum(tones[0], 0, same ? s : HALF, 0.5);
    if (!same) strum(tones[1], HALF, HALF, 0.47);
    else if (section % 2) strum(tones[0], 10, 5, 0.38);
  }
  if (!band.pad && !(part.lead === 4 && band.keys !== 'pad')) return;
  for (const { j, step, length } of halves) {
    tones[j].forEach((tone, k) => put('pad', 'pad', fold(tone, 55, 70), step, length, 0.6, { side: k % 2 }));
  }
}

/** The root, and in fuller parts a walk to the next one. */
function bass({ theme, part, base, inTune, same, roots, rng, put }) {
  const low = (note) => fold(note - 12, 33, 45);
  const four = theme.song.beats === 4;
  const play = (midi, step, dur, velocity, force) => put('bass', 'bass', midi, step, dur, velocity, { off: 0.004, force });
  play(low(roots[0]), 0, 8, 0.92, true);
  if (!same && four) play(low(roots[1]), HALF, 7, 0.82, true);
  if (part.bass !== 2 || !four) return;
  if (same) play(low(roots[0]) + 7, 10, 4, 0.6);
  const then = low(scaleNote('major', base, theme.song.chords[(inTune + 1) % 8][0]));
  const now = low(roots[1]);
  if (rng() < 0.5 && then !== now) play(scaleNote('major', base, nearestScaleIndex('major', base, then) + (then > now ? -1 : 1)), 14, 2, 0.55);
}

/** Broken chords, softer than the tune, resting where the tune is busy. */
function broken({ theme, seed, part, section, round, melody, rng, chordOf, put }) {
  if (!part.arp) return;
  const { band, beats } = theme.song;
  if (beats === 3) {
    if ((section + round) % 2 === 0) return;
    for (let k = 0; k < 4; k++) {
      const chord = chordOf(4 + k * 2);
      const midi = fold([...chord, chord[0] + 12][k] + 12, 64, 80);
      if (rng() < 0.8) put('arp', 'marimba', midi, 4 + k * 2, 2, 0.34, { off: 0.004, side: k % 2 });
    }
    return;
  }
  const pattern = BROKEN[(seed + section + round) % BROKEN.length];
  const busy = new Set(melody.map((note) => note[0]));
  for (let k = 0; k < 8; k++) {
    const step = k * 2;
    if ((busy.has(step) && k % 4) || rng() < 0.1) continue;
    const chord = chordOf(step);
    const midi = fold([...chord, chord[0] + 12][pattern[k]] + 12, 58, 76);
    put('arp', band.arp, midi, step, 2, (k % 4 === 0 ? 0.42 : 0.33) * (0.9 + rng() * 0.2), { off: 0.003, side: k % 2 });
  }
}

/**
 * Where the tune holds or breathes, the accompaniment keeps moving. `lastOn` is
 * the step of the last new note, counted from this bar; returns it for the next.
 */
function keepMoving({ theme, s, onsets, chordOf, rubs, put }, lastOn) {
  const most = 60 / theme.bpm > 0.62 ? 2 : 4;
  let last = lastOn;
  for (let step = 0; step < s; step += 2) {
    if (onsets.has(step) || onsets.has(step + 1) || onsets.has(step - 1)) {
      last = step;
      continue;
    }
    if (step - last < most || [...onsets].some((on) => on > step && on - last <= most)) continue;
    const chord = chordOf(step);
    const from = (step >> 1) % 4;
    const midi = [from, from + 1, from + 2].map((j) => fold([...chord, chord[0] + 12][j % 4] + 12, 58, 74)).find((note) => !rubs(note, step));
    if (midi !== undefined) put('arp', theme.song.band.arp, midi, step, 4, 0.36, { off: 0.003 });
    last = step;
  }
  return Math.max(last, ...onsets) - s;
}

/**
 * A second voice: long notes that move by step under the tune. `held` is its
 * last note; returns the new one.
 */
function secondVoice({ theme, part, name, base, tones, halves, rng, put }, held) {
  if (!part.counter) return held;
  const { counter } = theme.song.band;
  const lower = name === 'clarinet' ? 8 : 0;
  let previous = held;
  for (const { j, step, length } of halves) {
    const inside = (pitch) => tones[j].some((tone) => (tone - pitch) % 12 === 0);
    const want = previous ?? 64 + (base % 12) - 4 - lower;
    let best = null;
    for (let pitch = 57 - lower; pitch <= 72 - lower; pitch++) {
      if (!inside(pitch)) continue;
      const closer = best === null ? -1 : Math.abs(pitch - want) - Math.abs(best - want);
      if (closer < 0 || (closer === 0 && rng() < 0.5)) best = pitch;
    }
    if (best === previous && rng() < 0.5) {
      // Not the same note twice: the next one of the chord above it, if it fits.
      for (let pitch = best + 1; pitch <= 74 - lower; pitch++) {
        if (!inside(pitch)) continue;
        best = pitch;
        break;
      }
    }
    previous = best;
    put('counter', counter, best, step, length * 0.95, counter === 'marimba' ? 0.42 : 0.52, { off: 0.012 });
  }
  return previous;
}

/** Bells high up, now and then. */
function chimes({ theme, part, s, inTune, tones, put }) {
  if (!part.top) return;
  const { top } = theme.song.band;
  const chord = tones[1];
  if (inTune % 2) put('bell', top, fold(chord[2] + 24, 79, 92), HALF + 2, 6, 0.36, { off: 0.01 });
  if (inTune % 4 !== 3) return;
  for (let k = 0; k < 3; k++) put('bell', top, fold(chord[k] + 24, 74, 96), s - 6 + k * 2, 4, 0.3 + 0.04 * k, { off: 0.01 });
}

/** A brush or a wood block; there is no drum. */
function taps({ theme, part, s, rng, put }) {
  if (!part.perc) return;
  const { band, beats } = theme.song;
  const tap = (layer, voice, step, velocity, side) => put(layer, voice, 60, step, 1, velocity, { side, force: true });
  if (band.shaker) {
    for (let step = 0; step < s; step += 2) {
      if (step % 4 === 0 && rng() >= 0.7) continue;
      tap('shaker', 'brush', step, step % 8 === 4 ? 0.8 : step % 4 === 2 ? 0.52 : 0.36, step % 4 ? 0 : 1);
    }
  }
  if (!band.wood) return;
  tap('tick', 'wood', 4, 0.6, 0);
  tap('tick', 'wood', beats === 3 ? 8 : 12, 0.45, 1);
  tap('shaker', 'brush', 0, 0.6, 0);
}

/** The events of the four bars of phrase `index`: `bars[bar][step]` lists what starts there. */
function arrangePhrase(theme, seed, index) {
  const section = index % ROLES.length;
  const round = Math.floor(index / ROLES.length);
  // Only the first time does the piece open this bare; later rounds add one soft layer.
  const part = round && section === 0 ? { ...PARTS[0], ...(round % 2 ? { arp: true } : { counter: true }) } : PARTS[section];
  const phrase = phraseAt(theme, seed, index);
  const name = leadOf(theme.song.band, part.lead);
  const phraseCtx = {
    theme, seed, index, section, round, part, phrase, name,
    before: index ? phraseAt(theme, seed, index - 1).line : [],
    up: octaveFor(theme, name),
    base: 48 + (theme.tonic % 12),
  };
  // What carries over from bar to bar: the second voice and the last new note.
  let held = null;
  let lastOn = -4;

  const bars = Array.from({ length: BARS_PER_PHRASE }, (_, bar) => {
    const open = openBar(phraseCtx, bar);
    sing(open);
    chords(open);
    bass(open);
    broken(open);
    lastOn = keepMoving(open, lastOn);
    held = secondVoice(open, held);
    chimes(open);
    taps(open);
    return open.byStep;
  });

  return { index, section, role: phrase.role, half: phrase.half, line: phrase.line, lead: name, bars };
}

/** composeBar for a theme with a song. */
export function composeSongBar(theme, seed, barIndex, planCache = null) {
  const phraseIndex = Math.floor(barIndex / BARS_PER_PHRASE);
  const barInPhrase = barIndex % BARS_PER_PHRASE;
  let plan = planCache?.get(phraseIndex);
  if (!plan) {
    plan = arrangePhrase(theme, seed, phraseIndex);
    if (planCache) {
      planCache.set(phraseIndex, plan);
      if (planCache.size > 4) planCache.delete(planCache.keys().next().value);
    }
  }
  const [degree] = theme.song.chords[(plan.half * BARS_PER_PHRASE + barInPhrase) % 8];
  const base = 48 + (theme.tonic % 12);
  const chord = { degree, root: scaleNote('major', base, degree), tones: triad('major', base, degree) };
  return { barIndex, phraseIndex, barInPhrase, chord, plan, byStep: plan.bars[barInPhrase] };
}
