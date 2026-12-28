/**
 * The start screen, the rooms, the shelf, the settings and a level, opened on the built game on a
 * phone and a tablet, shared with the other games (pips-engine,
 * tools/check/screens.mjs). Run: npm run screens [-- webkit]
 */
import axe from 'axe-core';
import * as playwright from 'playwright';
import * as vite from 'vite';
import { screensCli } from 'pips-engine/check/screens.mjs';

// The level comes after a wave: without `until` a slow machine would check the start screen.
const screens = { start: null, rooms: 'rooms', shelf: 'shelf', settings: 'settings', play: { open: 'play', until: 'main.play' } };

await screensCli({ root: new URL('..', import.meta.url), playwright, vite, axe, screens });
