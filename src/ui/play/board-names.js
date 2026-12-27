/**
 * @file Every toy on the mat, with its name, for the buttons over the board
 * (switches, screen readers, Tab). A name says where the toy is, which one it
 * is, which way it looks and what a child can see of it: asleep, with a friend,
 * and whether it can go (it carries a chevron then). Never what would solve it.
 */

import { registerMessages, t } from '../../i18n/index.js';
import messages from './board-messages.js';

registerMessages('board', messages);

/** @typedef {import('../../contracts.js').Level} Level */
/** @typedef {import('../../contracts.js').Position} Position */
/** @typedef {import('../../contracts.js').Outcome} Outcome */
/** @typedef {{ id: string, x: number, y: number, name: string, toy: number }} BoardStop */

const has = (/** @type {number} */ mask, /** @type {number} */ i) => Boolean((mask >> i) & 1);
const list = (/** @type {string[]} */ words) => words.join(t('board.list'));
const toyName = (/** @type {Level} */ level, /** @type {number} */ i) => t(`board.toy.${level.toys[i].kind}`);
const toyNames = (/** @type {Level} */ level, /** @type {number[]} */ toys) => list([...new Set(toys)].map((i) => toyName(level, i)));

/** @param {Level} level @param {Position} position @param {number} i @param {boolean} free */
function describe(level, position, i, free) {
  const toy = level.toys[i];
  const words = [toyName(level, i), t(`board.way.${toy.dir}`)];
  if (has(position.lulled, i)) words.push(t('board.asleep'));
  else if (toy.sleep) words.push(t(toy.sleep < 2 ? 'board.asleep' : has(position.stirred, i) ? 'board.half' : 'board.deep'));
  if (toy.pair !== undefined) words.push(t('board.friend'));
  if (free) words.push(t('board.free'));
  return list(words);
}

/**
 * @param {Object} now
 * @param {Level} now.level
 * @param {Position} now.position
 * @param {number[]} now.canGo the toys that carry a chevron
 * @param {(toy: number) => { x: number, y: number }} now.at where a toy is on the screen
 * @returns {BoardStop[]} in reading order: the mat row by row
 */
export function boardStops({ level, position, canGo, at }) {
  return level.toys.map((_, i) => i)
    .filter((i) => !has(position.gone, i))
    .sort((a, b) => level.toys[a].at[1] - level.toys[b].at[1] || level.toys[a].at[0] - level.toys[b].at[0])
    .map((toy) => {
      const [col, row] = level.toys[toy].at;
      const name = t('board.stop', {
        where: t('board.where', { row: row + 1, col: col + 1 }), what: describe(level, position, toy, canGo.includes(toy)),
      });
      return { id: `toy-${toy}`, ...at(toy), name, toy };
    });
}

/**
 * What a tap did, in words. Nothing for a tap on a sleeper: Pip says what to do then.
 * @param {Level} level @param {Outcome} outcome
 */
export function happened(level, outcome) {
  if (outcome.type === 'blocked') {
    const other = outcome.by < 0 ? t('board.toy.jack') : toyName(level, outcome.by);
    return t('board.bump', { toy: toyName(level, outcome.toy), other });
  }
  if (outcome.type !== 'drive') return '';
  const drivers = outcome.steps.flatMap((step) => (step.kind === 'drive' ? step.drivers : []));
  const gone = drivers.map((driver) => driver.toy);
  const met = drivers.flatMap((driver) => driver.wakes);
  const by = (/** @type {string} */ effect) => met.filter((wake) => wake.effect === effect).map((wake) => wake.toy);
  const dozed = outcome.steps.flatMap((step) => (step.kind === 'doze' ? [step.toy] : []));
  const said = [['gone', gone], ['woke', by('awake').filter((toy) => !gone.includes(toy) && !dozed.includes(toy))],
    ['dozed', dozed], ['capped', by('cap')], ['lulled', by('lull')]];
  return said.filter(([, toys]) => toys.length)
    .map(([key, toys]) => t(`board.${key}`, { toys: toyNames(level, /** @type {number[]} */ (toys)) }))
    .join(t('board.join'));
}
