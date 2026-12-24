#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readLetter } from "../src/stranger.js";
import { writeLetter } from "../src/writer.js";
import { understand } from "../src/understand.js";
import { word } from "../src/words.js";
import { sheetPdf } from "../src/sheet.js";
import { proposals } from "../src/photo.js";
import { deflateSync } from "node:zlib";
import { readPng, writePng } from "./png.mjs";
const HELP = `Dear Stranger: a file that teaches its own reader

  dear-stranger write picture.png letter.txt   put a picture in a letter (256 dots wide, or another multiple of 16)
                                               add --words to teach the 25 words too
  dear-stranger read letter.txt picture.png    let the stranger work it out from the marks alone
  dear-stranger print letter.txt sheet.pdf     put the whole letter on one sheet of paper
  dear-stranger scan sheet.png letter.txt      get the marks back from a scan or a sharp photo of that sheet`;
const args = process.argv.slice(2).filter((a) => a !== "--words"),
  withWords = process.argv.includes("--words"),
  [what, from, to] = args;
try {
  if (what === "write" && from && to) {
    const { width, height, dots } = readPng(readFileSync(from));
    if (width % 16)
      throw new Error(`The picture is ${width} dots wide. Make that a multiple of 16, for example 256`);
    const words = [];
    for (let i = 0; i < dots.length; i += 16)
      words.push(dots.slice(i, i + 16).reduce((a, b) => a * 2 + b, 0));
    const data = (f) => JSON.parse(readFileSync(new URL(`../src/${f}.json`, import.meta.url))),
      marks = writeLetter(words, data("lessons"), { language: withWords ? data("words") : null });
    writeFileSync(to, marks.join(""));
    console.log(`${to}: ${marks.length.toLocaleString("en")} marks, for a picture of ${width} by ${height}`);
  } else if (what === "print" && from && to) {
    const s = sheetPdf([...readFileSync(from, "utf8").replace(/\s/g, "")].map(Number), (x) =>
      deflateSync(x, { level: 9 }),
    );
    writeFileSync(to, s.pdf);
    console.log(
      `${to}: one A4 page, ${s.columns} columns, ${s.mm.toFixed(2)} mm for each mark. Print it at 100%`,
    );
  } else if (what === "scan" && from && to) {
    let marks = null;
    for (const m of proposals(readPng(readFileSync(from)))) {
      marks ??= m;
      try {
        readLetter(m);
        marks = m;
        break;
      } catch {}
    }
    if (!marks) throw new Error("There are no columns of marks in this picture");
    writeFileSync(to, marks.join(""));
    console.log(`${to}: ${marks.length.toLocaleString("en")} marks`);
  } else if (what === "read" && from) {
    const n = (x) => x.toLocaleString("en"),
      text = readFileSync(
        !existsSync(from) && from === "letters/first.txt"
          ? new URL("../letters/first.txt", import.meta.url)
          : from,
        "utf8",
      ).replace(/\s/g, "");
    if (/[^01]/.test(text)) throw new Error("A letter has only 0 and 1 in it");
    const r = readLetter([...text].map(Number), (step, f) =>
      console.log(
        {
          copies: () =>
            `Copies: the message is there ${f.copies === 1 ? "once" : f.copies + " times"}. ${n(f.repaired)} damaged marks repaired.`,
          rows: () => `Rows: every ${f.width} marks something repeats. ${f.data} columns carry the message.`,
          gaps: () => `Gaps: ${f.chapters.length} chapters, with ${f.chapters.join(", ")} examples.`,
          numbers: () =>
            `Numbers: ${f.counting} rows of counting and ${f.adding} sums leave 1 way to read them.`,
          lists: () =>
            `Lists: ${f.taking} times something is taken away, and ${f.places} times a number shows a place in a list. The first place is 0.`,
          machine: () =>
            `Machine: ${n(f.tried)} possible rules tried on ${f.examples} examples. ${f.count} fits.`,
          practice: () => `Practice: ${f.runs} small programs end exactly as shown.`,
          letter: () => `Letter: the program stops after ${n(f.steps)} steps.`,
          picture: () => `Picture: ${f.width} by ${f.height} dots.`,
        }[step](),
      ),
    );
    if (r.language) {
      const u = understand(r.language, r.value);
      console.log(
        `Words: ${u.book.length} words learned from pictures. ${u.right} of ${u.questions} questions right.\nThe letter also says, in those words: ${u.message.map((m) => m.map(word).join(" ")).join(". ")}.`,
      );
    }
    if (to) {
      writeFileSync(to, writePng(r.width, r.height, r.bits.slice(0, r.width * r.height)));
      console.log("Saved " + to);
    }
  } else {
    console.log(HELP);
    if (process.argv[2] && !/^(-h|--help|help)$/.test(process.argv[2])) process.exitCode = 1; // not a command, or something is missing
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
