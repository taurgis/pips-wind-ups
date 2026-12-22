// The 20 new sets, as recipes. ideas per set: list of option bundles, rotated over the places.
export const SETS = [
  [6, 'Pond', 'frog', [['frog']]],
  [7, 'Playroom 2', '', [['frog'], [], ['frog', 'plates']]],
  [8, 'Workshop', 'clock', [['clock']]],
  [9, 'Bathroom 2', '', [['clock'], ['frog'], []]],
  [10, 'Toy shop', 'shape', [['shape'], ['shape', 'frog'], ['shape', 'clock']]],
  [11, 'Kitchen 2', '', [['plates', 'frog'], ['plates', 'shape'], ['plates']]],
  [12, 'Bedroom', 'music', [['music']]],
  [
    13,
    'Garden 2',
    '',
    [
      ['friends', 'clock'],
      ['friends', 'music'],
      ['friends', 'frog'],
    ],
  ],
  [14, 'Pond 2', '', [['frog', 'music'], ['frog'], ['frog', 'shape']]],
  [15, 'Fairground', 'jack', [['jack']]],
  [16, 'Attic 2', '', [['deep', 'clock'], ['deep', 'jack'], ['deep']]],
  [
    17,
    'Workshop 2',
    '',
    [
      ['clock', 'jack'],
      ['clock', 'frog'],
      ['music', 'clock'],
    ],
  ],
  [18, 'Playroom 3', '', [['music'], ['frog', 'jack'], ['shape', 'jack']]],
  [
    19,
    'Bedroom 2',
    '',
    [
      ['music', 'plates'],
      ['music', 'deep'],
      ['music', 'jack'],
    ],
  ],
  [20, 'Bathroom 3', '', [['jack'], ['frog', 'clock'], ['jack', 'frog']]],
  [
    21,
    'Toy shop 2',
    '',
    [
      ['shape', 'friends'],
      ['shape', 'music'],
      ['shape', 'deep'],
    ],
  ],
  [
    22,
    'Kitchen 3',
    '',
    [
      ['plates', 'jack'],
      ['plates', 'music'],
      ['plates', 'clock'],
    ],
  ],
  [
    23,
    'Fairground 2',
    '',
    [
      ['jack', 'deep'],
      ['jack', 'frog'],
      ['jack', 'music'],
    ],
  ],
  [
    24,
    'Garden 3',
    '',
    [
      ['friends', 'jack'],
      ['friends', 'frog', 'plates'],
      ['friends', 'music'],
    ],
  ],
  [
    25,
    'Attic 3',
    '',
    [
      ['deep', 'music', 'frog'],
      ['deep', 'clock', 'jack'],
      ['music', 'jack', 'plates'],
    ],
  ],
];
// place: mat, toys, sleepers, win band
export const PLACES = [
  { cols: 4, rows: 5, toys: [6, 7], sleep: [0, 1], win: [1, 1] },
  { cols: 5, rows: 6, toys: [8, 9], sleep: [1, 2], win: [0.65, 0.9] },
  { cols: 5, rows: 7, toys: [10, 11], sleep: [2, 3], win: [0.45, 0.7] },
  { cols: 4, rows: 4, toys: [6, 7], sleep: [1, 3], win: [0.4, 0.75] },
  { cols: 4, rows: 6, toys: [8, 9], sleep: [1, 2], win: [0.45, 0.7] },
  { cols: 5, rows: 7, toys: [11, 13], sleep: [2, 4], win: [0.3, 0.55] },
  { cols: 5, rows: 5, toys: [7, 9], sleep: [1, 3], win: [0.5, 0.8] },
  { cols: 5, rows: 7, toys: [11, 13], sleep: [4, 6], win: [0.6, 1], chain: 5 },
];
const h = (...x) => x;
export const SHAPES = {
  '5x7': [
    h([2, 3]),
    h([0, 0], [4, 0], [0, 6], [4, 6]),
    h([0, 3], [4, 3]),
    h([0, 0], [1, 0], [3, 6], [4, 6]),
    h([0, 3], [1, 3], [2, 3], [3, 3], [4, 3]),
  ],
  '5x6': [h([2, 2], [2, 3]), h([0, 0], [4, 0], [0, 5], [4, 5]), h([2, 0], [2, 5])],
  '5x5': [h([2, 2]), h([0, 0], [4, 0], [0, 4], [4, 4]), h([0, 0], [1, 0], [0, 1])],
  '4x6': [h([0, 0], [3, 5]), h([1, 2], [2, 2], [1, 3], [2, 3])],
  '4x5': [h([0, 0], [3, 0]), h([0, 4], [3, 0])],
  '4x4': [h([0, 0], [3, 3]), h([0, 0])],
};
