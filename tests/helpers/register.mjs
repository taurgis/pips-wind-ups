/** Lets `node --test` import modules that Vite would resolve: CSS files and the PWA register. */
import { register } from 'node:module';

register('./vite-stubs.mjs', import.meta.url);
