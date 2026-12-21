/**
 * Level tool. STUB for package A1, which adds `show` and `find` and the quality rules.
 * Run: npm run levels check
 */
import { compile } from '../src/core/rules.js';
import { createSolver } from '../src/core/solver.js';
import { LEVELS } from '../src/levels/index.js';

const command = process.argv[2] ?? 'check';
if (command !== 'check') {
  console.error(`"${command}" is not built yet (package A1). Use: npm run levels check`);
  process.exit(1);
}

const failures = LEVELS.filter((level) => !createSolver(compile(level)).analyse().solvable);
if (failures.length) {
  console.error(`Levels that cannot be solved: ${failures.map((level) => level.id).join(', ')}`);
  process.exit(1);
}
console.log(`LEVELS OK: ${LEVELS.length} level(s) can be solved`);
