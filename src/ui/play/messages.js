/**
 * Pip's lines and the play screen. A line is at most six words. Dutch and English
 * are here, the other languages in the files beside this one.
 */
import asia from './messages-asia.js';
import middle from './messages-middle.js';
import west from './messages-west.js';

export default {
  nl: {
    level: 'Level {n}',
    inChest: '{count} van {total} in de kist',
    home: 'Naar het begin',
    undo: 'Stapje terug',
    restart: 'Opnieuw',
    readAloud: 'Lees voor',
    hooray: 'Hoera!',
    newToy: 'Nieuw op je plank!',
    allDone: 'Al het speelgoed is opgeruimd!',
    next: 'Volgende',
    again: 'Nog eens',
    tired: 'Pip is moe. Even rusten.',
    stuck: 'Oeps, die blijft slapen. Stapje terug?',
    sleeper: 'Rijd er vlak langs.',
    try: 'Probeer deze eens.',
    teach: {
      tap: 'Tik op speelgoed met een pijl.',
      bump: 'Dit speeltje kan nog niet weg.',
      look: 'Welk speeltje kan eerst weg?',
      wake: 'Rijd langs het slapende speeltje.',
      doze: 'Is de weg wel vrij?',
      two: 'Nu slapen er twee!',
      careful: 'Kijk goed wie eerst gaat.',
      chain: 'Eén tik, drie speeltjes?',
    },
  },
  en: {
    level: 'Level {n}',
    inChest: '{count} of {total} in the chest',
    home: 'To the start',
    undo: 'Step back',
    restart: 'Start over',
    readAloud: 'Read to me',
    hooray: 'Hooray!',
    newToy: 'New on your shelf!',
    allDone: 'All the toys are away!',
    next: 'Next',
    again: 'Again',
    tired: 'Pip is tired. Rest now.',
    stuck: 'Oops, still asleep. Step back?',
    sleeper: 'Drive right past it.',
    try: 'Try this one.',
    teach: {
      tap: 'Tap a toy with an arrow.',
      bump: 'Something is in the way.',
      look: 'Which toy can go first?',
      wake: 'Drive past the sleepy toy.',
      doze: 'Is its road clear yet?',
      two: 'Now two toys are asleep!',
      careful: 'Think who should go first.',
      chain: 'One tap, three toys?',
    },
  },
  ...west,
  ...middle,
  ...asia,
};
