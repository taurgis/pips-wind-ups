/**
 * The browser test is cut into parts that CI runs side by side: the matrix of
 * `.github/workflows/deploy.yml`. Without PIP_PART and PIP_PARTS there is one
 * part, which is the whole test with every level in one go.
 */

export function readPart(env = process.env) {
  const index = Number(env.PIP_PART || 1);
  const total = Number(env.PIP_PARTS || 1);
  if (!Number.isInteger(index) || !Number.isInteger(total) || index < 1 || index > total) {
    // Running nothing would look green.
    throw new Error(`no part ${env.PIP_PART} of ${env.PIP_PARTS}`);
  }
  return { index, total };
}

/**
 * `levels` cut into `total` runs of levels that follow each other and take about
 * as long: a level takes about as long as it has toys. With more parts than
 * levels, some runs are empty.
 */
export function cut(levels, total) {
  const runs = Array.from({ length: total }, () => []);
  const toys = levels.reduce((sum, level) => sum + level.toys.length, 0);
  let before = 0;
  for (const level of levels) {
    runs[Math.floor(((before + level.toys.length / 2) * total) / toys)].push(level);
    before += level.toys.length;
  }
  return runs;
}
