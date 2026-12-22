import { readLetter } from "../src/stranger.js"; import { writeLetter } from "../src/writer.js"; import lessons from "../src/lessons.json"; import once from "../site/.once.txt"; import { understand, imagine, holds } from "../src/understand.js"; import { word } from "../src/words.js"; import { toSheet, sheetPdf } from "../src/sheet.js"; import { proposals } from "../src/photo.js"; const first = once.repeat(3);
const $ = (s) => document.querySelector(s), n = (x) => x.toLocaleString("en"), marks = Uint8Array.from(first, Number), INK = [42, 26, 0], PALE = [242, 216, 133], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function plot(cv, w, h, dot, on = INK, off) { cv.width = w; cv.height = h; const g = cv.getContext("2d"), im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = dot(i % w, (i / w) | 0), c = v ? on : off; if (c) im.data.set([...c, 255], i * 4); } g.putImageData(im, 0, 0); }
function wall() { const cv = $("#wall"), s = 5, w = Math.ceil(cv.clientWidth / s), h = Math.ceil(cv.clientHeight / s); plot(cv, w, h, (x, y) => marks[y * w + x]); }
wall(); addEventListener("resize", wall);
/** Marks as rows, side by side in as many strips as fit. */
function strips(cv, width, from, rows) { const cell = 5, wide = Math.max(1, Math.floor(cv.parentElement.clientWidth / cell / (width + 4))), tall = Math.min(rows, 60); plot(cv, wide * (width + 4), tall, (x, y) => { const k = Math.floor(x / (width + 4)), c = x % (width + 4); return c < width && marks[from + ((k * tall + y) * width + c)]; }); cv.style.width = cv.width * cell + "px"; cv.style.maxWidth = "100%"; }
const range = $("#s1 input"), show1 = () => { $("#s1 output").value = range.value; strips($("#s1 canvas"), +range.value, 19 * 330, 60); }; range.oninput = show1;
function paint(cv, r, live) { const h = r.height; plot(cv, r.width, h, () => 0, PALE, INK); const g = cv.getContext("2d"), draw = (a, b) => { const im = g.createImageData(r.width, b - a); for (let i = 0; i < r.width * (b - a); i++) im.data.set([...(r.bits[a * r.width + i] ? PALE : INK), 255], i * 4); g.putImageData(im, 0, a); };
  if (!live || calm) return draw(0, h); let y = 0; const go = () => { const b = Math.min(h, y + 5); draw(y, b); y = b; if (y < h) requestAnimationFrame(go); }; go(); }
$("#go").onclick = () => { read(); $("#s1").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); };
function read() {
  const f = {}, r = readLetter([...marks], (k, v) => (f[k] = v)); $("#steps").hidden = false; learn(r);
  strips($("#s2 canvas"), 19, 0, 60);
  $("#left").innerHTML = lessons.log.map((l, i) => `<div style="--r:${i + 1}"><dd>${n(l.readings)}</dd><dt>${l.examples ? `after ${l.examples} example${l.examples > 1 ? "s" : ""}` : "before the first example"}</dt></div>`).join("");
  $("#rule").textContent = "The rule: take the first number's place and the second number's place. Subtract what is in the first from what is in the second. If the result is zero or less, go where the third number says. Otherwise go on. That is a complete computer.";
  $("#practice").textContent = `${f.practice.runs} small programs show how they start and how they end. One of them works out 6 times 7. The stranger runs them all and gets the same endings, so it knows that it understood.`;
  $("#opened").textContent = `The last chapter is one big program. The stranger runs it for ${n(f.letter.steps)} steps, and it unpacks itself into this:`;
  range.value = 8; show1(); let t = 8; const slide = () => { range.value = t; show1(); if (t++ < 19) setTimeout(slide, 260); }; calm ? ((range.value = 19), show1()) : setTimeout(slide, 700);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { paint($("#letter"), r, true); o.disconnect(); } }, { threshold: 0.05 }).observe($("#letter")); plot($("#letter"), r.width, r.height, () => 0, PALE, INK);
}
// ---- Be the stranger: the same lessons, for a person ----
/** Every word gets its own sign, made from its number. Numbers are dots. */
function sign(w) {
  const cv = document.createElement("canvas"), N = 5; let x = Math.imul(w + 77, 2654435761) >>> 0; const on = Array.from({ length: 15 }, () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 31; }); if (w > 999) on[7] = 1;
  if (w < 1000) plot(cv, 2 * w - 1, 5, (a, b) => b === 2 && a % 2 === 0); else plot(cv, N, N, (a, b) => on[Math.min(a, N - 1 - a) * 5 + b]); cv.className = "sign"; cv.style.aspectRatio = cv.width + "/" + cv.height; return cv;
}
const ROUNDS = [["person", "person", "not person and triangle"], ["circle", "circle", "not circle and square"], ["square", "square", "not square and circle"], ["small", "small square", "not small square and big square"], ["big", "big person", "not big person and small person"], ["not", "not circle", "circle"], ["inside", "person inside square", "not person inside square and person and square"], ["above", "circle above person", "not circle above person and person above circle"], ["grows", "person grows", "not person grows and person goes"], ["ends", "circle ends", "not circle ends and circle comes"]];
$("#play").onclick = () => {
  if (!mind) read(); $("#you").hidden = false; const all = [...lang.pictures, ...lang.changes].map((e) => ({ s: e[0].map(lang.value), e })), find = (t) => mind.book.find((b) => word(b.word) === t).word, say = (t) => t.split(" ").map(find); let at = 0, right = 0; const seen = new Set();
  const signs = (s) => box("signs", ...s.map(sign)), views = (l) => box("scenes", ...(l[1] ? [little(l[0]), el("span", "then"), little(l[1])] : [little(l[0])]));
  const next = () => {
    if (at === ROUNDS.length) { $("#round").textContent = ""; $("#board").replaceChildren(el("p", `You understood ${right} of ${ROUNDS.length}. ${right === ROUNDS.length ? "You learned a language that nobody explained to you." : right > 6 ? "Most of a language, and nobody explained it to you." : "Not easy, without anyone to ask."}`, "big"), el("p", "This is what the signs mean:"), box("key2", ...ROUNDS.map(([w]) => box("signs", sign(find(w)), el("span", w))))); return; }
    const [w, yes, no] = ROUNDS[at], c = find(w); seen.add(c); const mine = all.filter((x) => x.s.includes(c)), known = mine.filter((x) => x.s.every((v) => v < 1000 || seen.has(v))), show = [...known, ...mine.filter((x) => !known.includes(x)).sort((a, b) => a.s.length - b.s.length)].slice(0, 3), S = Math.floor(Math.random() * 1e6) + 1, a = drawn(say(yes), S), b = drawn(say(no), S + 1), flip = Math.random() < 0.5; if (!a || !b) { at++; return next(); }
    const choose = (d, ok) => { const k = document.createElement("button"); k.className = "choice"; k.setAttribute("aria-label", "This picture"); k.append(views([d.pic, d.after].filter(Boolean))); k.onclick = () => { if (ok) right++; for (const x of opts) x.disabled = true; k.classList.add(ok ? "ok" : "no"); told.textContent = ok ? "Right." : "It was the other one."; more.hidden = false; more.focus(); at++; }; return k; };
    const opts = [choose(a, true), choose(b, false)]; if (flip) opts.reverse(); const told = el("p", "", "big"), more = el("button", at + 1 === ROUNDS.length ? "See the result" : "Next sign"); told.setAttribute("aria-live", "polite"); more.hidden = true; more.onclick = () => { next(); $("#you").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); };
    $("#round").textContent = `Sign ${at + 1} of ${ROUNDS.length}`;
    $("#board").replaceChildren(box("pairs", ...show.map(({ s, e }) => { const [y, n] = e.length === 3 ? [[e[1]], [e[2]]] : [[e[1], e[2]], [e[3], e[4]]]; return box("pair", signs(s), box("two", box("side", views(y), el("small", "fits")), box("side", views(n), el("small", "does not fit")))); })), box("ask", el("b", "Which one fits?"), signs(say(yes)), box("two", ...opts), told, more));
  };
  next(); $("#you").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
};
let claudeSave = null; if (window.claude?.use) window.claude.use("downloads").then((d) => (claudeSave = d)).catch(() => {}); // inside Claude, pages save files in another way
const save = (blob, name) => { if (claudeSave) { claudeSave.save({ filename: name, data: blob }).catch(() => {}); return; } const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); };
$("#hurt").onclick = () => {
  const m = [...marks], len = Math.floor(m.length / 3), from = Math.floor(Math.random() * (m.length - len)); m.fill(0, from, from + len);
  const cv = $("#burnt"), w = 720, h = Math.ceil(m.length / w); cv.hidden = false; plot(cv, w, h, (x, y) => m[y * w + x]); let r = null, fixed = 0; try { r = readLetter(m, (k, v) => { if (k === "copies") fixed = v.repaired; }); } catch { /* told below */ }
  $("#healed").textContent = r ? `${n(len)} marks are gone. The stranger compared the copies, repaired ${n(fixed)} marks and read the letter again, above.` : "This time the stranger could not read it."; if (r) paint($("#letter"), r, true); };
let mine = null, mind = null, lang = null;
function little(p) { const cv = document.createElement("canvas"); plot(cv, p[0].length, p.length, (x, y) => p[y][x], PALE, INK); return cv; }
const box = (cls, ...kids) => { const d = document.createElement("div"); d.className = cls; d.append(...kids); return d; }, el = (t, text, cls = "") => Object.assign(document.createElement(t), { textContent: text, className: cls }), gloss = (s) => s.map(word).join(" ");
const scenes = (d) => (d.after ? [little(d.pic), el("span", "then"), little(d.after)] : [little(d.pic)]);
function learn(r) {
  lang = { ...r.language, value: r.value }; mind = understand(r.language, r.value); const all = [...r.language.pictures, ...r.language.changes, ...r.language.names.filter((e) => e.length > 1)].map((e) => ({ s: e[0].map(r.value), e }));
  const show = (w) => { const b = mind.book.find((x) => x.word === w), mineOnly = all.filter((x) => x.s.includes(w) && x.s.every((v) => v < 1000 || mind.book.findIndex((x) => x.word === v) <= mind.book.indexOf(b)));
    $("#entry").replaceChildren(el("p", b.by ? `This word is explained with words the stranger already knows: “${word(w)} means ${gloss(b.by)}”.${b.examples ? " A few pictures show what “means” does." : " It gets no picture at all."}` : `${n(b.tried)} meanings were possible. After ${b.examples} examples, 1 is left.`), box("pairs", ...mineOnly.slice(0, 6).map(({ s, e }) => { const [yes, no] = e.length === 3 ? [[e[1]], [e[2]]] : [[e[1], e[2]], [e[3], e[4]]], side = (l, t) => box("side", box("scenes", ...(l[1] ? [little(l[0]), el("span", "then"), little(l[1])] : [little(l[0])])), el("small", t)); return box("pair", el("b", gloss(s)), box("two", side(yes, "fits"), side(no, "does not fit"))); })));
    for (const c of $("#dict").children) c.setAttribute("aria-pressed", c.dataset.w == w); };
  $("#dict").replaceChildren(...mind.book.map((b) => { const c = el("button", word(b.word), "chip"); c.dataset.w = b.word; c.onclick = () => show(b.word); return c; })); show(mind.book.find((b) => word(b.word) === "inside").word);
  $("#exam").textContent = `Then comes a test: ${mind.questions} new sentences, each with four pictures. The stranger picked the right picture ${mind.right} times out of ${mind.questions}.`;
  $("#story").replaceChildren(...mind.message.map((s) => { const d = drawn(s); return box("pair", el("b", gloss(s)), box("scenes", ...(d ? scenes(d) : [el("span", "It could not imagine this one.")]))); }));
  $("#talk").hidden = false; const say = [], line = () => { $("#line").textContent = say.length ? gloss(say) : "Tap some words"; };
  $("#keys").replaceChildren(...[1, 2, 3, ...mind.book.map((b) => b.word)].map((w) => { const c = el("button", word(w), "chip"); c.onclick = () => { if (say.length < 12) say.push(w); line(); }; return c; })); $("#back").onclick = () => { say.pop(); line(); };
  $("#ask2").onclick = () => { if (!say.length) return; $("#reply").textContent = "Thinking"; $("#drawing").replaceChildren(); setTimeout(() => { const still = Object.assign([], { W: 16, H: 22 }), pair = { before: still, after: still, pairs: [] }, reads = [still, pair].some((v) => holds(say, v, mind.words, mind.ways) !== undefined), d = reads ? drawn(say, Math.floor(Math.random() * 1e6) + 1) : null; $("#reply").textContent = !reads ? "The stranger can't read words in this order. Try: child inside house." : d ? "" : "The stranger can't imagine a picture where this is true."; if (d) $("#drawing").replaceChildren(...scenes(d)); }, 30); };
  say.push(...["child", "inside", "house"].map((t) => mind.book.find((b) => word(b.word) === t).word)); line(); $("#ask2").onclick();
}
const drawn = (s, seed = 1) => imagine(s, mind, mind.sprites, { seed, tries: 40000, pair: s.some((w) => ["change", "turn"].includes(mind.words.get(w)?.sort)) });
async function compose() {
  await document.fonts.load("600 20px Letter"); const W = 256, cv = document.createElement("canvas"), g = cv.getContext("2d", { willReadFrequently: true }), file = $("#f").files[0], font = "600 17px Letter, sans-serif"; g.font = font;
  const lines = []; for (const para of $("#t").value.trim().split("\n")) { let l = ""; for (const w of para.split(" ")) { if (l && g.measureText(l + " " + w).width > W - 34) { lines.push(l); l = w; } else l = l ? l + " " + w : w; while (g.measureText(l).width > W - 34) { let k = l.length; while (g.measureText(l.slice(0, k)).width > W - 34) k--; lines.push(l.slice(0, k)); l = l.slice(k); } } lines.push(l); }
  let pic = null, ph = 0; if (file) { pic = await createImageBitmap(file); ph = Math.min(330, Math.round((W - 32) * pic.height / pic.width)); }
  const H = Math.max(32, 40 + lines.length * 21 + (ph ? ph + 14 : 0)); cv.width = W; cv.height = H; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.font = font; g.textBaseline = "top"; lines.forEach((l, i) => g.fillText(l, 17, 20 + i * 21));
  const top = 26 + lines.length * 21; if (pic) { const pw = Math.min(W - 32, Math.round(ph * pic.width / pic.height)); g.drawImage(pic, 17, top, pw, ph); }
  const d = g.getImageData(0, 0, W, H).data, v = new Float32Array(W * H), bits = []; for (let i = 0; i < v.length; i++) v[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  for (let i = 0; i < v.length; i++) { const x = i % W, y = (i / W) | 0, edge = x < 3 || y < 3 || x > W - 4 || y > H - 4, on = edge || v[i] > 127, e = pic && y >= top && !edge ? v[i] - (on ? 255 : 0) : 0; bits.push(on ? 1 : 0); if (e) { if (x < W - 1) v[i + 1] += e * 7 / 16; if (y < H - 1) { v[i + W - 1] += e * 3 / 16; v[i + W] += e * 5 / 16; v[i + W + 1] += e / 16; } } }
  const words = []; for (let i = 0; i < bits.length; i += 16) words.push(parseInt(bits.slice(i, i + 16).join(""), 2)); return words;
}
$("#make").onclick = async () => { const m = $("#msg"); m.textContent = "Writing"; try { mine = writeLetter(await compose(), lessons); const r = readLetter(mine); $("#result").hidden = false; paint($("#mine"), r, true); m.textContent = `Your letter is ${n(mine.length)} marks long. The stranger just read it from the marks alone:`; } catch (e) { m.textContent = e.message + ". Try a shorter text or no picture."; } };
$("#txt").onclick = () => save(new Blob([mine.join("")], { type: "text/plain" }), "letter.txt");
$("#png").onclick = () => { const cv = document.createElement("canvas"), w = 19 * Math.max(1, Math.round(Math.sqrt(mine.length) / 19)), h = Math.ceil(mine.length / w); plot(cv, w, h, (x, y) => mine[y * w + x], [0, 0, 0], [255, 255, 255]); cv.toBlob((b) => save(b, "letter.png")); };
const paper = (marks) => save(new Blob([sheetPdf(marks).pdf], { type: "application/pdf" }), "letter.pdf"); $("#paper").onclick = () => paper(mine); $("#firstpdf").onclick = () => paper([...first].map(Number));
new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); const s = toSheet([...first].map(Number)); plot($("#page"), s.width, s.height, (x, y) => s.dots[y * s.width + x], [0, 0, 0], [255, 255, 255]); } }, { rootMargin: "400px" }).observe($("#sheet"));
$("#shoot").onclick = () => $("#photo").click();
$("#photo").onchange = async (e) => {
  const file = e.target.files[0], say = (t) => ($("#seen").textContent = t), pause = () => new Promise((r) => setTimeout(r, 60)); e.target.value = ""; if (!file) return;
  say("Looking at the photo. This can take up to a minute."); $("#found").hidden = true; await pause();
  try {
    const img = await createImageBitmap(file), k = Math.min(1, Math.sqrt(16e6 / (img.width * img.height))), cv = document.createElement("canvas"), W = (cv.width = Math.round(img.width * k)), H = (cv.height = Math.round(img.height * k)), g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, light = new Uint8Array(W * H); for (let i = 0; i < light.length; i++) light[i] = d[4 * i] * 0.3 + d[4 * i + 1] * 0.59 + d[4 * i + 2] * 0.11;
    for (const m of proposals({ width: W, height: H, light })) { try { let fixed = 0; const r = readLetter(m, (step, f) => { if (step === "copies") fixed = f.repaired; }); $("#found").hidden = false; paint($("#found"), r, true); return say(`It worked. The stranger read ${n(m.length)} marks from your photo, and the copies repaired ${n(fixed)}:`); } catch {} await pause(); }
    say(Math.min(W, H) < 2400 ? "The letter can't be read from this photo. It has too few dots for such small marks: use the best setting of your camera." : "The letter can't be read from this photo. Take it from straight above, with the whole page in view, in good light and in focus.");
  } catch { say("This file can't be opened as a photo."); }
};
$("#first").onclick = () => save(new Blob([first], { type: "text/plain" }), "letter.txt");
const copy = (id, get, el) => ($(id).onclick = async (e) => { const b = e.currentTarget, was = b.dataset.was ??= b.textContent; try { await navigator.clipboard.writeText(get()); b.textContent = "Copied"; } catch { if (el) getSelection().selectAllChildren($(el)); b.textContent = el ? "Selected, now copy it" : "Copying is not allowed here"; } setTimeout(() => (b.textContent = was), 2500); });
copy("#copy", () => $("#ask").textContent, "#ask"); copy("#copyfirst", () => first); copy("#copymine", () => mine.join(""));
if (window.claude?.hot) { window.claude.hot.snapshot(() => ({ t: $("#t").value })); window.claude.hot.ready?.((d) => { if (d?.t) $("#t").value = d.t; }); }
if (self !== top) document.querySelectorAll(".save").forEach((b) => (b.hidden = true)); // a framed page may not save files
