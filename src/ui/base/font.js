/**
 * @file Asks for the heading face as soon as the game starts, so that it has
 * arrived before the first screen is drawn and no text changes shape in sight.
 */

// The two letters are one of each file: Latin and extended Latin.
if (typeof document !== 'undefined') document.fonts?.load('800 1em "Bricolage Grotesque Variable"', 'Aą')?.catch(() => {});
