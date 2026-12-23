// The writer: puts lessons, practice and a letter into rows of marks.
import { letterProgram, runToEnd, step, assemble } from "./machine.js";
export const BITS = 16;
/** One row: a mark, a space, 16 columns, and a space. The first two never change, so the reader can see where rows begin. 19 is a prime number,
 *  and so is the number of rows in a copy: then the length of the file can only be divided by 3 and 19, and nobody is led to a wrong width. */
export const row = (x) => [1, 0, ...Array.from({ length: BITS }, (_, i) => (x >> (BITS - 1 - i)) & 1), 0];
const amount = (n) => [1, 0, ...Array.from({ length: BITS }, (_, i) => (i < n ? 1 : 0)), 0],
  WIDTH = BITS + 3,
  GAP = new Array(WIDTH).fill(0);

/** Small programs with their start and their end, so the reader can check itself before the letter. */
export function practice() {
  const progs = [
    assemble((a) => {
      a.sub("x", "y");
      a.stop();
      a.label("tmp");
      a.word(0);
      a.label("x");
      a.word(3);
      a.label("y");
      a.word(10);
    }),
    assemble((a) => {
      a.label("again");
      a.sub("x", "t");
      a.sub("t", "sum");
      a.clear("t");
      a.sub("one", "n", "end");
      a.go("again");
      a.label("end");
      a.stop();
      a.label("tmp");
      a.word(0);
      a.label("t");
      a.word(0);
      a.label("one");
      a.word(1);
      a.label("n");
      a.word(6);
      a.label("x");
      a.word(7);
      a.label("sum");
      a.word(0);
    }), // 6 x 7
    letterProgram([1, 2, 3, 3, 3, 3, 3, 5]),
  ];
  return progs.map(({ code }) => {
    const o = runToEnd(code, 0);
    let top = code.length;
    while (o.m[top]) top++;
    return [
      [0, ...code],
      [o.pc, ...o.m.subarray(0, top)],
    ];
  });
}
/** Rows of the word chapters: numbers and rows of a picture look the same, as everywhere in the file. */
const rowsOf = (parts) => parts.map((p) => p.map(row));
/** words: the picture, 16 dots per word. Gives a flat list of 0 and 1. The whole letter comes three times, so damage can be repaired. */
export function writeLetter(words, lessons, { copies = 3, language = null } = {}) {
  const { code, labels } = letterProgram(words);
  if (labels.result + words.length > 65000) throw new Error("This letter is too long");
  if (!words[0] && !words[1]) throw new Error("A letter must begin with marks");
  const out = [],
    put = (...rows) =>
      rows.forEach((r) => {
        for (const b of r) out.push(b);
      }),
    tall = (examples) =>
      3 +
      examples.reduce(
        (n, parts, i) => n + (i ? 2 : 0) + parts.reduce((k, p, j) => k + (j ? 1 : 0) + p.length, 0),
        0,
      );
  const chapter = (examples, first) => {
    if (!first) put(GAP, GAP, GAP);
    examples.forEach((parts, i) => {
      if (i) put(GAP, GAP);
      parts.forEach((p, k) => {
        if (k) put(GAP);
        put(...p);
      });
    });
  };
  chapter(
    lessons.counting.map((n) => [[amount(n)], [row(n)]]),
    true,
  );
  chapter(lessons.adding.map(([a, b]) => [[row(a)], [row(b)], [row((a + b) & 0xffff)]]));
  // Taking away, down to nothing and once below it. Then lists: a list, a place in it, and what stands there. The first place is 0.
  chapter(lessons.taking.map(([a, b]) => [[row(a)], [row(b)], [row((a - b) & 0xffff)]]));
  chapter(lessons.places.map(([list, k]) => [list.map(row), [row(k)], [row(list[k])]]));
  // Easy steps first: a small program at work, where each example goes on where the last one ended. Then those that leave only one rule.
  chapter(
    [...lessons.easy, ...lessons.steps].map((s) => {
      const m = Uint16Array.from(s.slice(1)),
        pc = step(m, s[0]);
      return [s.map(row), [row(pc), ...[...m].map(row)]];
    }),
  );
  chapter(practice().map((p) => p.map((x) => x.map(row))));
  // The letter shows how its result begins, with as many numbers as make the number of rows in the whole copy a prime number.
  const talk = language
      ? [language.pictures, language.changes, language.questions, language.names, language.message].map((c) =>
          c.map(rowsOf),
        )
      : [],
    prime = (n) => {
      for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
      return n > 1;
    };
  const others = out.length / WIDTH + tall([[[0, ...code], []]]) + talk.reduce((n, c) => n + tall(c), 0) + 1;
  let show = Math.min(160, words.length);
  while (show < words.length && !prime(others + show)) show++;
  chapter([[[row(0), ...code.map(row)], words.slice(0, show).map(row)]]);
  for (const c of talk) chapter(c);
  put(GAP);
  return Array.from({ length: copies }, () => out).flat();
}
