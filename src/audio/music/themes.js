// The pieces of the game: one for the start screens and one per room. Pure,
// frozen data.
//
// Every theme fixes a key, a harmony scale (major, which holds the major
// pentatonic, so no melody or effect note ever clashes), a calm tempo, the
// instruments and how loud each layer is. All but the garden have a written
// tune (tunes.js). There is no drum: this is music to think by.

import { TUNES } from './tunes.js';

const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
};

// The garden has no written tune: the composer makes one up from these.
const BASS = {
  steady: [{ step: 0, kind: 'root' }, { step: 8, kind: 'fifth' }],
  sway: [{ step: 0, kind: 'root' }, { step: 10, kind: 'fifth' }],
};
const PERC = {
  hush: { shaker: [], tick: [] },
  brush: { shaker: [4, 12], tick: [] },
};
const ARPS = {
  up: [0, 1, 2, 3, 2, 1, 2, 1],
  wide: [0, 2, 3, 2, 4, 2, 3, 2],
  lull: [0, 2, 1, 2, 0, 1, 2, 1],
};
const MAJOR_PROGS = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4], [5, 3, 0, 4], [0, 2, 3, 4]];

const LAYERS = { pad: 1, keys: 1, arp: 0.75, melody: 0.85, counter: 1, bass: 0.6, shaker: 0.35, tick: 0.3, bell: 0.35, fill: 0.3 };
/** A song writes its own loudness into every note; these only turn a whole layer down. */
const SONG_LAYERS = { pad: 1, keys: 1, arp: 1, melody: 1, counter: 1, bass: 1, shaker: 1, tick: 1, bell: 1, fill: 1 };

/** `level` turns every layer of a theme without a written tune up or down together. */
const make = ({ layers = {}, level = 1, ...theme }) => ({
  melody: 'pentatonic', swing: 0, reverb: 0.34, leadOctave: 12, cadence: 4, ...theme,
  layers: Object.fromEntries(Object.entries({ ...LAYERS, ...layers }).map(([name, weight]) => [name, weight * level])),
});

/**
 * A theme with a written tune (tunes.js). `band` says which instrument does what;
 * `low` is the weight of the bass; `level` turns the whole theme up or down.
 *
 * @param {keyof typeof TUNES} id
 * @param {{ band: Record<string, any>, level?: number, reverb: number, home?: number }} options
 */
const song = (id, { band, level = 1, reverb, home }) => {
  const { tonic, bpm, beats, chords, tune } = TUNES[id];
  const layers = Object.fromEntries(Object.entries(SONG_LAYERS).map(([name, weight]) => [name, weight * level]));
  return make({ id, tonic, bpm, harmony: 'major', reverb, home, swing: (band.swing ?? 0) * 2, layers, song: { beats, chords, tune, band } });
};

const BASE_THEMES = {
  // The start screens.
  menu: song('menu', {
    reverb: 0.38, level: 1.37,
    band: { lead: 'kalimba', lead2: 'marimba', keys: 'felt', arp: 'marimba', counter: 'clarinet', top: 'celesta', shaker: true, swing: 0.04, low: 0.68 },
  }),
  playroom: song('playroom', {
    reverb: 0.34, level: 1.456,
    // The effects an octave up: at the low C the chest is 3 dB louder than its target.
    home: 60,
    band: { lead: 'marimba', lead2: 'kalimba', keys: 'felt', arp: 'pizz', counter: 'clarinet', top: 'celesta', wood: true, swing: 0.05, low: 0.62 },
  }),
  bathroom: song('bathroom', {
    reverb: 0.46, level: 1.305,
    band: { lead: 'marimba', lead2: 'celesta', keys: 'pad', arp: 'kalimba', counter: 'clarinet', top: 'celesta', swing: 0.05, low: 0.62 },
  }),
  kitchen: song('kitchen', {
    reverb: 0.34, level: 1.057,
    band: { lead: 'clarinet', lead2: 'marimba', keys: 'pizz', arp: 'pizz', counter: 'felt', top: 'celesta', shaker: true, swing: 0.14, low: 0.62 },
  }),
  garden: make({
    id: 'garden', tonic: 69, harmony: 'major', bpm: 92,
    progressions: MAJOR_PROGS, leads: ['flute', 'kalimba'], arps: ['kalimba', 'pluck'],
    arpPatterns: [ARPS.lull, ARPS.up, ARPS.wide], bass: [BASS.sway, BASS.steady], perc: [PERC.brush, PERC.hush],
    level: 1.152,
    layers: { melody: 0.75 },
  }),
  attic: song('attic', {
    reverb: 0.5, level: 1.432,
    band: { lead: 'felt', lead2: 'celesta', keys: 'felt', arp: 'kalimba', counter: 'clarinet', top: 'celesta', pad: true, low: 0.5 },
  }),
  fairground: song('fairground', {
    reverb: 0.34, level: 0.901,
    band: { lead: 'organ', lead2: 'clarinet', keys: 'pizz', arp: 'pizz', counter: 'marimba', top: 'celesta', wood: true, low: 0.62 },
  }),
};

/**
 * A new room that is the sibling of an old one: the same tune and band, but the
 * second lead starts, so that the two rooms sound different (MU-3).
 */
const sibling = (id, of, level = 1) => {
  const { song: { band } } = of;
  const layers = Object.fromEntries(Object.entries(of.layers).map(([name, weight]) => [name, weight * level]));
  return { ...of, id, layers, song: { ...of.song, band: { ...band, lead: band.lead2, lead2: band.lead } } };
};

export const THEMES = deepFreeze({
  ...BASE_THEMES,
  pond: sibling('pond', BASE_THEMES.bathroom, 1.072),
  clockmaker: sibling('clockmaker', BASE_THEMES.playroom, 0.919),
  // With the marimba in front it measures a little softer than the kitchen.
  toyshop: sibling('toyshop', BASE_THEMES.kitchen, 1.131),
  bedroom: sibling('bedroom', BASE_THEMES.attic, 1.117),
});

/** The theme of each room, room 1 first. */
const ROOM_THEMES = [
  'playroom', 'bathroom', 'kitchen', 'garden', 'attic',
  'pond', 'clockmaker', 'toyshop', 'bedroom', 'fairground',
];

/** The theme for a scene: 'menu' or a room number 1-10. Anything else is the menu. */
export function themeForScene(scene) {
  return ROOM_THEMES[scene - 1] ?? 'menu';
}
