// The six pieces of the game: one for the start screens and one per room. Pure,
// frozen data.
//
// Every theme fixes a key, a harmony scale (only major, lydian and mixolydian,
// which all hold the major pentatonic, so no melody or effect note ever clashes),
// a calm tempo, chord progressions (0-based degrees), the instruments the
// composer may swap between phrases, rhythm patterns on a 16-step bar and how
// loud each layer is. There is no drum: this is music to think by.

const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
};

const BASS = {
  steady: [{ step: 0, kind: 'root' }, { step: 8, kind: 'fifth' }],
  walk: [{ step: 0, kind: 'root' }, { step: 4, kind: 'fifth' }, { step: 8, kind: 'root' }, { step: 12, kind: 'oct' }],
  sway: [{ step: 0, kind: 'root' }, { step: 10, kind: 'fifth' }],
};
// The ticks on every other beat sound like a clockwork.
const PERC = {
  hush: { shaker: [], tick: [] },
  clock: { shaker: [], tick: [0, 4, 8, 12] },
  brush: { shaker: [4, 12], tick: [] },
  skip: { shaker: [4, 12, 14], tick: [10] },
};
const ARPS = {
  up: [0, 1, 2, 3, 2, 1, 2, 1],
  rock: [0, 2, 1, 2, 0, 2, 1, 2],
  wide: [0, 2, 3, 2, 4, 2, 3, 2],
  sparkle: [0, 1, 2, 4, 3, 2, 1, 2],
  lull: [0, 2, 1, 2, 0, 1, 2, 1],
};

const MAJOR_PROGS = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4], [5, 3, 0, 4], [0, 2, 3, 4]];
const LYDIAN_PROGS = [[0, 1, 5, 4], [0, 4, 1, 0], [0, 5, 1, 4], [0, 1, 4, 5]];
const MIXO_PROGS = [[0, 6, 3, 0], [0, 6, 0, 3], [0, 3, 6, 3], [0, 4, 6, 3]];

const LAYERS = { pad: 1, arp: 0.75, melody: 0.85, bass: 0.6, shaker: 0.35, tick: 0.3, bell: 0.35, fill: 0.3 };

const make = ({ layers = {}, ...theme }) => ({
  melody: 'pentatonic', swing: 0, reverb: 0.34, brightness: 2200, leadOctave: 12, cadence: 4, ...theme, layers: { ...LAYERS, ...layers },
});

export const THEMES = deepFreeze({
  // The start theme: a music box.
  menu: make({
    id: 'menu', tonic: 60, harmony: 'major', bpm: 92, brightness: 2400, reverb: 0.38,
    progressions: MAJOR_PROGS, leads: ['bell', 'kalimba'], arps: ['kalimba', 'pluck'],
    arpPatterns: [ARPS.lull, ARPS.up, ARPS.sparkle], bass: [BASS.sway, BASS.steady], perc: [PERC.clock, PERC.hush],
  }),
  playroom: make({
    id: 'playroom', tonic: 67, harmony: 'major', bpm: 96, swing: 0.05,
    progressions: MAJOR_PROGS, leads: ['marimba', 'kalimba'], arps: ['pluck', 'kalimba'],
    arpPatterns: [ARPS.up, ARPS.rock, ARPS.lull], bass: [BASS.steady, BASS.walk], perc: [PERC.clock, PERC.brush],
  }),
  bathroom: make({
    id: 'bathroom', tonic: 65, harmony: 'lydian', bpm: 88, swing: 0.12, brightness: 2600, reverb: 0.48,
    progressions: LYDIAN_PROGS, leads: ['bell', 'marimba'], arps: ['pluck', 'kalimba'],
    arpPatterns: [ARPS.rock, ARPS.sparkle, ARPS.wide], bass: [BASS.sway], perc: [PERC.brush, PERC.hush],
  }),
  kitchen: make({
    id: 'kitchen', tonic: 62, harmony: 'mixolydian', bpm: 100, swing: 0.1,
    progressions: MIXO_PROGS, leads: ['marimba', 'pluck'], arps: ['pluck', 'marimba'],
    arpPatterns: [ARPS.rock, ARPS.wide, ARPS.up], bass: [BASS.walk, BASS.steady], perc: [PERC.skip, PERC.clock],
    layers: { shaker: 0.45, tick: 0.4 },
  }),
  garden: make({
    id: 'garden', tonic: 69, harmony: 'major', bpm: 92, brightness: 2300,
    progressions: MAJOR_PROGS, leads: ['flute', 'kalimba'], arps: ['kalimba', 'pluck'],
    arpPatterns: [ARPS.lull, ARPS.up, ARPS.wide], bass: [BASS.sway, BASS.steady], perc: [PERC.brush, PERC.hush],
    layers: { melody: 0.75 },
  }),
  attic: make({
    id: 'attic', tonic: 63, harmony: 'lydian', bpm: 80, brightness: 1800, reverb: 0.5,
    progressions: LYDIAN_PROGS, leads: ['kalimba', 'bell'], arps: ['kalimba', 'bell'],
    arpPatterns: [ARPS.lull, ARPS.sparkle], bass: [BASS.sway], perc: [PERC.clock],
    layers: { arp: 0.6, bass: 0.45, tick: 0.25 },
  }),
});

/** The theme for a scene: 'menu' or a room number 1-5. Anything else is the menu. */
export function themeForScene(scene) {
  return ['playroom', 'bathroom', 'kitchen', 'garden', 'attic'][scene - 1] ?? 'menu';
}
