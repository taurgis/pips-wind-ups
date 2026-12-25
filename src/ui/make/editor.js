/**
 * @file The screen around a mat that is being made: the tray, what Pip says of
 * the mat, Play, the hand, and a button over every tile for the keyboard and a
 * screen reader. The mat itself is the board in the canvas below; a finger goes
 * through to it, so the tile buttons take no finger.
 */

import { t } from '../../i18n/index.js';
import { handGrow } from '../../shared/hand.js';
import { el, nameToRead } from '../base/dom.js';
import { icon } from '../base/icons.js';

/**
 * The tray: the toys, the nightcap and the bin. A toy shows its model, the others a drawing.
 * @type {{ name: string, label: string, drawing?: import('../base/icons.js').IconName }[]}
 */
const TOOLS = [
  { name: 'robot', label: 'make.kind.robot' },
  { name: 'mouse', label: 'make.kind.mouse' },
  { name: 'train', label: 'make.kind.train' },
  { name: 'cap', label: 'make.nightcap', drawing: 'nightcap' },
  { name: 'bin', label: 'make.bin', drawing: 'bin' },
];
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** A tray that is narrower than this part of the screen stands at its side. */
const AT_SIDE = 0.5;
const GAP = 4;

/** What a screen reader hears of a tile. */
function tileName({ cell: [col, row], toy }) {
  const where = t('make.tile', { row: row + 1, col: col + 1 });
  if (!toy) return `${where}: ${t('make.free')}`;
  const what = `${where}: ${t(`make.kind.${toy.kind}`)}, ${t(`make.facing.${toy.dir}`)}`;
  return toy.sleep ? `${what}, ${t('make.asleep')}` : what;
}

/**
 * @param {Object} shown
 * @param {number} shown.n which place, from 1
 * @param {string} shown.tool the one in the hand
 * @param {Map<string, Node>} shown.pictures the toys of the tray, filled as they are drawn
 * @param {Object} callbacks
 */
export function createEditor({ n, tool, pictures }, callbacks) {
  let line = null;
  const tools = TOOLS.map(({ name, label, drawing }) => el('button', {
    class: `btn make-tool make-tool--${name}`, 'data-key': `tool-${name}`, 'aria-label': t(label),
    'aria-pressed': String(name === tool), onClick: () => callbacks.onTool(name),
  }, drawing ? [icon(drawing, 'make')] : [pictures.get(name) ?? el('span', {})]));
  const size = el('button', { class: 'btn make-size', 'data-key': 'size', onClick: callbacks.onResize });
  const text = el('span', { 'aria-live': 'polite' });
  const tick = icon('check', 'make');
  const speaker = icon('soundOn', 'make');
  const bubble = el('button', {
    class: 'card make-say', 'data-key': 'say',
    // Speech on iOS must start inside the tap itself.
    onClick: () => {
      if (callbacks.canReadAloud()) callbacks.onReadAloud(text.textContent);
      else callbacks.onPipSay(text.textContent, line?.mood);
    },
  }, [tick, speaker, text]);
  bubble.hidden = true;
  const play = el('button', { class: 'btn btn--primary make-play', 'data-key': 'make-play', onClick: callbacks.onPlay }, [
    icon('play', 'make'), el('span', { text: t('make.play') }),
  ]);
  const hand = el('div', { class: 'make-hand', 'aria-hidden': 'true' }, [icon('hand', 'make')]);
  hand.hidden = true;
  const grid = el('div', { class: 'make-tiles', role: 'group', 'aria-label': t('make.mat', { n }) });
  const top = el('div', { class: 'make-top' }, [
    el('button', { class: 'btn make-back', 'data-key': 'back', 'aria-label': t('make.back'), onClick: callbacks.onBack }, [icon('back', 'make')]),
    el('h1', { class: 'card make-label', text: t('make.mat', { n }) }),
    size,
  ]);
  const toolRow = el('div', { class: 'make-tools' }, tools);
  const tray = el('div', { class: 'make-tray' }, [toolRow, el('div', { class: 'make-go' }, [bubble, play])]);
  const node = el('div', { class: 'make' }, [grid, top, tray, hand]);

  let tiles = [];
  let cells = [];
  /** The tile the keyboard is on: the one Tab reaches. */
  let current = 0;

  function select(i, focus) {
    current = i;
    tiles.forEach((tile, j) => tile.setAttribute('tabindex', j === i ? '0' : '-1'));
    if (focus) tiles[i].focus();
  }

  function onKey(event) {
    const way = ARROWS[event.key];
    if (!way) return;
    event.preventDefault();
    const [col, row] = cells[current];
    const next = cells.findIndex(([c, r]) => c === col + way[0] && r === row + way[1]);
    if (next >= 0) select(next, true);
  }

  grid.addEventListener('keydown', onKey);

  return {
    node,
    focus: tools.find((button) => button.getAttribute('aria-pressed') === 'true'),
    tool(name) {
      tools.forEach((button, i) => button.setAttribute('aria-pressed', String(TOOLS[i].name === name)));
    },
    glow(name) {
      tools.forEach((button, i) => button.classList.toggle('is-glowing', TOOLS[i].name === name));
    },
    picture(name, picture) {
      const at = TOOLS.findIndex((entry) => entry.name === name);
      tools[at].replaceChildren(picture);
    },
    /**
     * @param {{ toys: number, resizable: boolean, larger: boolean }} mat
     *   `larger`: the button makes the mat larger, else smaller
     */
    mat({ toys, resizable, larger }) {
      play.disabled = !toys;
      size.disabled = !resizable;
      size.setAttribute('aria-label', t(larger ? 'make.bigger' : 'make.smaller'));
      size.replaceChildren(icon(larger ? 'grow' : 'shrink', 'make'));
    },
    /** The buttons over the tiles, kept while the mat keeps its size, so that the focus stays. */
    tiles(spots, { w, h }) {
      if (spots.length !== tiles.length) {
        tiles = spots.map(({ cell }, i) => el('button', {
          class: 'make-tile', 'data-key': `tile-${cell[0]}-${cell[1]}`,
          onClick: () => {
            select(i);
            callbacks.onTile(cells[i]);
          },
        }));
        grid.replaceChildren(...tiles);
        current = Math.min(current, spots.length - 1);
      }
      cells = spots.map((spot) => spot.cell);
      hand.style.setProperty('--grow', String(handGrow(w)));
      spots.forEach((spot, i) => {
        Object.assign(tiles[i].style, {
          left: `${spot.x - w / 2}px`, top: `${spot.y - h / 2}px`, width: `${w}px`, height: `${h}px`,
        });
        tiles[i].setAttribute('aria-label', tileName(spot));
      });
      select(current);
    },
    /** @param {{ key: string, mood: string, works?: boolean } | null} next */
    say(next) {
      line = next;
      const words = next ? t(next.key) : '';
      if (text.textContent !== words) {
        text.textContent = words;
        if (words) callbacks.onPipSay(words, next.mood);
      }
      bubble.hidden = !words;
      bubble.classList.toggle('is-working', Boolean(next?.works));
      tick.style.display = next?.works ? '' : 'none';
      const readable = callbacks.canReadAloud();
      nameToRead(bubble, readable ? t('make.readAloud') : null);
      speaker.style.display = readable ? '' : 'none';
    },
    /** @param {import('../../contracts.js').Point | null} point where the fingertip goes */
    point(point) {
      hand.hidden = !point;
      if (!point) return;
      hand.style.left = `${point.x}px`;
      hand.style.top = `${point.y}px`;
    },
    /**
     * What the screen's buttons take, for the camera of the board.
     * @param {import('../../contracts.js').Insets} base what the play screen keeps free
     * @returns {import('../../contracts.js').Insets}
     */
    insets(base) {
      const box = tray.getBoundingClientRect();
      // At the sides (a phone on its side) the columns are as wide as the play screen's.
      if (box.width < node.clientWidth * AT_SIDE) return base;
      return {
        ...base,
        top: Math.max(base.top, top.getBoundingClientRect().bottom + GAP),
        bottom: Math.max(base.bottom, node.clientHeight - box.top + GAP),
      };
    },
  };
}
