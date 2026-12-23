// The stranger. It gets one long row of marks (0 and 1) and nothing else.
// It must not import anything from the writer: everything it knows about the file, it has to find out here.
//
// What the stranger can do before it starts (ASSUMPTIONS in the README): see marks, notice what repeats, notice gaps,
// calculate, and try out simple rules until one fits every example.

/** Step 0: is the whole message there more than once? Then the copies can repair each other: most of them win. */
export function findCopies(marks, { max = 9 } = {}) {
  const n = marks.length,
    share = marks.reduce((a, b) => a + b, 0) / n,
    chance = share * share + (1 - share) * (1 - share);
  let best = { copies: 1, alike: 0 };
  // how alike all the copies are, above chance. A few marks may be missing at the end, where they are easily lost.
  const alike = (k, p, hop) => {
    let sum = 0;
    for (let a = 0; a < k; a++)
      for (let b = a + 1; b < k; b++) {
        let same = 0,
          all = 0;
        for (let i = 0; b * p + i < n && i < p; i += hop) {
          same += marks[a * p + i] === marks[b * p + i] ? 1 : 0;
          all++;
        }
        sum += (same / all - chance) / (1 - chance);
      }
    return sum / ((k * (k - 1)) / 2);
  };
  for (let k = 2; k <= max; k++)
    for (let p = Math.ceil(n / k); p <= n / k + 40 && p > 40; p++)
      if (alike(k, p, n > 1e5 ? 37 : 1) > Math.max(0.25, best.alike)) {
        const now = alike(k, p, 1);
        if (now > 0.25 && now > best.alike) best = { copies: k, alike: now, size: p };
      }
  // a larger piece of the end is missing: find the distance by a piece that comes back
  if (best.alike < 0.8 && n > 5000)
    for (const h of cameBack(marks))
      for (const p of [h[1] - h[0], h[2] - h[1]]) {
        if (3 * p < n * 0.97) continue;
        const now = alike(3, p, 1);
        if (now > 0.25 && now > best.alike) best = { copies: 3, alike: now, size: p };
      }
  if (best.copies === 1) return { copies: 1, repaired: 0, marks };
  const k = best.copies,
    p = best.size,
    out = new Array(p);
  let repaired = 0;
  for (let i = 0; i < p; i++) {
    let c = 0;
    for (let a = 0; a < k; a++) c += marks[a * p + i] ?? 0;
    out[i] = c * 2 > k ? 1 : 0;
    if (c && c !== k) repaired++;
  }
  return { copies: k, repaired, marks: out };
}

/** Look for pieces that are there three times, about a third of the file apart. The file is seen as a ring when `m` holds it twice. */
function* cameBack(m, n = m.length) {
  const near = Math.round(n / 3),
    P = 360;
  let sent = 0;
  for (let at = 1000; at < near && sent < 5; at += 2503) {
    let sum = 0;
    for (let k = 0; k < P; k++) sum += m[at + k];
    if (sum < 60) continue;
    const h = [];
    for (let i = at; i + P <= n; i++) {
      let bad = 0,
        k = 0;
      for (; k < P && bad < 20; k++) bad += m[at + k] ^ m[i + k];
      if (k === P && bad < 20) {
        h.push(i);
        i += P;
      }
    }
    if (
      h.length === 3 &&
      Math.abs(h[1] - h[0] - near) < near / 3 &&
      Math.abs(h[2] - h[1] - near) < near / 3
    ) {
      sent++;
      yield h;
    }
  }
}

/** When marks were cut out or added, the copies are no longer in step. Find three copies by a piece that comes back, then walk through all three
 *  at once, from that piece until it comes back again. Where one copy leaves the other two, look how far it has to move to be in step again.
 *  Gives one or two proposals, because the place where the file begins may be damaged too. */
function lineUp(once) {
  const n = once.length,
    m = new Uint8Array(2 * n);
  m.set(once);
  m.set(once, n); // after the end comes the beginning again
  const near = Math.round(n / 3),
    from = cameBack(m, n).next().value;
  if (!from) return [];
  const p = [...from],
    out = [],
    L = 192,
    most = Math.round(L * 0.94),
    share = (i, j) => {
      let bad = 0;
      for (let k = 0; k < L; k++) {
        bad += m[i + k] ^ m[j + k];
        if (bad > L / 4) return 0;
      }
      return L - bad;
    };
  let repaired = 0,
    moved = 0,
    wrap = -1,
    late = -1,
    quiet = 0;
  while (p[0] < from[1] && out.length < near * 1.6) {
    if (wrap < 0 && p[2] >= n) wrap = late = out.length;
    const x = m[p[0]],
      y = m[p[1]],
      z = m[p[2]],
      win = x + y + z > 1 ? 1 : 0;
    if ((x === y && y === z) || quiet > 0) {
      quiet--;
      if (x !== y || y !== z) repaired++;
      out.push(win);
      p[0]++;
      p[1]++;
      p[2]++;
      continue;
    }
    repaired++;
    const same = [share(p[1], p[2]), share(p[0], p[2]), share(p[0], p[1])];
    let shift = 0;
    if (Math.min(...same) < most) {
      const odd = same.indexOf(Math.max(...same)),
        [a, b] = [0, 1, 2].filter((i) => i !== odd);
      let best = most - 1;
      const look = (d) => {
        const s =
          d > 0
            ? Math.min(share(p[a] + d, p[odd]), share(p[b] + d, p[odd]))
            : Math.min(share(p[a], p[odd] - d), share(p[b], p[odd] - d));
        if (s > best) {
          best = s;
          shift = d;
        }
      };
      if (same[odd] >= most) {
        for (let d = 1; d <= 100; d++) {
          look(d);
          look(-d);
        }
        for (let d = 101; !shift && d < near / 2; d++) {
          look(d);
          if (d < 4000) look(-d);
        }
      }
      if (shift) {
        moved++;
        const edge = wrap >= 0 && out.length - wrap < 400;
        if (shift > 0) {
          for (let k = 0; k < shift; k++) out.push(m[p[a] + k]);
          p[a] += shift;
          p[b] += shift;
          if (edge) late = wrap + shift;
        } else p[odd] -= shift;
        continue;
      }
      quiet = same[odd] >= most ? 40 : 0; // no way to get in step here: go on with most votes for a while
    }
    out.push(win);
    p[0]++;
    p[1]++;
    p[2]++;
  }
  return [...new Set([wrap, late])]
    .filter((s) => s >= 0)
    .map((s) => ({ copies: 3, repaired, moved, marks: [...out.slice(s), ...out.slice(0, s)] }));
}

/** Step 1: how long is a row? The shortest length at which every row that has marks at all, has one in the same column. */
export function findRows(marks, { max = 80 } = {}) {
  const n = marks.length;
  let w = 0,
    tried = 0;
  for (let t = 4; t <= max && !w; t++) {
    const seen = new Uint32Array(t);
    let real = 0;
    tried++;
    for (let i = 0; i + t <= n; i += t) {
      let any = 0;
      for (let c = 0; c < t; c++)
        if (marks[i + c]) {
          any = 1;
          seen[c]++;
        }
      real += any;
    }
    if (real > 8 && seen.some((s) => s === real) && seen.some((s) => s < real)) w = t;
  }
  if (!w) throw new Error("No row length stands out");
  const rows = [];
  for (let i = 0; i + w <= n; i += w) rows.push(marks.slice(i, i + w));
  // columns that never change inside marked rows only show where a row starts
  const real = rows.filter((r) => r.some((x) => x)),
    keep = [];
  for (let c = 0; c < w; c++) {
    const s = real.reduce((a, r) => a + r[c], 0);
    if (s > 0 && s < real.length) keep.push(c);
  }
  return {
    width: w,
    tried,
    rows: rows.map((r) => (r.some((x) => x) ? keep.map((c) => r[c]) : null)),
    data: keep.length,
  };
}

/** Step 2: gaps. One empty row parts, two empty rows part examples, three empty rows part chapters. The stranger only notices that there are three sizes. */
export function findGaps(rows) {
  const chapters = [[[[]]]];
  let gap = 0;
  const sizes = new Set();
  for (const r of rows) {
    if (!r) {
      gap++;
      continue;
    }
    if (gap) {
      sizes.add(gap);
      const ch = chapters.at(-1);
      if (gap >= 3) chapters.push([[[]]]);
      else if (gap === 2) ch.push([[]]);
      else ch.at(-1).push([]);
      gap = 0;
    }
    chapters.at(-1).at(-1).at(-1).push(r);
  }
  return { chapters, sizes: [...sizes].sort() };
}

/** Exact elimination with big fractions. Gives the only solution, or how many unknowns stay open. */
function solve(eqs, n) {
  const gcd = (a, b) => {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a;
  };
  const m = eqs.map((e) => e.map(BigInt));
  let row = 0;
  const pivots = [];
  for (let c = 0; c < n && row < m.length; c++) {
    const p = m.findIndex((e, i) => i >= row && e[c] !== 0n);
    if (p < 0) continue;
    [m[row], m[p]] = [m[p], m[row]];
    for (let i = 0; i < m.length; i++)
      if (i !== row && m[i][c] !== 0n) {
        const a = m[row][c],
          b = m[i][c];
        let g = 0n;
        m[i] = m[i].map((x, j) => x * a - m[row][j] * b);
        for (const x of m[i]) g = gcd(g, x);
        if (g > 1n) m[i] = m[i].map((x) => x / g);
      }
    pivots.push(c);
    row++;
  }
  if (m.some((e) => e.slice(0, n).every((x) => x === 0n) && e[n] !== 0n)) return { ok: false };
  if (pivots.length < n) return { ok: true, open: n - pivots.length };
  return { ok: true, open: 0, values: pivots.map((_, i) => Number(m[i][n]) / Number(m[i][i])) };
}

/** Step 3: what is each column worth? Chapter 1 shows an amount of marks next to its number. Chapter 2 shows two numbers and a third. */
export function learnNumbers(counting, adding, n) {
  const count = (r) => r.reduce((a, b) => a + b, 0);
  const eq1 = counting.map(([[amount], [number]]) => [...number, count(amount)]);
  const ways = {
      "third = first + second": [1, 1],
      "third = first - second": [1, -1],
      "third = second - first": [-1, 1],
    },
    fits = [];
  const after = solve(eq1, n);
  for (const [name, [x, y]] of Object.entries(ways)) {
    const s = solve(
      [...eq1, ...adding.map(([[a], [b], [c]]) => [...a.map((v, i) => x * v + y * b[i] - c[i]), 0])],
      n,
    );
    if (s.ok && s.open === 0 && new Set(s.values).size === n) fits.push({ name, worth: s.values });
  }
  return { openAfterCounting: after.open, tried: Object.keys(ways).length, fits, worth: fits[0]?.worth };
}

// ---- Step 4: the machine -------------------------------------------------------------------------------------
// Chapter 3 shows a list of numbers before and after one step. The stranger tries every rule it can build from these parts.
const M = 0xffff,
  neg = (x) => x > 0x7fff;
const LOOK = ["itself", "at that place", "at the place found at that place"];
export const DO = {
  "a+b": (a, b) => a + b,
  "a-b": (a, b) => a - b,
  "a and b": (a, b) => a & b,
  "a or b": (a, b) => a | b,
  "a xor b": (a, b) => a ^ b,
  "not (a and b)": (a, b) => ~(a & b),
  "not (a or b)": (a, b) => ~(a | b),
  "a*b": (a, b) => Math.imul(a, b),
  a: (a) => a,
  "not a": (a) => ~a,
  "-a": (a) => -a,
  "a-b-1": (a, b) => a - b - 1,
  "a+b+1": (a, b) => a + b + 1,
  "-a-b": (a, b) => -a - b,
  smaller: (a, b) => Math.min(a, b),
  larger: (a, b) => Math.max(a, b),
  difference: (a, b) => Math.abs(a - b),
  "a-b, not under 0": (a, b) => Math.max(0, a - b),
  "half of a": (a) => a >> 1,
  average: (a, b) => (a + b) >> 1,
};
const one = {
  "=0": (x) => x === 0,
  "not 0": (x) => x !== 0,
  "<0": neg,
  "<=0": (x) => neg(x) || x === 0,
  ">0": (x) => !neg(x) && x !== 0,
  ">=0": (x) => !neg(x),
  "=1": (x) => x === 1,
  odd: (x) => x & 1,
  even: (x) => !(x & 1),
  ">1": (x) => x > 1 && !neg(x),
  "is all ones": (x) => x === M,
};
const two = {
  "a=b": (a, b) => a === b,
  "a not b": (a, b) => a !== b,
  "a<b": (a, b) => a < b,
  "a<=b": (a, b) => a <= b,
  "a>b": (a, b) => a > b,
  "a>=b": (a, b) => a >= b,
};
export const WHEN = { always: () => true, never: () => false };
for (const [k, f] of Object.entries(one)) {
  WHEN["result " + k] = (a, b, r) => f(r);
  WHEN["a " + k] = (a) => f(a);
  WHEN["b " + k] = (a, b) => f(b);
}
for (const [k, f] of Object.entries(two)) WHEN[k] = f;
const OPERANDS = 4,
  PLACES = [];
for (let i = 0; i < OPERANDS; i++) for (let d = 0; d < 3; d++) PLACES.push([i, d]);
const TARGETS = PLACES.flatMap((p) => [
  [...p, 0],
  [...p, 1],
]); // jump to it, or that many further
const NEXT = [0, 1, 2, 3, 4, 5, 6, 7, 8],
  LAYOUTS = [];
for (const pcLast of [false, true]) for (const base of [0, 1, -1]) LAYOUTS.push({ pcLast, base });
export const RULES =
  LAYOUTS.length *
  PLACES.length *
  PLACES.length *
  PLACES.length *
  Object.keys(DO).length *
  Object.keys(WHEN).length *
  TARGETS.length *
  NEXT.length;

const state = (part, l) =>
  l.pcLast ? { pc: part.at(-1), m: part.slice(0, -1) } : { pc: part[0], m: part.slice(1) };
const at = (m, i, l) => m[(i - l.base) & M] ?? 0;
const value = (m, pc, [i, d], l) => {
  let x = at(m, pc + i, l);
  while (d--) x = at(m, x, l);
  return x;
};
const placeOf = (m, pc, [i, d], l) => {
  let x = pc + i;
  while (d-- > -1) x = at(m, x, l);
  return x & M;
}; // operand, or what it points to

function* effects() {
  for (const layout of LAYOUTS)
    for (const to of PLACES)
      for (const a of PLACES) for (const b of PLACES) for (const op in DO) yield { layout, to, a, b, op };
}
function effectFits(e, ex) {
  const { layout: l } = e,
    s = state(ex[0], l),
    t = state(ex[1], l);
  if (s.pc === undefined) return false;
  const r = DO[e.op](value(s.m, s.pc, e.a, l), value(s.m, s.pc, e.b, l)) & M,
    to = (placeOf(s.m, s.pc, e.to, l) - l.base) & M;
  if (to >= s.m.length) return false;
  for (let i = 0; i < s.m.length; i++) if ((i === to ? r : s.m[i]) !== t.m[i]) return false;
  return true;
}
function controlFits(e, c, ex) {
  const { layout: l } = e,
    s = state(ex[0], l),
    t = state(ex[1], l),
    a = value(s.m, s.pc, e.a, l),
    b = value(s.m, s.pc, e.b, l),
    r = DO[e.op](a, b) & M;
  const jump = value(s.m, s.pc, c.target, l) + (c.target[2] ? s.pc : 0);
  return ((WHEN[c.when](a, b, r) ? jump : s.pc + c.next) & M) === t.pc;
}
/** Every rule that fits all examples. */
export function learnMachine(examples, { keep = 5000 } = {}) {
  const controls = [];
  for (const when in WHEN)
    for (const target of TARGETS) for (const next of NEXT) controls.push({ when, target, next });
  const left = [];
  let effectsLeft = 0,
    count = 0;
  for (const e of effects()) {
    if (!examples.every((x) => effectFits(e, x))) continue;
    effectsLeft++;
    for (const c of controls)
      if (examples.every((x) => controlFits(e, c, x))) {
        count++;
        if (left.length < keep) left.push({ ...e, ...c });
      }
  }
  return { tried: RULES, count, effectsLeft, left };
}
/** One step of any rule. */
export function step(rule, m, pc) {
  const l = rule.layout,
    a = value(m, pc, rule.a, l),
    b = value(m, pc, rule.b, l),
    r = DO[rule.op](a, b) & M,
    jump = value(m, pc, rule.target, l) + (rule.target[2] ? pc : 0),
    to = (placeOf(m, pc, rule.to, l) - l.base) & M;
  return { to, r, pc: (WHEN[rule.when](a, b, r) ? jump : pc + rule.next) & M };
}
export function inWords(r) {
  const nth = ["1st", "2nd", "3rd", "4th"],
    w = ([i, d]) =>
      [
        "the " + nth[i] + " number",
        "the number at the place the " + nth[i] + " number points to",
        "the number two places on from the " + nth[i],
      ][d];
  return {
    a: w(r.a),
    b: w(r.b),
    result: r.op,
    writeTo:
      "the place the " + nth[r.to[0]] + " number points to" + (r.to[1] ? ", " + r.to[1] + " further" : ""),
    jumpWhen: r.when,
    jumpTo: (r.target[2] ? "that many further than " : "") + w(r.target),
    else: "go " + r.next + " further",
  };
}

/** Step 5: run it until nothing changes any more. Fast path for a rule, compiled once. */
export function run(rule, start, { limit = 4e8, size = 65536 } = {}) {
  const l = rule.layout,
    s = state(start, l),
    m = new Uint16Array(size);
  m.set(s.m);
  let pc = s.pc,
    steps = 0,
    top = s.m.length;
  const rd = ([i, d], pc) => {
      let x = m[(pc + i - l.base) & M];
      while (d--) x = m[(x - l.base) & M];
      return x;
    },
    op = DO[rule.op],
    when = WHEN[rule.when];
  for (; steps < limit; steps++) {
    const a = rd(rule.a, pc),
      b = rd(rule.b, pc),
      r = op(a, b) & M;
    let to = (pc + rule.to[0]) & M,
      d = rule.to[1];
    while (d-- > -1) to = m[(to - l.base) & M];
    to = (to - l.base) & M;
    const jump = rd(rule.target, pc) + (rule.target[2] ? pc : 0),
      next = (when(a, b, r) ? jump : pc + rule.next) & M;
    if (next === pc && m[to] === r) break;
    m[to] = r;
    if (r && to >= top) top = to + 1;
    pc = next;
  }
  return { memory: m, pc, steps, top, stopped: steps < limit };
}

/** Everything, from marks to picture. Calls tell(name, facts) after each step. */
export function readLetter(marks, tell = () => {}) {
  // First as it is. If that makes no sense, perhaps marks are missing: bring the copies back in step and try again.
  let why = null;
  for (const t of [() => [findCopies(marks)], () => lineUp(marks)])
    for (const c of t()) {
      const said = [];
      try {
        const r = readOnce(c, (k, v) => said.push([k, v]));
        for (const x of said) tell(...x);
        return r;
      } catch (e) {
        why ??= e;
      }
    }
  throw why;
}
function readOnce(c, tell) {
  tell("copies", c);
  const r = findRows(c.marks);
  tell("rows", r);
  const { chapters, sizes } = findGaps(r.rows);
  tell("gaps", { chapters: chapters.map((c) => c.length), sizes });
  if (chapters.length < 5) throw new Error("Some chapters of the letter are missing");
  // Between the sums and the machine: taking away, and places in a list. Older letters do not have these two.
  const [counting, adding, ...rest] = chapters,
    three = (c) => c.every((ex) => ex.length === 3),
    taking = three(rest[0]) ? rest.shift() : null,
    places = three(rest[0]) ? rest.shift() : null;
  if (rest.length < 3) throw new Error("Some chapters of the letter are missing");
  const [steps, practice, ...more] = rest,
    at = more.findIndex((c) => c.length === 1 && c[0].length === 2),
    letter = more.splice(at < 0 ? more.length - 1 : at, 1)[0]; // one long example: a start, and how its end begins

  const num = learnNumbers(counting, adding, r.data);
  if (num.fits.length !== 1)
    throw new Error(
      num.fits.length ? "The numbers can be read in more than one way" : "No way to read the numbers fits",
    );
  tell("numbers", { ...num, counting: counting.length, adding: adding.length });
  const val = (row) => row.reduce((a, b, i) => a + b * num.worth[i], 0),
    nums = (ch) => ch.map((ex) => ex.map((p) => p.map(val)));
  if (taking || places) {
    const away = nums(taking ?? []),
      lists = nums(places ?? []);
    if (!away.every(([[a], [b], [c]]) => ((a - b) & M) === c))
      throw new Error("The third number is not what is left");
    if (!lists.every(([list, [k], [v]]) => list[k] === v))
      throw new Error("The numbers do not show places in the lists");
    tell("lists", { taking: away.length, places: lists.length });
  }
  const st = nums(steps),
    mac = learnMachine(st);
  if (!mac.count) throw new Error("No rule fits the machine");
  tell("machine", { ...mac, examples: st.length, words: inWords(mac.left[0]) });
  const works = (rule, [start, end]) => {
    const o = run(rule, start, { limit: 1e7 }),
      got = [o.pc, ...o.memory.subarray(0, end.length - 1)];
    return o.stopped && end.every((x, i) => (rule.layout.pcLast ? [...got.slice(1), got[0]] : got)[i] === x);
  };
  const pr = nums(practice),
    passing = mac.left.filter((rule) => pr.every((p) => works(rule, p)));
  if (!passing.length) throw new Error("The practice runs come out wrong");
  tell("practice", { runs: pr.length, passing: passing.length });
  const [start, begin] = nums(letter)[0],
    t0 = Date.now(),
    o = run(passing[0], start);
  if (!o.stopped) throw new Error("The letter's program does not stop");
  // the last part shows how the result begins: find it, and take everything from there on
  let from = -1;
  for (let i = start.length - 1; i < o.top && from < 0; i++)
    if (begin.every((x, k) => o.memory[i + k] === x)) from = i;
  if (from < 0) throw new Error("The result does not begin as the letter promised");
  const out = o.memory.slice(from, o.top);
  tell("letter", { steps: o.steps, ms: Date.now() - t0, words: out.length });
  const bits = [];
  for (const x of out) {
    let rest = x;
    const byWorth = num.worth.map((w, i) => [w, i]).sort((a, b) => b[0] - a[0]),
      row = new Array(r.data).fill(0);
    for (const [w, i] of byWorth)
      if (rest >= w) {
        row[i] = 1;
        rest -= w;
      }
    bits.push(...row);
  }
  const pic = pictureWidth(bits, r.data);
  tell("picture", pic);
  const [pictures, changes, questions, names, message] = more; // chapters about words, if there are any: see understand.js
  return {
    ...pic,
    bits,
    rule: passing[0],
    left: mac.count,
    value: val,
    language: more.length === 5 ? { pictures, changes, questions, names, message } : null,
  };
}
/** Step 6: the result is marks again. How wide is it? Rows of a picture look like the row above, so try each width. */
export function pictureWidth(bits, unit) {
  const n = bits.length;
  let best = null;
  for (let w = unit; w <= Math.min(unit * 64, n / 4); w += unit) {
    let same = 0;
    for (let i = w; i < n; i++) same += bits[i] === bits[i - w] ? 1 : 0;
    const s = same / (n - w);
    if (!best || s > best.s + 1e-3) best = { w, s };
  }
  return { width: best.w, height: Math.ceil(n / best.w), alike: best.s };
}
