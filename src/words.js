// The writer's side of the words: how scenes are drawn, and what is true in them. The stranger never sees this file.
export const W = 16,
  H = 22;
const FORMS = {
  circle: [".###.", "#####", "#####", "#####", ".###."],
  square: ["#####", "#####", "#####", "#####", "#####"],
  triangle: ["..#..", ".###.", "#####"],
  person: [".#.", "###", ".#.", ".#.", "#.#"],
};
/** The words, in the order in which they are taught. In the file, a word is only a number. */
export const VOCABULARY = [
  "circle",
  "square",
  "triangle",
  "person",
  "big",
  "small",
  "full",
  "empty",
  "not",
  "and",
  "above",
  "below",
  "left of",
  "right of",
  "inside",
  "comes",
  "ends",
  "grows",
  "goes",
  "becomes",
];
/** Words that are explained with other words. The first one is the word for "means". */
export const NAMES = {
  child: ["small", "person"],
  house: ["big", "empty", "square"],
  adult: ["big", "person"],
  sun: ["big", "full", "circle"],
  world: ["big", "empty", "circle"],
};
const ALL = [...VOCABULARY, "means", ...Object.keys(NAMES)];
export const code = (w) => (typeof w === "number" ? w : 0x8001 + ALL.indexOf(w)),
  word = (n) => (n < 1000 ? n : ALL[n - 0x8001]);
export function sprite({ kind, big, empty }) {
  const f = FORMS[kind].map((r) => [...r].map((c) => +(c === "#"))),
    s = big ? 2 : 1,
    o = Array.from({ length: f.length * s }, (_, y) =>
      Array.from({ length: f[0].length * s }, (_, x) => f[(y / s) | 0][(x / s) | 0]),
    );
  return empty
    ? o.map((r, y) =>
        r.map((v, x) => +(v && !(o[y - 1]?.[x] && o[y + 1]?.[x] && o[y][x - 1] && o[y][x + 1]))),
      )
    : o;
}
const box = (o) => {
  const s = sprite(o);
  return { x0: o.x, y0: o.y, x1: o.x + s[0].length - 1, y1: o.y + s.length - 1 };
};
export function draw(list) {
  const p = Array.from({ length: H }, () => new Array(W).fill(0));
  for (const o of list)
    sprite(o).forEach((r, y) =>
      r.forEach((v, x) => {
        if (v) p[o.y + y][o.x + x] = 1;
      }),
    );
  return p;
}
/** No two things may touch, not even at a corner, and all must be inside the picture. */
export function possible(list) {
  const p = Array.from({ length: H }, () => new Array(W).fill(0));
  for (const [i, o] of list.entries()) {
    const b = box(o);
    if (b.x0 < 0 || b.y0 < 0 || b.x1 >= W || b.y1 >= H) return false;
    const s = sprite(o);
    for (let y = 0; y < s.length; y++)
      for (let x = 0; x < s[0].length; x++)
        if (s[y][x]) {
          for (let a = -1; a < 2; a++)
            for (let c = -1; c < 2; c++) {
              const q = p[o.y + y + a]?.[o.x + x + c];
              if (q && q !== i + 1) return false;
            }
          p[o.y + y][o.x + x] = i + 1;
        }
  }
  for (const a of list)
    for (const b of list) if (a !== b && (!b.empty || b.kind === "triangle") && inside(a, b)) return false;
  return true;
}
const inside = (a, b) => {
  const p = box(a),
    q = box(b);
  return p.x0 > q.x0 && p.x1 < q.x1 && p.y0 > q.y0 && p.y1 < q.y1;
};
const REL = {
  above: (a, b) => box(a).y1 < box(b).y0,
  below: (a, b) => box(a).y0 > box(b).y1,
  "left of": (a, b) => box(a).x1 < box(b).x0,
  "right of": (a, b) => box(a).x0 > box(b).x1,
  inside: (a, b) => b.empty && inside(a, b),
};
const IS = { big: (o) => o.big, small: (o) => !o.big, full: (o) => !o.empty, empty: (o) => o.empty },
  is = (o, ws) => ws.every((w) => (NAMES[w] ? is(o, NAMES[w]) : IS[w] ? IS[w](o) : o.kind === w));
const center = (o) => {
  const b = box(o);
  return [b.x0 + b.x1, b.y0 + b.y1].join();
};
/** What we mean by a sentence. scene: a list of things, or { before, after } where the same thing has the same id. */
export function isTrue(s, scene) {
  const cut = s.indexOf("and");
  if (cut >= 0) return isTrue(s.slice(0, cut), scene) && isTrue(s.slice(cut + 1), scene);
  if (s[0] === "not") return !isTrue(s.slice(1), scene);
  const m = s.findIndex((w) => REL[w] || ["comes", "ends", "grows", "goes", "becomes"].includes(w));
  if (m < 0)
    return typeof s[0] === "number"
      ? scene.filter((o) => is(o, s.slice(1))).length === s[0]
      : scene.some((o) => is(o, s));
  const a = s.slice(0, m),
    b = s.slice(m + 1);
  if (REL[s[m]])
    return scene.some((x) => is(x, a) && scene.some((y) => y !== x && is(y, b) && REL[s[m]](x, y)));
  const { before, after } = scene,
    was = (o) => before.find((x) => x.id === o.id),
    now = (o) => after.find((x) => x.id === o.id);
  if (s[m] === "comes") return after.some((o) => is(o, a) && !was(o));
  if (s[m] === "ends") return before.some((o) => is(o, a) && !now(o));
  return before.some(
    (o) =>
      is(o, a) &&
      now(o) &&
      (s[m] === "grows"
        ? o.kind === now(o).kind && !o.big && now(o).big
        : s[m] === "goes"
          ? o.kind === now(o).kind && o.big === now(o).big && center(o) !== center(now(o))
          : is(now(o), b)),
  );
}
