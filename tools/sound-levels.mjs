/**
 * How loud the game sounds, measured on its own mix in Chromium by pips-engine's meter
 * (`pips-engine/sound/levels.mjs`), with this game's themes, effects and targets.
 *
 * Run: node tools/sound-levels.mjs   (ends with status 1 when a target is missed)
 *
 * - A toy's voice is measured on its own, without the rattle it comes with.
 * - The chest is also measured for every note of its tune in every room.
 * - Loudness is K-weighted as in ITU-R BS.1770, in LUFS; 10 lower sounds about
 *   half as loud. The bed is the gated loudness of 24 s of music over 4 seeds,
 *   the punch is the loudest 0.1 s of an effect or a line of Pip.
 * - "Small" is the punch after a steep cut below 500 Hz, a rough stand-in for a
 *   phone speaker.
 * - Figures say what is loud. Whether it sounds good, only an ear can tell.
 *
 * The targets come from `docs/audit/sound.md`, finding 1; the button is as loud as in Pocket Forts (finding 7).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { soundLevels } from 'pips-engine/sound/levels.mjs';
import { mean, punch, weigh } from 'pips-engine/sound/loudness.mjs';
import { THEMES } from '../src/audio/music/themes.js';

/** Punch in the playroom. */
const EFFECT_TARGETS = {
  solved: -17.5, chest: -18.5, bump: -19, stuck: -20, doze: -20, undo: -20, wake: -20,
  snore: -21, button: -23, cap: -23, wind: -24, drive: -27,
  // A touch with no sound of its own: under everything else.
  tick: -33,
  // The things of a tidied room: quieter than what tells the child something.
  quack: -25, squeak: -25, boing: -25, flutter: -25, tune: -25, ding: -23, click: -25, knock: -25, blub: -25, rustle: -25,
};
/** The frog, the clock, the music box and the box are quieter than the other toys. */
const VOICE_TARGETS = {
  robot: -21, mouse: -21, train: -21, duck: -21, teapot: -21, ladybird: -21, horse: -21,
  frog: -22, clock: -23, music: -22, jack: -22,
};
/** Notes of the chest's tune may differ this much in punch within a room. */
const CHEST_SPREAD = 2;
/** A bump is at least this loud on a phone's small speaker. */
const SMALL_BUMP = -25;
const PIP_LINES = [
  { name: 'pip line', text: 'Tik op speelgoed met een pijl.', mood: 'talk', target: -27 },
  { name: 'pip dead end', text: 'Oeps, die blijft slapen. Stapje terug?', mood: 'oops', target: -19 },
];

const themes = Object.keys(THEMES);

/** Every step of the tune, read back from the last toy, in every room. */
async function chest({ take, row, verdict, seeds }) {
  console.log('');
  row('chest', 'quietest', 'loudest', '');
  for (const theme of themes) {
    const punches = [];
    for (let count = 0; count < 8; count++) {
      const takes = [];
      for (const seed of seeds) takes.push(punch(weigh(await take({ seconds: 1.2, seed, theme, effect: 'chest', detail: { count, total: 8 } }))));
      punches.push(mean(takes));
    }
    const [low, high] = [Math.min(...punches), Math.max(...punches)];
    row(theme, low.toFixed(1), high.toFixed(1), verdict(high - low <= CHEST_SPREAD));
  }
}

const missed = await soundLevels({
  root: join(dirname(fileURLToPath(import.meta.url)), '..'),
  themes,
  effects: [
    ...Object.entries(EFFECT_TARGETS).map(([name, target]) => ({ name, target, options: { effect: name } })),
    ...Object.entries(VOICE_TARGETS).map(([kind, target]) => ({ name: `voice ${kind}`, target, options: { kind } })),
  ],
  lines: PIP_LINES,
  seconds: 2.4,
  // Effects are not looked at from room to room, only the chest is (`more`).
  spread: 0,
  onPhone: (name, phone) => name !== 'bump' || phone > SMALL_BUMP,
  more: chest,
  widths: [14, 9],
  // The theme an effect is played in when a take does not name one.
  first: 'playroom',
  // A toy's voice is no effect of the book: the game plays it itself.
  extra: '/tools/toy-take.js',
});
process.exitCode = missed ? 1 : 0;
