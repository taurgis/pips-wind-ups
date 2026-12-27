/** What the buttons over the mat are called, for switches and screen readers: where a toy is, which one,
 *  which way it looks and whether it can go, and what a tap did. Short, and without verbs that would have
 *  to agree with a toy. Dutch and English are here, the other languages in the files beside this one. */
import asia from './board-messages-asia.js';
import middle from './board-messages-middle.js';
import west from './board-messages-west.js';

export default {
  nl: {
    board: 'Speelmat', stop: '{where}: {what}', where: 'Rij {row}, kolom {col}', list: ', ', join: '. ',
    way: { R: 'naar rechts', L: 'naar links', U: 'naar boven', D: 'naar onder' },
    free: 'kan weg', asleep: 'slaapt', deep: 'slaapt diep', half: 'half wakker', friend: 'met vriendje',
    gone: 'Weg: {toys}', woke: 'Wakker: {toys}', dozed: 'Weer in slaap: {toys}', capped: 'Eén mutsje af: {toys}',
    lulled: 'In slaap: {toys}', bump: 'Botst: {toy} tegen {other}',
    toy: {
      robot: 'robot', mouse: 'muis', train: 'trein', duck: 'eend', frog: 'kikker', horse: 'paard',
      ladybird: 'lieveheersbeestje', teapot: 'theepot', clock: 'wekker', music: 'muziekdoos', jack: 'duveltje',
    },
  },
  en: {
    board: 'Play mat', stop: '{where}: {what}', where: 'Row {row}, column {col}', list: ', ', join: '. ',
    way: { R: 'facing right', L: 'facing left', U: 'facing up', D: 'facing down' },
    free: 'can go', asleep: 'asleep', deep: 'fast asleep', half: 'half awake', friend: 'with a friend',
    gone: 'Gone: {toys}', woke: 'Awake: {toys}', dozed: 'Asleep again: {toys}', capped: 'One cap off: {toys}',
    lulled: 'Asleep: {toys}', bump: 'Bump: {toy} into {other}',
    toy: {
      robot: 'robot', mouse: 'mouse', train: 'train', duck: 'duck', frog: 'frog', horse: 'horse',
      ladybird: 'ladybird', teapot: 'teapot', clock: 'alarm clock', music: 'music box', jack: 'jack-in-the-box',
    },
  },
  ...west,
  ...middle,
  ...asia,
};
