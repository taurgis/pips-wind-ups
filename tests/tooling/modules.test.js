/** Every module of docs/architecture.md section 2 exists and keeps its interface. */
import { moduleRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

const MODULES = {
  'core/session.js': ['createSession'],
  'core/solver.js': ['createSolver'],
  'render/scene/BoardScene.js': ['createBoard'],
  'input/TapInput.js': ['createTapInput'],
  'ui/play/index.js': ['createPlayUi'],
  'ui/home/index.js': ['createHome'],
  'ui/settings/index.js': ['createSettings'],
  'audio/index.js': ['createAudio'],
  'platform/store.js': ['loadStore', 'saveStore', 'exportSave', 'importSave', 'resetProgress', 'storageWorks'],
  'i18n/index.js': ['t', 'setLocale', 'detectLocale', 'registerMessages'],
  'render/engine/Engine.js': ['createEngine'],
  'render/shelf/ShelfView.js': ['createShelfView'],
};

moduleRules({ repo, modules: MODULES });
