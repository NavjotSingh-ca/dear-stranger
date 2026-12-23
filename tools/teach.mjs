// Finds the lessons. It hunts for wrong readings that still fit, and adds the example that rules out most of them, until one is left.
import { writeFileSync } from "node:fs";
import { learnMachine, learnNumbers, step as any, RULES } from "../src/stranger.js";
import { step } from "../src/machine.js";
let seed = 7;
const rnd = (n) => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return Math.floor((seed / 2 ** 32) * n);
};
const bits = (x) => Array.from({ length: 16 }, (_, i) => (x >> (15 - i)) & 1),
  tally = (n) => bits(0).map((_, i) => (i < n ? 1 : 0));

const counting = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 16],
  C = counting.map((n) => [[tally(n)], [bits(n)]]),
  adding = [
    [2, 3],
    [5, 4],
  ],
  A = (p) => p.map(([a, b]) => [[bits(a)], [bits(b)], [bits(a + b)]]);
for (let b = 16; b < 32768; b *= 2) adding.push([b, b]);
adding.push([12345, 6789]);
const num = learnNumbers(C, A(adding), 16);
if (num.fits.length !== 1 || num.worth[0] !== 32768) throw new Error("numbers still open");

const interesting = () =>
  [0, 1, 2, 3, 5, 9, 40, 1000, 65535, 65534, 65000, 32768, 32767, rnd(65536), rnd(65536), rnd(300)][rnd(16)];
function frame() {
  for (;;) {
    const m = Array.from({ length: 8 }, () => (rnd(2) ? rnd(9) : interesting())),
      pc = rnd(5);
    m[pc] = rnd(8);
    m[pc + 1] = rnd(8);
    m[pc + 2] = rnd(30);
    const t = Uint16Array.from(m),
      n = step(t, pc);
    return [
      [pc, ...m],
      [n, ...t],
    ];
  }
}
/** Do two rules always do the same? Tried on many random memories, also larger ones. */
const probes = Array.from({ length: 4000 }, () => {
  const n = rnd(2) ? 8 : 24;
  const m = Uint16Array.from({ length: n }, () => (rnd(3) ? rnd(n) : interesting())),
    pc = rnd(n - 3);
  m[pc] = rnd(n);
  m[pc + 1] = rnd(n);
  return [m, pc];
});
export function wrong(rules) {
  return rules.filter((r) =>
    probes.some(([m, pc]) => {
      const o = any(r, m, pc),
        t = Uint16Array.from(m),
        n = step(t, pc),
        l = r.layout;
      const x = Uint16Array.from(m);
      if (o.to < x.length) x[o.to] = o.r;
      return l.base || l.pcLast || o.pc !== n || x.some((v, i) => v !== t[i]);
    }),
  );
}
if (process.argv[1].endsWith("teach.mjs")) {
  const steps = [frame()],
    log = [];
  let left = learnMachine(steps, { keep: 3e5 });
  log.push({ examples: 0, readings: RULES }, { examples: 1, readings: left.count });
  console.log(1, left.count);
  for (;;) {
    let best = null;
    const tries = left.count > 1e5 ? 6 : 60;
    for (let k = 0; k < tries; k++) {
      const f = frame(),
        l = learnMachine([...steps, f], { keep: 3e5 });
      if (l.count && (!best || l.count < best.l.count)) best = { f, l };
    }
    steps.push(best.f);
    left = best.l;
    log.push({ examples: steps.length, readings: left.count });
    console.log(steps.length, left.count);
    if (left.count < 3000 && !wrong(left.left).length) break;
    if (steps.length > 30) throw new Error("stuck");
  }
  console.log(
    left.left
      .map((r) => JSON.stringify([r.layout, r.op, r.a, r.b, r.to, r.when, r.target, r.next]))
      .join("\n"),
  );
  const without = steps.map((_, i) => wrong(learnMachine(steps.filter((_, j) => j !== i)).left).length);
  console.log("wrong readings if one example is left out:", without);
  writeFileSync(
    new URL("../src/lessons.json", import.meta.url),
    JSON.stringify({
      counting,
      adding,
      taking: [
        [5, 3],
        [9, 2],
        [7, 2],
        [5, 2],
        [3, 2],
        [6, 6],
        [40, 15],
        [3, 5],
      ],
      places: [0, 1, 2, 3]
        .map((k) => [[9, 4, 7, 1], k])
        .concat([0, 2, 4, 5].map((k) => [[30, 5, 12, 8, 60, 2], k])),
      easy: easy(),
      steps: steps.map((s) => s[0]),
      log: withEasy(steps),
      same: left.count,
      without,
    }),
  );
}

/** Eight steps of a small program that takes 2 away from 9 again and again. Easy to see, but not enough: many rules fit them. */
function easy() {
  let s = [0, 7, 6, 3, 8, 8, 0, 9, 2, 0];
  return Array.from({ length: 8 }, () => {
    const now = s;
    s = after(s);
    return now;
  });
}
function after(s) {
  const m = Uint16Array.from(s.slice(1)),
    pc = step(m, s[0]);
  return [pc, ...m];
}
function withEasy(steps) {
  const first = easy().map((s) => [s, after(s)]);
  return [
    { examples: 0, readings: RULES },
    ...Array.from({ length: steps.length + 1 }, (_, k) => ({
      examples: first.length + k,
      readings: learnMachine([...first, ...steps.slice(0, k)]).count,
    })),
  ];
}
