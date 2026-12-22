/**
 * @file Which toy an achievement puts on the shelf (docs/fun-plan.md, R1 and
 * DS4), and what the shelf shows. All of it follows from the save: the tidied
 * sets from `solved`, the clever moments from `feats`, the toys from before
 * from `kept`.
 */

import { FEATS } from '../core/feats.js';
import {
  LEVELS_PER_SET, ROOM_TONES, SETS, levelAt, placeInSet, roomOf, roomOfSet,
} from '../shared/campaign.js';

const COLOURS = 6;

/** The toy of each room, and the colour of its first visit. Rooms 6 to 10 have no toy of their own yet. */
const ROOM_TOYS = [
  ['robot', 0], ['duck', 3], ['teapot', 4], ['ladybird', 1], ['horse', 5],
  ['duck', 0], ['teapot', 1], ['ladybird', 0], ['horse', 0], ['train', 1],
];

/** A robot, mouse or train for each clever moment. No set has the same kind in the same colour. */
const FEAT_TOYS = {
  own: ['train', 4], jack: ['robot', 1], hush: ['mouse', 2], parade: ['train', 0],
  wish: ['mouse', 1], plan: ['train', 5], think: ['mouse', 4], again: ['robot', 3],
};

const toneOfRoom = (room) => ROOM_TONES[(room - 1) % ROOM_TONES.length];

/** @param {number} set from 1: the room's own toy, in another colour on every visit */
export function setToy(set) {
  const { room, light } = SETS[set - 1];
  const [kind, first] = ROOM_TOYS[room - 1];
  return { kind, color: (first + (light - 1) * 2) % COLOURS };
}

/**
 * The toy of an achievement, as the card and the shelf show it.
 *
 * @param {import('../contracts.js').Earned} earned
 * @returns {{ key: string, kind: string, color: number, tone: string, line: string }} `line` is a message key
 */
export function prizeOf(earned) {
  if ('set' in earned) {
    const room = roomOfSet(earned.set);
    // Rooms 6 to 10 get their own line when they get their name (L6).
    const line = room <= ROOM_TONES.length ? `play.earned.done.${room}` : 'play.earned.room';
    return { key: `set:${earned.set}`, ...setToy(earned.set), tone: toneOfRoom(room), line };
  }
  const [kind, color] = FEAT_TOYS[earned.feat];
  return {
    key: earned.feat, kind, color, tone: toneOfRoom(FEATS.indexOf(earned.feat) + 1), line: `play.earned.line.${earned.feat}`,
  };
}

/* The toys a child had before: one for each level, as the game gave them then. */

const KINDS = ['robot', 'mouse', 'train'];
/** The shape each later room brought; the playroom had none of its own. */
const ROOM_KINDS = { 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' };
/** Places on a room's board (0 to 7) that held its own toy, so it led and ended the row. */
const OWN_PLACES = [0, 2, 4, 6, 7];

/** @param {number} levelId */
export function levelToy(levelId) {
  const room = roomOf(levelId);
  const own = OWN_PLACES.indexOf(placeInSet(levelId));
  if (ROOM_KINDS[room] && own >= 0) return { kind: ROOM_KINDS[room], color: (own + room) % COLOURS };
  return { kind: KINDS[(levelId - 1) % KINDS.length], color: (levelId - 1) % COLOURS };
}

/** @param {number[]} solved @returns {number[]} the sets with all eight levels solved */
export function tidiedSets(solved) {
  const done = new Set(solved);
  return SETS.map((_, i) => i + 1)
    .filter((set) => Array.from({ length: LEVELS_PER_SET }, (__, place) => levelAt(set, place)).every((id) => done.has(id)));
}

/**
 * @param {{ solved: number[], feats: string[], kept: number[], newest: import('../contracts.js').Earned | null }} save
 * @returns {import('../contracts.js').ShelfPage} `line` still a message key
 */
export function shelfPage({ solved, feats, kept, newest }) {
  return {
    rooms: tidiedSets(solved).map((set) => prizeOf({ set })),
    moments: feats.map((feat) => prizeOf({ feat })),
    before: kept.filter((level) => roomOf(level)).map((level) => ({
      key: `level:${level}`, level, ...levelToy(level), tone: toneOfRoom(roomOf(level)),
    })),
    newest: newest ? prizeOf(newest).key : null,
  };
}
