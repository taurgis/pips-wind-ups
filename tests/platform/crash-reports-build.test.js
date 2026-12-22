/** Only a build that can send crash reports carries the code that sends them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'vite';
import { root } from '../helpers/files.mjs';

/** Bundle the crash reports as the game's build would, and name the files that come out. */
async function filesBuiltWith(dsn) {
  process.env.VITE_SENTRY_DSN = dsn;
  const { output } = await build({
    root,
    configFile: false,
    envDir: false,
    logLevel: 'silent',
    build: {
      write: false,
      rolldownOptions: {
        input: join(root, 'src/platform/crash-reports.js'),
        preserveEntrySignatures: 'strict',
      },
    },
  });
  return output.map((file) => file.fileName);
}

const carriesSdk = (files) => files.some((name) => name.includes('crash-sdk'));

test('a build without a DSN has no crash-report code, a build with one has', async () => {
  assert.equal(carriesSdk(await filesBuiltWith('')), false);
  assert.equal(carriesSdk(await filesBuiltWith('https://publickey@o0.ingest.example/1')), true);
});
