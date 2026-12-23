// The stranger learns words. Like stranger.js, this file imports nothing: what a word means has to come from the examples.
//
// It gets chapters of examples. In the first, each example is a sentence (one number per word), a picture that fits and one that does not.
// In the second, a sentence, then two pictures before and after that fit, then two that do not.
// It assumes that a sentence is true of the fitting picture and false of the other, and that words keep their meaning.

// ---- Seeing: which things are in a picture? -------------------------------------------------------------------------
export function see(pic, kinds) {
  const H = pic.length,
    W = pic[0].length,
    id = pic.map((r) => r.map(() => 0)),
    things = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (pic[y][x] && !id[y][x]) {
        const n = things.length + 1,
          cells = [],
          todo = [[x, y]];
        id[y][x] = n;
        while (todo.length) {
          const [a, b] = todo.pop();
          cells.push([a, b]);
          for (let i = -1; i < 2; i++)
            for (let j = -1; j < 2; j++)
              if (pic[b + j]?.[a + i] && !id[b + j][a + i]) {
                id[b + j][a + i] = n;
                todo.push([a + i, b + j]);
              }
        }
        const xs = cells.map((c) => c[0]),
          ys = cells.map((c) => c[1]),
          x0 = Math.min(...xs),
          x1 = Math.max(...xs),
          y0 = Math.min(...ys),
          y1 = Math.max(...ys),
          w = x1 - x0 + 1,
          h = y1 - y0 + 1;
        const own = Array.from({ length: h + 2 }, () => new Uint8Array(w + 2));
        for (const [a, b] of cells) own[b - y0 + 1][a - x0 + 1] = 1;
        const flood = [[0, 0]];
        own[0][0] = 2;
        while (flood.length) {
          const [a, b] = flood.pop();
          for (const [i, j] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (own[b + j]?.[a + i] === 0) {
              own[b + j][a + i] = 2;
              flood.push([a + i, b + j]);
            }
        }
        const form = [],
          sprite = [];
        let hole = 0;
        for (let b = 1; b <= h; b++) {
          form.push([]);
          sprite.push([]);
          for (let a = 1; a <= w; a++) {
            form[b - 1].push(own[b][a] === 2 ? 0 : 1);
            sprite[b - 1].push(own[b][a] === 1 ? 1 : 0);
            hole += own[b][a] === 0;
          }
        }
        things.push({
          x0,
          x1,
          y0,
          y1,
          w,
          h,
          cx: (x0 + x1) / 2,
          cy: (y0 + y1) / 2,
          hollow: hole > 0,
          area: form.flat().reduce((a, b) => a + b, 0),
          kind: kindOf(form, kinds),
          sprite,
        });
      }
  return things;
}
/** Things with the same outline are of one kind, whatever their size. New outlines make new kinds. */
function kindOf(form, kinds) {
  const N = 12,
    h = form.length,
    w = form[0].length,
    small = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      small.push(form[Math.floor(((y + 0.5) * h) / N)][Math.floor(((x + 0.5) * w) / N)]);
  for (let k = 0; k < kinds.length; k++) {
    const s = kinds[k];
    let both = 0,
      any = 0;
    for (let i = 0; i < small.length; i++) {
      both += small[i] & s.form[i];
      any += small[i] | s.form[i];
    }
    if (both / any > 0.93 && Math.abs(Math.log(w / h / s.shape)) < 0.12) return k;
  }
  kinds.push({ form: small, shape: w / h });
  return kinds.length - 1;
}

// ---- What a word could mean -------------------------------------------------------------------------------------------
/** Tests for one thing in a scene. Built from what the pictures show: kinds, sizes and places that really occur. */
function thingTests(kinds, scenes) {
  const T = [],
    add = (name, f) => T.push({ name, f }),
    sizes = (k) => [...new Set(scenes.flat().map((t) => t[k]))].sort((a, b) => a - b);
  kinds.forEach((_, k) => {
    add("kind " + k, (t) => t.kind === k);
    add("not kind " + k, (t) => t.kind !== k);
  });
  add("hollow", (t) => t.hollow);
  add("solid", (t) => !t.hollow);
  for (const k of ["h", "w", "area"])
    sizes(k)
      .slice(1)
      .forEach((v) => {
        add(`${k} at least ${v}`, (t) => t[k] >= v);
        add(`${k} under ${v}`, (t) => t[k] < v);
      });
  add("in the upper half", (t, s) => t.cy < s.H / 2);
  add("in the lower half", (t, s) => t.cy >= s.H / 2);
  add("in the left half", (t, s) => t.cx < s.W / 2);
  add("in the right half", (t, s) => t.cx >= s.W / 2);
  add("the largest", (t, s) => s.every((o) => o.area <= t.area));
  add("the smallest", (t, s) => s.every((o) => o.area >= t.area));
  add("alone", (t, s) => s.length === 1);
  add("not alone", (t, s) => s.length > 1);
  add("the highest", (t, s) => s.every((o) => o.y0 >= t.y0));
  add("the lowest", (t, s) => s.every((o) => o.y1 <= t.y1));
  add("the leftmost", (t, s) => s.every((o) => o.x0 >= t.x0));
  add("the rightmost", (t, s) => s.every((o) => o.x1 <= t.x1));
  add("inside something", (t, s) => s.some((o) => o !== t && within(t, o)));
  add("around something", (t, s) => s.some((o) => o !== t && within(o, t)));
  add("one of its kind", (t, s) => s.filter((o) => o.kind === t.kind).length === 1);
  add("a thing", () => true);
  const base = [...T];
  for (let i = 0; i < base.length; i++)
    for (let j = i + 1; j < base.length; j++) {
      const a = base[i],
        b = base[j];
      add(`${a.name} and ${b.name}`, (t, s) => a.f(t, s) && b.f(t, s));
      add(`${a.name} or ${b.name}`, (t, s) => a.f(t, s) || b.f(t, s));
    }
  return T;
}
const within = (a, b) => a.x0 > b.x0 && a.x1 < b.x1 && a.y0 > b.y0 && a.y1 < b.y1;
const SOME = {
  some: (l, f) => l.some(f),
  every: (l, f) => l.length > 0 && l.every(f),
  "exactly one": (l, f) => l.filter(f).length === 1,
  "more than one": (l, f) => l.filter(f).length > 1,
  no: (l, f) => !l.some(f),
};
const AMOUNT = {
  "exactly that many": (k, n) => k === n,
  "at least that many": (k, n) => k >= n,
  "at most that many": (k, n) => k <= n,
  "more than that many": (k, n) => k > n,
  "fewer than that many": (k, n) => k < n,
  "not that many": (k, n) => k !== n,
  "one, and that many things in all": (k, n, s) => k > 0 && s.length === n,
  "some, and at least that many things in all": (k, n, s) => k > 0 && s.length >= n,
};
function relations() {
  const R = [],
    add = (name, f) => R.push({ name, f }),
    over = (a, b) => a.x0 <= b.x1 && b.x0 <= a.x1,
    beside = (a, b) => a.y0 <= b.y1 && b.y0 <= a.y1,
    gap = (a, b) => Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1);
  const both = (n1, n2, f) => {
    add(n1, f);
    add(n2, (a, b) => f(b, a));
  };
  both("fully above", "fully below", (a, b) => a.y1 < b.y0);
  both("center above", "center below", (a, b) => a.cy < b.cy);
  both("starts above", "starts below", (a, b) => a.y0 < b.y0);
  both("straight above", "straight below", (a, b) => a.y1 < b.y0 && over(a, b));
  both("fully left of", "fully right of", (a, b) => a.x1 < b.x0);
  both("center left of", "center right of", (a, b) => a.cx < b.cx);
  both("straight left of", "straight right of", (a, b) => a.x1 < b.x0 && beside(a, b));
  both("inside", "around", within);
  both("larger than", "smaller than", (a, b) => a.area > b.area);
  add("as large as", (a, b) => a.area === b.area);
  add("of the same kind as", (a, b) => a.kind === b.kind);
  add("of another kind than", (a, b) => a.kind !== b.kind);
  add("both hollow or both solid", (a, b) => a.hollow === b.hollow);
  add("near", (a, b) => gap(a, b) <= 3);
  add("far from", (a, b) => gap(a, b) > 3);
  add("next to", beside);
  add("in line with", over);
  add("apart from", (a, b) => !within(a, b) && !within(b, a));
  add("together with", () => true);
  const base = [...R];
  for (let i = 0; i < base.length; i++)
    for (let j = i + 1; j < base.length; j++) {
      const a = base[i],
        b = base[j];
      add(`${a.name} and ${b.name}`, (x, y) => a.f(x, y) && b.f(x, y));
      add(`${a.name} or ${b.name}`, (x, y) => a.f(x, y) || b.f(x, y));
    }
  return R;
}
const BEFORE = { "it is not so that": (v) => !v, "it is so that": (v) => v };
const JOIN = {
  and: (a, b) => a && b,
  or: (a, b) => a || b,
  "either or": (a, b) => a !== b,
  "not both": (a, b) => !(a && b),
  neither: (a, b) => !a && !b,
  "the first, not the second,": (a, b) => a && !b,
  if: (a, b) => !a || b,
};
/** What can happen to a thing between two pictures. a is null when it was not there before, b when it is gone after. */
function changes() {
  const C = [],
    add = (name, f) => C.push({ name, f }),
    two = (f) => (a, b) => !!a && !!b && f(a, b),
    moved = (a, b) => a.cx !== b.cx || a.cy !== b.cy,
    size = (a, b) => a.area !== b.area;
  add("appears", (a) => !a);
  add("disappears", (a, b) => !b);
  add(
    "stays there",
    two(() => true),
  );
  add(
    "grows",
    two((a, b) => b.area > a.area),
  );
  add(
    "shrinks",
    two((a, b) => b.area < a.area),
  );
  add("changes size", two(size));
  add(
    "keeps its size",
    two((a, b) => !size(a, b)),
  );
  add(
    "moves",
    two((a, b) => moved(a, b) && !size(a, b)),
  );
  add("changes its center", two(moved));
  add(
    "moves up",
    two((a, b) => b.cy < a.cy),
  );
  add(
    "moves down",
    two((a, b) => b.cy > a.cy),
  );
  add(
    "moves left",
    two((a, b) => b.cx < a.cx),
  );
  add(
    "moves right",
    two((a, b) => b.cx > a.cx),
  );
  add(
    "becomes hollow",
    two((a, b) => !a.hollow && b.hollow),
  );
  add(
    "becomes solid",
    two((a, b) => a.hollow && !b.hollow),
  );
  add(
    "changes kind",
    two((a, b) => a.kind !== b.kind),
  );
  add(
    "keeps its kind",
    two((a, b) => a.kind === b.kind),
  );
  add(
    "changes at all",
    (a, b) => !a || !b || moved(a, b) || size(a, b) || a.kind !== b.kind || a.hollow !== b.hollow,
  );
  add(
    "does not change",
    two((a, b) => !moved(a, b) && !size(a, b) && a.kind === b.kind && a.hollow === b.hollow),
  );
  const base = [...C];
  for (let i = 0; i < base.length; i++)
    for (let j = i + 1; j < base.length; j++) {
      const a = base[i],
        b = base[j];
      add(`${a.name} and ${b.name}`, (x, y) => a.f(x, y) && b.f(x, y));
      add(`${a.name} or ${b.name}`, (x, y) => a.f(x, y) || b.f(x, y));
    }
  return C;
}
const TURN = {
  "first before, the same thing second after": (p, f, g) =>
    p.pairs.some(([a, b]) => a && b && f(a, p.before) && g(b, p.after)),
  "first before, any second after": (p, f, g) =>
    p.before.some((t) => f(t, p.before)) && p.after.some((t) => g(t, p.after)),
  "second before, the same thing first after": (p, f, g) =>
    p.pairs.some(([a, b]) => a && b && g(a, p.before) && f(b, p.after)),
  "first gone, second there": (p, f, g) =>
    p.before.some((t) => f(t, p.before)) &&
    !p.after.some((t) => f(t, p.after)) &&
    p.after.some((t) => g(t, p.after)),
  "both before and after": (p, f, g) =>
    p.before.some((t) => f(t, p.before)) &&
    p.before.some((t) => g(t, p.before)) &&
    p.after.some((t) => f(t, p.after)) &&
    p.after.some((t) => g(t, p.after)),
};
/** Which thing after is which thing before? The nearest ones belong together. */
export function pairUp(before, after) {
  const far = [];
  before.forEach((a, i) =>
    after.forEach((b, j) => {
      const d =
        Math.hypot(a.cx - b.cx, a.cy - b.cy) + (a.kind === b.kind ? 0 : 0.5) + (a.area === b.area ? 0 : 0.25);
      if (d <= 6) far.push([d, i, j]);
    }),
  );
  far.sort((a, b) => a[0] - b[0]);
  const A = new Set(),
    B = new Set(),
    pairs = [];
  for (const [, i, j] of far)
    if (!A.has(i) && !B.has(j)) {
      A.add(i);
      B.add(j);
      pairs.push([before[i], after[j]]);
    }
  before.forEach((a, i) => A.has(i) || pairs.push([a, null]));
  after.forEach((b, j) => B.has(j) || pairs.push([null, b]));
  return { before, after, pairs };
}

// ---- Sentences -----------------------------------------------------------------------------------------------------------
/** Is the sentence true? words: a Map from number to meaning { sort, f }. view: a scene, or a pair of scenes from pairUp. Gives undefined when it can't be read. */
export function holds(sentence, view, words, ways) {
  const sort = (w) => words.get(w)?.sort,
    cut = sentence.findIndex((w) => sort(w) === "join");
  if (cut >= 0) {
    const a = holds(sentence.slice(0, cut), view, words, ways),
      b = holds(sentence.slice(cut + 1), view, words, ways);
    return a === undefined || b === undefined ? undefined : words.get(sentence[cut]).f(a, b);
  }
  if (sort(sentence[0]) === "before") {
    const a = holds(sentence.slice(1), view, words, ways);
    return a === undefined ? undefined : words.get(sentence[0]).f(a);
  }
  const group = (g) => {
    if (!g.length) return;
    let n;
    if (!words.has(g[0]) && g[0] < 1000) {
      n = g[0];
      g = g.slice(1);
    }
    if (!g.length || !g.every((w) => sort(w) === "test")) return;
    const fs = g.map((w) => words.get(w).f);
    return {
      n,
      f:
        fs.length === 1
          ? fs[0]
          : (t, s) => {
              for (const f of fs) if (!f(t, s)) return false;
              return true;
            },
    };
  };
  const mid = sentence.findIndex((w) => ["relation", "change", "turn"].includes(sort(w)));
  if (mid < 0) {
    if (view.pairs) return;
    const g = group(sentence);
    if (!g) return;
    if (g.n !== undefined) {
      if (!ways.amount) return;
      let k = 0;
      for (const t of view) if (g.f(t, view)) k++;
      return ways.amount(k, g.n, view);
    }
    return ways.some(view, (t) => g.f(t, view));
  }
  const a = group(sentence.slice(0, mid)),
    rest = sentence.slice(mid + 1),
    m = words.get(sentence[mid]);
  if (!a || a.n !== undefined) return;
  if (m.sort === "change")
    return view.pairs && !rest.length
      ? view.pairs.some(([x, y]) => (x ? a.f(x, view.before) : a.f(y, view.after)) && m.f(x, y))
      : undefined;
  const b = group(rest);
  if (!b || b.n !== undefined) return;
  if (m.sort === "turn") return view.pairs ? m.f(view, a.f, b.f) : undefined;
  return view.pairs
    ? undefined
    : view.some((x) => a.f(x, view) && view.some((y) => y !== x && b.f(y, view) && m.f(x, y)));
}

/** Everything that a new word could mean. The first word also shows what a sentence says at all: some thing is like this, or every thing. */
export function meanings(tools, first) {
  const out = [];
  for (const t of tools.tests)
    for (const s of first ? Object.keys(SOME) : [null]) out.push({ sort: "test", ...t, says: s });
  if (!first) {
    for (const k in BEFORE) out.push({ sort: "before", name: k, f: BEFORE[k] });
    for (const k in JOIN) out.push({ sort: "join", name: k, f: JOIN[k] });
    for (const r of tools.relations) out.push({ sort: "relation", ...r });
    for (const c of tools.changes) out.push({ sort: "change", ...c });
    for (const k in TURN) out.push({ sort: "turn", name: k, f: TURN[k] });
  }
  return out;
}
export const waysOf = (some, amount) => ({ some: SOME[some], amount: AMOUNT[amount] });
export { SOME, AMOUNT };
export const tools = (kinds, scenes) => ({
  tests: thingTests(kinds, scenes),
  relations: relations(),
  changes: changes(),
});

/** Learns every word from the examples: [{ sentence, yes, no }], yes and no being views. Tells after each word how many meanings were possible and how many are left. */
export function learnWords(examples, box, allViews, tell = () => {}) {
  const words = new Map(),
    book = [];
  let some = null,
    amount = null;
  const isWord = (w) => w >= 1000;
  const fits = (list, ws, ways) => {
    for (const e of list)
      if (holds(e.sentence, e.yes, ws, ways) !== true || holds(e.sentence, e.no, ws, ways) !== false)
        return false;
    return true;
  };
  const views = allViews.filter((v) => !v.pairs),
    pairs = allViews.filter((v) => v.pairs);
  for (;;) {
    let step = false,
      open = null;
    const known = (x) => (isWord(x) ? words.has(x) : amount);
    const numbers =
      !amount && some
        ? examples.filter(
            (e) => e.sentence.some((w) => !isWord(w)) && e.sentence.every((w) => !isWord(w) || words.has(w)),
          )
        : [];
    if (numbers.length) {
      const left = Object.keys(AMOUNT).filter((k) => fits(numbers, words, waysOf(some, k)));
      if (left.length === 1) {
        tell({
          word: "numbers",
          tried: Object.keys(AMOUNT).length,
          left: 1,
          names: left,
          examples: numbers.length,
        });
        amount = left[0];
        step = true;
      } else open = "How numbers are used is not clear";
    }
    const fresh = step
      ? []
      : [
          ...new Set(
            examples.flatMap((e) => {
              const u = [...new Set(e.sentence.filter((w) => !known(w)))];
              return u.length === 1 && isWord(u[0]) ? u : [];
            }),
          ),
        ];
    for (const w of fresh) {
      // the first word that can only mean one thing; the others may become clear later
      const list = examples.filter(
          (e) => e.sentence.includes(w) && e.sentence.every((x) => x === w || known(x)),
        ),
        options = meanings(box, !some),
        ws = new Map(words),
        left = [];
      for (const m of options) {
        ws.set(w, m);
        if (fits(list, ws, waysOf(some ?? m.says, amount))) left.push(m);
      }
      const groups = sameMeaning(left, (m) => some ?? m.says, views, pairs);
      if (groups.length !== 1) {
        open = groups.length
          ? `Word ${w} could still mean ${groups.length} things: ${groups
              .map((g) => g[0].name)
              .slice(0, 4)
              .join("; ")}`
          : "No meaning fits word " + w;
        continue;
      }
      const m = groups[0][0];
      tell({
        word: w,
        tried: options.length,
        fit: left.length,
        left: 1,
        names: [m.name],
        examples: list.length,
        list,
      });
      some ??= m.says;
      words.set(w, m);
      book.push({ word: w, sort: m.sort, name: m.name, tried: options.length, examples: list.length });
      step = true;
      break;
    }
    if (!step) {
      if (open) throw new Error(open);
      break;
    }
  }
  return { words, ways: waysOf(some, amount), says: some, amount, book };
}
/** Puts meanings together that agree on everything there is to see. The simplest comes first. */
export function sameMeaning(list, says, views, pairs) {
  const groups = new Map();
  for (const m of list) {
    let key = m.sort + (says(m) ?? "");
    if (m.sort === "test")
      for (const v of [...views, ...pairs.flatMap((p) => [p.before, p.after])])
        for (const t of v) key += m.f(t, v) ? 1 : 0;
    else if (m.sort === "relation")
      for (const v of views)
        for (const a of v)
          for (const b of v) {
            if (a !== b) key += m.f(a, b) ? 1 : 0;
          }
    else if (m.sort === "change")
      for (const p of pairs) for (const [a, b] of p.pairs) key += m.f(a, b) ? 1 : 0;
    else key += m.name;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  return [...groups.values()].map((g) => g.sort((a, b) => a.name.length - b.name.length));
}

/** Words explained with words: "child means small person". One word stands in all explanations; what it does is shown by a few pictures. */
const EXPLAIN = {
  "all that follows, together": (fs) => (t, s) => fs.every((f) => f(t, s)),
  "any of what follows": (fs) => (t, s) => fs.some((f) => f(t, s)),
  "none of what follows": (fs) => (t, s) => !fs.some((f) => f(t, s)),
  "not all of what follows": (fs) => (t, s) => !fs.every((f) => f(t, s)),
  "the first word that follows": (fs) => fs[0],
  "the last word": (fs) => fs.at(-1),
  "all but the last word": (fs) => (t, s) => fs.slice(0, -1).every((f) => f(t, s)),
  "all but the first word": (fs) => (t, s) => fs.slice(1).every((f) => f(t, s)),
  "exactly one of what follows": (fs) => (t, s) => fs.filter((f) => f(t, s)).length === 1,
};
export function learnNames(explanations, examples, learned, tell = () => {}) {
  const { words, ways } = learned,
    unknown = (s) => s.filter((w) => w >= 1000 && !words.has(w)),
    everywhere = unknown(explanations[0]).filter((w) => explanations.every((e) => e.includes(w)));
  if (everywhere.length !== 1) throw new Error('It is not clear which word means "means"');
  const means = everywhere[0],
    fits = [];
  for (const how in EXPLAIN) {
    const ws = new Map(words);
    let ok = true;
    for (const e of explanations) {
      const at = e.indexOf(means),
        rest = e.slice(at + 1);
      if (at !== 1 || !rest.length || !rest.every((w) => ws.get(w)?.sort === "test")) {
        ok = false;
        break;
      }
      ws.set(e[0], { sort: "test", name: "explained", f: EXPLAIN[how](rest.map((w) => ws.get(w).f)) });
    }
    if (
      ok &&
      examples.every(
        (e) => holds(e.sentence, e.yes, ws, ways) === true && holds(e.sentence, e.no, ws, ways) === false,
      )
    )
      fits.push({ how, ws });
  }
  tell({
    word: means,
    tried: Object.keys(EXPLAIN).length,
    left: fits.length,
    names: fits.map((f) => f.how),
    examples: examples.length,
  });
  if (fits.length !== 1)
    throw new Error(
      fits.length ? "It is not clear how words explain words" : "The explanations do not fit the pictures",
    );
  for (const e of explanations) {
    words.set(e[0], fits[0].ws.get(e[0]));
    learned.book.push({
      word: e[0],
      sort: "test",
      name: "explained",
      by: e.slice(2),
      tried: 0,
      examples: examples.filter((x) => x.sentence.includes(e[0])).length,
    });
  }
  learned.means = means;
  learned.how = fits[0].how;
  return learned;
}

/** The stranger's own drawing of a sentence: put together things it has seen, until the sentence is true. As few things as possible. */
export function imagine(
  sentence,
  learned,
  sprites,
  { W = 16, H = 22, seed = 1, tries = 60000, pair = false } = {},
) {
  let s = seed;
  const rnd = (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 2 ** 32) * n);
  };
  const draw = (list) => {
    const p = Array.from({ length: H }, () => new Array(W).fill(0));
    for (const o of list)
      o.s.forEach((r, y) =>
        r.forEach((v, x) => {
          if (v) p[o.y + y][o.x + x] = 1;
        }),
      );
    return p;
  };
  const clash = (list) => {
    const p = Array.from({ length: H }, () => new Array(W).fill(0));
    for (const [i, o] of list.entries())
      for (let y = 0; y < o.s.length; y++)
        for (let x = 0; x < o.s[0].length; x++)
          if (o.s[y][x])
            for (let a = -1; a < 2; a++)
              for (let b = -1; b < 2; b++) {
                const q = p[o.y + y + a]?.[o.x + x + b];
                if (q && q !== i + 1) return true;
                if (!a && !b) p[o.y + y][o.x + x] = i + 1;
              }
    return false;
  };
  // start from things that match a part of the sentence, such as "small person"
  const groups = [[]];
  for (const w of sentence) {
    const m = learned.words.get(w);
    if (m?.sort === "test") groups.at(-1).push(m.f);
    else if (groups.at(-1).length) groups.push([]);
  }
  const suit = groups
    .filter((g) => g.length)
    .map((g) =>
      sprites.filter((q) => {
        const v = Object.assign(
          see(draw([{ s: q, x: (W - q[0].length) >> 1, y: (H - q.length) >> 1 }]), [...learned.kinds]),
          { W, H },
        );
        return v.length === 1 && g.every((f) => f(v[0], v));
      }),
    )
    .filter((l) => l.length);
  const one = (_, i) => {
      const l = suit.length && rnd(8) ? suit[(i ?? 0) % suit.length] : sprites,
        q = l[rnd(l.length)];
      return { s: q, x: rnd(W - q[0].length + 1), y: rnd(H - q.length + 1) };
    },
    kinds = [...learned.kinds];
  for (let n = 1; n < 10; n++)
    for (let k = 0; k < tries / 9; k++) {
      const list = Array.from({ length: n }, one);
      if (clash(list)) continue;
      const a = draw(list);
      if (!pair) {
        const v = see(a, kinds);
        Object.assign(v, { W, H });
        if (holds(sentence, v, learned.words, learned.ways)) return { pic: a, things: n };
        continue;
      }
      const after = list.map((o) => ({ ...o })),
        what = rnd(4),
        i = rnd(n);
      if (what === 0) after.splice(i, 1);
      else if (what === 1) {
        after[i].x += rnd(9) - 4;
        after[i].y += rnd(9) - 4;
      } else if (what === 2) {
        const q = sprites[rnd(sprites.length)];
        after[i] = {
          s: q,
          x: Math.round(list[i].x + (list[i].s[0].length - q[0].length) / 2),
          y: Math.round(list[i].y + (list[i].s.length - q.length) / 2),
        };
      } else {
        const o = after[i];
        list.splice(i, 1);
        void o;
      }
      if (
        after.some((o) => o.x < 0 || o.y < 0 || o.x + o.s[0].length > W || o.y + o.s.length > H) ||
        clash(after)
      )
        continue;
      const p = draw(list),
        q = draw(after),
        v = pairUp(Object.assign(see(p, kinds), { W, H }), Object.assign(see(q, kinds), { W, H }));
      if (holds(sentence, v, learned.words, learned.ways)) return { pic: p, after: q, things: n };
    }
  return null;
}

/** All chapters of words: pictures, changes, questions, message. ex: examples as parts, each part a list of rows of marks; value: gives the number of a row. */
export function understand(
  { pictures, changes: moving, questions, names = [], message },
  value,
  tell = () => {},
) {
  const kinds = [],
    scene = (part) => Object.assign(see(part, kinds), { W: part[0].length, H: part.length }),
    say = (part) => part.map(value);
  const A = pictures.map(([s, y, n]) => ({ sentence: say(s), yes: scene(y), no: scene(n) })),
    B = moving.map(([s, a, b, c, d]) => ({
      sentence: say(s),
      yes: pairUp(scene(a), scene(b)),
      no: pairUp(scene(c), scene(d)),
    }));
  const Q = questions.map((q) => ({
      sentence: say(q[0]),
      options: q.slice(1, -1).map(scene),
      answer: value(q.at(-1)[0]),
    })),
    views = [...A, ...B].flatMap((e) => [e.yes, e.no]).concat(Q.flatMap((q) => q.options)),
    scenes = views.flatMap((v) => (v.pairs ? [v.before, v.after] : [v]));
  const N = names
      .filter((e) => e.length > 1)
      .map(([s, y, n]) => ({ sentence: say(s), yes: scene(y), no: scene(n) })),
    told = names.filter((e) => e.length === 1).map(([s]) => say(s));
  const learned = learnWords([...A, ...B], tools(kinds, scenes), views, tell);
  learned.kinds = kinds;
  const answers = Q.map((q) => {
    const yes = q.options
      .map((o, i) => (holds(q.sentence, o, learned.words, learned.ways) ? i + 1 : 0))
      .filter(Boolean);
    return yes.length === 1 ? yes[0] : 0;
  });
  tell({ questions: Q.length, right: answers.filter((a, i) => a === Q[i].answer).length });
  if (told.length) learnNames(told, N, learned, tell);
  const sprites = [...new Map(scenes.flat().map((t) => [JSON.stringify(t.sprite), t.sprite])).values()];
  return {
    ...learned,
    sprites,
    questions: Q.length,
    right: answers.filter((a, i) => a === Q[i].answer).length,
    message: message.map(([s]) => say(s)),
  };
}
