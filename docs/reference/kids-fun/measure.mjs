// node docs/reference/kids-fun/measure.mjs
// How far does a child get without thinking? For levels 1-40 (as they are) and the 160 drafts of level-plan.md.
// Uses the prototype rules of ../level-variety/, which give the same answers as src/core/ on levels 1-40.
import { readFileSync } from 'node:fs';
import { LEVELS } from '../../../src/levels/index.js';
import { bits, compile, solver } from '../level-variety/rules.mjs';

export const drafts = JSON.parse(readFileSync(new URL('../level-variety/drafts.json', import.meta.url)));
export const all = [
  ...LEVELS.slice(0, 40).map((level) => ({ id: level.id, level })),
  ...drafts.map(({ id, level, ideas }) => ({ id, level, ideas })),
];

/** One value per position, averaged over the taps `keep` allows. */
function walk(root, keep, here) {
  const memo = new Map();
  const visit = (r) => {
    if (!r.next?.length) return here(r, []);
    if (memo.has(r)) return memo.get(r);
    const next = keep(r);
    const v = here(r, next) + (next.length ? next.reduce((s, x) => s + visit(x.a), 0) / next.length : 0);
    memo.set(r, v);
    return v;
  };
  return visit(root);
}
const good = (r) => r.next.filter((x) => x.a.ok);

export function measure(level) {
  const C = compile(level);
  const { root } = solver(C);
  // The simple rule: "never wake a sleeper that cannot leave, unless every tap does".
  const kind = (r) => {
    const calm = r.next.filter((x) => !x.t.dozed);
    return calm.length ? calm : r.next;
  };
  const won = (r) => (r.next ? 0 : r.ok ? 1 : 0);
  const rule = walk(root, kind, won);
  // A guesser with today's Step back: a wrong tap is reported at once and never tried twice from the same position.
  const oops = walk(root, good, (r, g) => (r.next ? (r.next.length - g.length) / (g.length + 1) : 0));
  const taps = walk(root, good, (r) => (r.next?.length ? 1 : 0));
  const choices = walk(root, good, (r, g) => (r.next?.length && g.length < r.next.length ? 1 : 0));
  // Taps left after the last moment where something can go wrong.
  const free = new Map();
  const safe = (r) => {
    if (!r.next?.length) return true;
    if (free.has(r)) return free.get(r);
    const v = r.next.every((x) => x.a.ok && safe(x.a));
    free.set(r, v);
    return v;
  };
  const tail = walk(root, good, (r) => (r.next?.length && safe(r) ? 1 : 0));
  return { win: root.win, rule, oops, taps, choices, tail, start: root.next.length, toys: bits(C.all) };
}

const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = all.map((x) => ({ ...x, m: measure(x.level) }));
  const show = (name, from, to) => {
    const g = rows.filter((x) => x.id >= from && x.id <= to);
    const hard = g.filter((x) => x.m.win < 1 - 1e-9);
    const f = (k, l = g) => mean(l.map((x) => x.m[k])).toFixed(2);
    console.log(
      name.padEnd(10), `levels ${g.length}`, `can go wrong ${hard.length}`,
      `| random win ${f('win', hard)}`, `| simple rule win ${f('rule', hard)}`,
      `always ${hard.filter((x) => x.m.rule > 1 - 1e-9).length}/${hard.length}`,
      `| oops when guessing ${f('oops', hard)} max ${Math.max(...hard.map((x) => x.m.oops)).toFixed(2)}`,
      `| taps ${f('taps')} with a wrong choice ${f('choices')} safe at the end ${f('tail')}`,
    );
  };
  show('1-8', 1, 8); show('9-24', 9, 24); show('25-40', 25, 40); show('1-40', 1, 40);
  for (const [a, b] of [[41, 80], [81, 120], [121, 160], [161, 200], [41, 200]]) show(`${a}-${b}`, a, b);
  if (process.argv[2]) for (const x of rows) console.log(x.id, x.ideas?.join('+') ?? '', JSON.stringify(x.m, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
}
