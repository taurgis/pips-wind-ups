/**
 * Own mats. A line of Pip is at most six words. Dutch and English are here, the
 * other languages in the files beside this one.
 */
import asia from './messages-asia.js';
import middle from './messages-middle.js';
import west from './messages-west.js';

export default {
  nl: {
    title: 'Mijn matten', mat: 'Mat {n}', empty: 'Nieuwe mat', clear: 'Maak mat {n} leeg', takeBack: 'Zet mat {n} terug',
    back: 'Terug', bigger: 'Grotere mat', smaller: 'Kleinere mat', play: 'Speel', bin: 'Weg damit', nightcap: 'Slaapmuts',
    readAloud: 'Lees voor',
    kind: { robot: 'Robot', mouse: 'Muis', train: 'Trein' },
    tile: 'Rij {row}, vak {col}', free: 'leeg', asleep: 'slaapt',
    facing: { U: 'naar boven', R: 'naar rechts', D: 'naar beneden', L: 'naar links' },
    start: 'Kies speelgoed. Tik op een vak.',
    works: 'Dit kan!',
    turn: 'Draai deze eens?',
    tooFull: 'Haal er eentje weg?',
    allAsleep: 'Iedereen slaapt. Eén muts af?',
    lastOne: 'Nog deze mat, dan rust Pip.',
    capsFull: 'Drie slaapmutsen is genoeg.',
    noRoom: 'Daar past hij niet.',
  },
  en: {
    title: 'My mats', mat: 'Mat {n}', empty: 'New mat', clear: 'Empty mat {n}', takeBack: 'Put mat {n} back',
    back: 'Back', bigger: 'Bigger mat', smaller: 'Smaller mat', play: 'Play', bin: 'Bin', nightcap: 'Nightcap',
    readAloud: 'Read to me',
    kind: { robot: 'Robot', mouse: 'Mouse', train: 'Train' },
    tile: 'Row {row}, tile {col}', free: 'empty', asleep: 'asleep',
    facing: { U: 'facing up', R: 'facing right', D: 'facing down', L: 'facing left' },
    start: 'Pick a toy. Tap a tile.',
    works: 'This works!',
    turn: 'Try turning this one?',
    tooFull: 'Take one away?',
    allAsleep: 'All asleep. One cap off?',
    lastOne: 'After this mat, Pip rests.',
    capsFull: 'Three nightcaps are enough.',
    noRoom: 'It does not fit there.',
  },
  ...west,
  ...middle,
  ...asia,
};
