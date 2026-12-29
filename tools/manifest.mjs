/**
 * @file The card of the installed game and what its worker keeps: vite.config.js hands both to VitePWA,
 * and tests/tooling/{manifest,brand}.test.js look at them. The shape of both is the shared engine's.
 */
import { manifest, offline } from 'pips-engine/page/install.mjs';

export const MANIFEST = manifest({
  folder: 'pips-wind-ups',
  name: "Pip's Wind-Ups",
  shortName: 'Wind-Ups',
  description: 'A 3D toy puzzle for children. No ads, no tracking, plays offline.',
  colour: '#f6e2bd',
  // What the browser shows before it installs the game (tools/brand/screenshots.mjs).
  screenshots: [
    { src: 'screenshots/level-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'A play mat full of wind-up toys' },
    { src: 'screenshots/start-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'Pip with some of the toys' },
    { src: 'screenshots/level-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'A level at the fairground' },
    { src: 'screenshots/shelf-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'The shelf that fills with toys' },
  ],
});

export const OFFLINE = offline({ kinds: ['js', 'css', 'html', 'png', 'svg', 'webp', 'woff2', 'txt'] });
