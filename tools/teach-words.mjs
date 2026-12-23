// Finds the pictures that teach the words. For each word it lists every meaning the stranger could give it, and adds the pair of pictures
// (one that fits the sentence, one that does not) that rules out most of them, until one meaning is left.
import { writeFileSync } from "node:fs";
import { W, H, VOCABULARY, code, draw, possible, isTrue, sprite } from "../src/words.js";
import {
  see,
  pairUp,
  tools,
  meanings,
  sameMeaning,
  holds,
  waysOf,
  AMOUNT,
  understand,
} from "../src/understand.js";
let seed = +(process.env.SEED ?? 11);
const rnd = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  },
  pick = (l) => l[rnd(l.length)];
const NOUN = ["circle", "square", "triangle", "person"],
  SIZE = ["big", "small"],
  FILL = ["full", "empty"];
let next = 1;
const thing = () => {
  const kind = pick(NOUN),
    o = { id: next++, kind, big: rnd(5) < 2, empty: kind !== "person" && rnd(2) === 1 },
    s = sprite(o);
  return { ...o, x: rnd(W - s[0].length + 1), y: rnd(H - s.length + 1) };
};
function scene(n = 1 + rnd(4)) {
  for (;;) {
    const l = rnd(4)
      ? []
      : [
          {
            id: next++,
            kind: pick(["circle", "square"]),
            big: true,
            empty: true,
            x: rnd(W - 9),
            y: rnd(H - 9),
          },
        ];
    for (let t = 0; t < 60 && l.length < n; t++) {
      let o = thing();
      const room = l.find((b) => b.empty && b.big && b.kind !== "triangle");
      if (room && !o.big && rnd(2)) o = { ...o, x: room.x + 2 + rnd(4), y: room.y + 2 + rnd(3) };
      if (possible([...l, o])) l.push(o);
    }
    if (l.length === n) return l;
  }
}
/** A scene that differs in one small way: the hardest kind of wrong example. */
function nudge(l) {
  for (let t = 0; t < 50; t++) {
    const m = l.map((o) => ({ ...o })),
      o = pick(m),
      k = rnd(6);
    if (k === 0) o.kind = pick(NOUN);
    else if (k === 1) o.big = !o.big;
    else if (k === 2) o.empty = !o.empty;
    else if (k === 3) {
      o.x = rnd(W);
      o.y = rnd(H);
    } else if (k === 4 && m.length > 1) m.splice(m.indexOf(o), 1);
    else {
      const a = pick(m),
        b = pick(m);
      [a.kind, b.kind] = [b.kind, a.kind];
    }
    if (o.kind === "person") o.empty = false;
    for (const q of m) if (q.kind === "person") q.empty = false;
    if (possible(m)) return m;
  }
  return scene();
}
const kinds = [],
  view = (l) => {
    const p = Object.assign(see(draw(l), kinds), { W, H });
    return p;
  };
function moving() {
  for (;;) {
    const before = scene(1 + rnd(3)),
      after = before.map((o) => ({ ...o }));
    for (let k = 0, n = 1 + rnd(2); k < n; k++) {
      const i = rnd(after.length),
        o = after[i],
        what = rnd(6);
      if (!o) continue;
      if (what === 0) after.splice(i, 1);
      else if (what === 1) after.push(thing());
      else if (what === 2) {
        o.x += rnd(7) - 3;
        o.y += rnd(7) - 3;
      } else {
        const s = sprite(o),
          q = { ...o };
        if (what === 3) q.big = !q.big;
        if (what === 4) {
          q.kind = pick(NOUN);
          if (q.kind === "person") q.empty = false;
        }
        if (what === 5 && q.kind !== "person") q.empty = !q.empty;
        const r = sprite(q);
        q.x += Math.round((s[0].length - r[0].length) / 2);
        q.y += Math.round((s.length - r.length) / 2);
        after[i] = q;
      }
    }
    if (!after.length || !possible(after)) continue;
    const v = { before, after },
      seen = pairUp(view(before), view(after)); // only scenes where nearest things really are the same thing
    const right = seen.pairs.every(([a, b]) => {
      const f = (l, t) => t && l.find((o) => o.x === t.x0 && o.y === t.y0),
        x = f(before, a),
        y = f(after, b);
      return x && y
        ? x.id === y.id
        : x
          ? !after.some((o) => o.id === x.id)
          : !before.some((o) => o.id === y.id);
    });
    if (right) return { ...v, view: seen };
  }
}
const look = (s) => (s.before ? (s.view ?? pairUp(view(s.before), view(s.after))) : view(s)),
  still = [],
  moves = Array.from({ length: 1500 }, moving);
for (let k = 0; k < 700; k++) {
  const a = scene(1 + rnd(5));
  still.push(a, nudge(a));
}
const wrap = (c) => ({ c, v: look(c) }),
  POOL = { still: still.map(wrap), moves: moves.map(wrap) },
  bs = POOL.still.map((x) => x.v),
  bp = POOL.moves.map((x) => x.v),
  battery = [...bs, ...bp];
const box = tools(
    kinds,
    battery.flatMap((v) => (v.pairs ? [v.before, v.after] : [v])),
  ),
  known = new Map(),
  ways = {},
  chosen = [],
  log = [];
const adj = (l) =>
    l.includes("big")
      ? [[], [], [pick(SIZE)], ...(l.includes("full") ? [[pick(FILL)], [pick(SIZE), pick(FILL)]] : [])]
      : [[]],
  np = (l) => {
    for (;;) {
      const a = pick(adj(l)),
        n = pick(NOUN);
      if (!(n === "person" && a.includes("empty"))) return [...a, n];
    }
  };
const sentence = (w, l) =>
  NOUN.includes(w)
    ? [w]
    : SIZE.includes(w)
      ? [w, pick(NOUN)]
      : FILL.includes(w)
        ? rnd(3) === 0
          ? [w]
          : [w, ...(rnd(3) ? [] : [pick(SIZE)]), pick(w === "full" ? NOUN : NOUN.slice(0, 3))]
        : w === "number"
          ? [1 + rnd(4), ...np(l)]
          : w === "not"
            ? ["not", ...np(l)]
            : w === "and"
              ? [...np(l), "and", ...np(l)]
              : ["comes", "ends", "grows", "goes"].includes(w)
                ? [...(w === "grows" ? [pick(NOUN)] : np(l)), w]
                : [...np(l), w, ...np(l)];
/** An example for the word: the sentence, and out of all scenes the fitting and the other one that rule out most of the meanings still alive. */
function example(w, l, alive, says1) {
  const move = VOCABULARY.indexOf(w) >= VOCABULARY.indexOf("comes"),
    pool = move ? POOL.moves : POOL.still,
    s = sentence(w, l),
    e = s.map(code),
    yes = [],
    no = [];
  for (const x of pool) (isTrue(s, x.c) ? yes : no).push(x);
  if (!yes.length || !no.length) return null;
  const best = (list, want, left) => {
      let b = null;
      for (const x of list) {
        let n = 0;
        for (const m of left) if (says1(m, e, x.v) === want) n++;
        if (!b || n < b.n) b = { x, n };
        if (!n) break;
      }
      return b;
    },
    few = (list, n) => (list.length <= n ? list : Array.from({ length: n }, () => pick(list)));
  const wide = alive.length > 500,
    y = best(few(yes, wide ? 15 : 500), true, alive),
    left = alive.filter((m) => says1(m, e, y.x.v) === true),
    n = best(few(no, wide ? 40 : 1500), false, left);
  return { s, yes: y.x.c, no: n.x.c, n: n.n, e: { sentence: e, yes: y.x.v, no: n.x.v } };
}
const fit = (e, ws, wy) =>
  holds(e.sentence, e.yes, ws, wy) === true && holds(e.sentence, e.no, ws, wy) === false;
let says = null;
for (const w of [...VOCABULARY.slice(0, 8), "number", ...VOCABULARY.slice(8)]) {
  const l = [...known.keys()].map((k) => VOCABULARY[k - 0x8001]),
    c = code(w),
    mine = [],
    trail = [];
  let left =
      w === "number" ? Object.keys(AMOUNT).map((k) => ({ sort: "amount", name: k })) : meanings(box, !says),
    first = left.length;
  const test = (e, m) =>
    w === "number"
      ? fit(e, known, waysOf(says, m.name))
      : fit(e, new Map(known).set(c, m), waysOf(says ?? m.says, ways.amount));
  const groups = (g) => (w === "number" ? g.map((m) => [m]) : sameMeaning(g, (m) => says ?? m.says, bs, bp));
  for (let n = groups(left).length; n > 1 || mine.length < 3;) {
    let best = null;
    const gs = groups(left),
      reps = gs.map((g) => g[0]),
      one = (m, e, v) =>
        w === "number"
          ? holds(e, v, known, waysOf(says, m.name))
          : holds(e, v, new Map(known).set(c, m), waysOf(says ?? m.says, ways.amount));
    for (let k = 0, good = 0; k < 400 && good < (reps.length > 500 ? 3 : 12); k++) {
      const x = example(w, l, reps, one);
      if (x) good++;
      if (x && (!best || x.n < best.x.n)) best = { x };
    }
    if (best) best.r = left.filter((m) => test(best.x.e, m));
    if (!best) throw new Error("no meaning fits " + w);
    mine.push(best.x);
    left = best.r;
    n = groups(left).length;
    if (!n) throw new Error("nothing fits " + w + " after " + JSON.stringify(best.x.s));
    trail.push(left.length);
    if (mine.length > 25)
      throw new Error(
        `${w} stays open: ${groups(left)
          .map((g) => g[0].name)
          .slice(0, 6)
          .join(" | ")}`,
      );
  }
  const m = groups(left)[0][0];
  if (w === "number") ways.amount = m.name;
  else {
    says ??= m.says;
    known.set(c, m);
  }
  chosen.push(...mine.map((x) => ({ ...x, word: w })));
  log.push({ word: w, possible: first, trail, meaning: m.name });
  console.log(
    String(w).padEnd(10),
    String(first).padStart(6),
    "->",
    trail.join(" "),
    " means:",
    m.name,
    w === "circle" ? "/ says: " + says : "",
  );
}
// Questions: one sentence, four pictures, and the number of the one that fits.
const l = VOCABULARY,
  questions = [];
const forms = [
  () => [2 + rnd(2), ...np(l)],
  () => ["not", ...np(l), "and", ...np(l)],
  () => [...np(l), "inside", ...np(l)],
  () => [pick(SIZE), pick(NOUN), "above", pick(SIZE), pick(NOUN)],
  () => [...np(l), "left of", ...np(l), "and", ...np(l)],
  () => ["not", ...np(l), "below", ...np(l)],
  () => [1, ...np(l), "and", 2, ...np(l)],
  () => ["big", "empty", pick(NOUN.slice(0, 3)), "right of", ...np(l)],
];
for (const f of forms)
  for (;;) {
    const s = f(),
      o = [];
    let yes = null;
    for (let t = 0; t < 1500 && !yes; t++) {
      const c = scene(2 + rnd(3));
      if (isTrue(s, c)) yes = c;
    }
    if (!yes) continue;
    for (let t = 0; t < 300 && o.length < 3; t++) {
      const c = nudge(yes);
      if (!isTrue(s, c)) o.push(c);
    }
    if (o.length < 3) continue;
    const at = rnd(4);
    o.splice(at, 0, yes);
    questions.push({ s, options: o, answer: at + 1 });
    break;
  }
const message = [
  ["big", "circle"],
  ["small", "person", "above", "big", "circle"],
  ["small", "person", "comes"],
  ["person", "grows"],
  ["person", "inside", "big", "empty", "square"],
  [2, "person", "and", 1, "small", "person"],
  ["person", "goes"],
  ["person", "ends"],
  ["person", "comes"],
];
const pack = (p) => p.map((r) => parseInt(r.join(""), 2)),
  S = (s) => (s.before ? [pack(draw(s.before)), pack(draw(s.after))] : [pack(draw(s))]),
  cut = (x) => [x.s.map(code), ...S(x.yes), ...S(x.no)];
const data = {
  pictures: chosen.filter((x) => !x.yes.before).map(cut),
  changes: chosen.filter((x) => x.yes.before).map(cut),
  questions: questions.map((q) => [q.s.map(code), ...q.options.map((o) => pack(draw(o))), [q.answer]]),
  message: message.map((s) => [s.map(code)]),
  log,
};
const bits = (n) => Array.from({ length: 16 }, (_, i) => (n >> (15 - i)) & 1),
  open = (c) => c.map((e) => e.map((p) => p.map(bits))),
  v = (r) => parseInt(r.join(""), 2);
writeFileSync(new URL("../src/words.json", import.meta.url), JSON.stringify(data));
console.time("the stranger learns");
const got = understand(
  {
    pictures: open(data.pictures),
    changes: open(data.changes),
    questions: open(data.questions),
    message: open(data.message),
  },
  v,
);
console.timeEnd("the stranger learns");
console.log(
  "words",
  got.book.length,
  "questions",
  got.right,
  "of",
  got.questions,
  "examples",
  data.pictures.length,
  "+",
  data.changes.length,
  "kinds",
  got.kinds.length,
);
