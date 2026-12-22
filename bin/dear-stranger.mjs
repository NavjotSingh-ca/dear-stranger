#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readLetter } from "../src/stranger.js"; import { writeLetter } from "../src/writer.js"; import { understand } from "../src/understand.js"; import { word } from "../src/words.js"; import { readPng, writePng } from "./png.mjs";
const HELP = `Dear Stranger: a file that teaches its own reader

  dear-stranger write picture.png letter.txt   put a picture in a letter (256 dots wide, or another multiple of 16)
                                               add --words to teach the 20 words too
  dear-stranger read letter.txt picture.png    let the stranger work it out from the marks alone`;
const args = process.argv.slice(2).filter((a) => a !== "--words"), withWords = process.argv.includes("--words"), [what, from, to] = args;
try {
  if (what === "write" && from && to) {
    const { width, height, dots } = readPng(readFileSync(from)); if (width % 16) throw new Error(`The picture is ${width} dots wide. Make that a multiple of 16, for example 256`);
    const words = []; for (let i = 0; i < dots.length; i += 16) words.push(dots.slice(i, i + 16).reduce((a, b) => a * 2 + b, 0));
    const data = (f) => JSON.parse(readFileSync(new URL(`../src/${f}.json`, import.meta.url))), marks = writeLetter(words, data("lessons"), { language: withWords ? data("words") : null }); writeFileSync(to, marks.join("")); console.log(`${to}: ${marks.length.toLocaleString("en")} marks, for a picture of ${width} by ${height}`);
  } else if (what === "read" && from) {
    const n = (x) => x.toLocaleString("en"), text = readFileSync(!existsSync(from) && from === "letters/first.txt" ? new URL("../letters/first.txt", import.meta.url) : from, "utf8").replace(/\s/g, ""); if (/[^01]/.test(text)) throw new Error("A letter has only 0 and 1 in it");
    const r = readLetter([...text].map(Number), (step, f) => console.log({
      copies: () => `Copies: the message is there ${f.copies === 1 ? "once" : f.copies + " times"}. ${n(f.repaired)} damaged marks repaired.`,
      rows: () => `Rows: every ${f.width} marks something repeats. ${f.data} columns carry the message.`, gaps: () => `Gaps: ${f.chapters.length} chapters, with ${f.chapters.join(", ")} examples.`,
      numbers: () => `Numbers: ${f.counting} rows of counting and ${f.adding} sums leave 1 way to read them.`, machine: () => `Machine: ${n(f.tried)} possible rules tried on ${f.examples} examples. ${f.count} fits.`,
      practice: () => `Practice: ${f.runs} small programs end exactly as shown.`, letter: () => `Letter: the program stops after ${n(f.steps)} steps.`, picture: () => `Picture: ${f.width} by ${f.height} dots.`,
    }[step]()));
    if (r.language) { const u = understand(r.language, r.value); console.log(`Words: ${u.book.length} words learned from pictures. ${u.right} of ${u.questions} questions right.\nThe letter also says, in those words: ${u.message.map((m) => m.map(word).join(" ")).join(". ")}.`); }
    if (to) { writeFileSync(to, writePng(r.width, r.height, r.bits.slice(0, r.width * r.height))); console.log("Saved " + to); }
  } else console.log(HELP);
} catch (e) { console.error(e.message); process.exitCode = 1; }
