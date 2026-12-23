// Adds words that are explained with other words to src/words.json, and the few pictures that show what "means" does. Then writes the message.
import { readFileSync, writeFileSync } from "node:fs";
import { W, H, NAMES, code, draw, possible, isTrue, sprite, word } from "../src/words.js";
import { understand } from "../src/understand.js";
let s = 5;
const rnd = (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 2 ** 32) * n);
  },
  pick = (l) => l[rnd(l.length)],
  KIND = ["circle", "square", "triangle", "person"];
const thing = () => {
    const kind = pick(KIND),
      o = { kind, big: rnd(2) === 1, empty: kind !== "person" && rnd(2) === 1 },
      q = sprite(o);
    return { ...o, x: rnd(W - q[0].length + 1), y: rnd(H - q.length + 1) };
  },
  scene = (n) => {
    for (;;) {
      const l = Array.from({ length: n }, thing);
      if (possible(l)) return l;
    }
  };
const url = new URL("../src/words.json", import.meta.url),
  data = JSON.parse(readFileSync(url)),
  pack = (p) => p.map((r) => parseInt(r.join(""), 2)),
  bits = (n) => Array.from({ length: 16 }, (_, i) => (n >> (15 - i)) & 1),
  open = (c) => c.map((e) => e.map((p) => p.map(bits))),
  v = (r) => parseInt(r.join(""), 2);
const told = Object.entries(NAMES).map(([n, p]) => [[code(n), code("means"), ...p.map(code)]]),
  shown = [];
data.message = [
  ["sun", "above", "world"],
  ["child", "comes"],
  ["child", "above", "world"],
  ["child", "inside", "house"],
  ["child", "grows"],
  ["adult", "and", 1, "child"],
  ["adult", "goes"],
  ["adult", "ends"],
  ["child", "comes"],
].map((m) => [m.map(code)]);
const ready = () => {
  let left = null;
  data.names = [told[0], told[1], ...shown, ...told.slice(2)];
  const c = {};
  for (const k of ["pictures", "changes", "questions", "names", "message"]) c[k] = open(data[k]);
  try {
    const u = understand(c, v, (t) => {
      if (t.word === code("means")) left = t.left;
    });
    return { left, u };
  } catch (e) {
    return { left, error: e.message };
  }
};
// Two of the new words get pictures. The wrong picture always comes close: something that fits only a part of the explanation.
for (const n of ["child", "house", "child", "house", "house"])
  for (;;) {
    const yes = scene(1 + rnd(2)),
      no = scene(2),
      p = NAMES[n];
    if (
      !isTrue([n], yes) ||
      isTrue([n], no) ||
      !p.every((w) => isTrue([w], no)) ||
      (yes.length > 1 &&
        isTrue(
          [p[0], p.at(-1)],
          yes.filter((o) => !isTrue([n], [o])),
        ))
    )
      continue;
    shown.push([[code(n)], pack(draw(yes)), pack(draw(no))]);
    break;
  }
const r = ready();
console.log(
  "ways left:",
  r.left,
  r.error ?? "",
  r.u?.how,
  "|",
  r.u?.message.map((m) => m.map(word).join(" ")).join(". "),
);
if (r.left !== 1) process.exit(1);
writeFileSync(url, JSON.stringify(data));
