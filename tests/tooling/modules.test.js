/** Every module of docs/architecture.md section 2 exists and keeps its interface. */
import test from 'node:test';
import assert from 'node:assert/strict';

const MODULES = {
  '../../src/core/session.js': ['createSession'],
  '../../src/core/solver.js': ['createSolver'],
  '../../src/render/scene/BoardScene.js': ['createBoard'],
  '../../src/input/TapInput.js': ['createTapInput'],
  '../../src/ui/play/index.js': ['createPlayUi'],
  '../../src/ui/home/index.js': ['createHome'],
  '../../src/ui/settings/index.js': ['createSettings'],
  '../../src/audio/index.js': ['createAudio'],
  '../../src/audio/read-aloud.js': ['createReader'],
  '../../src/platform/store.js': ['loadStore', 'saveStore', 'exportSave', 'importSave', 'resetProgress', 'storageWorks'],
  '../../src/i18n/index.js': ['t', 'setLocale', 'detectLocale', 'registerMessages', 'onLocale'],
  '../../src/render/engine/Engine.js': ['createEngine'],
  '../../src/render/shelf/ShelfView.js': ['createShelfView'],
};

for (const [path, names] of Object.entries(MODULES)) {
  test(`${path.replace('../../', '')} exports ${names.join(', ')}`, async () => {
    const module = await import(path);
    for (const name of names) assert.equal(typeof module[name], 'function', name);
  });
}
