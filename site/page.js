import { readLetter } from "../src/stranger.js"; import { writeLetter } from "../src/writer.js"; import lessons from "../src/lessons.json"; import once from "../site/.once.txt"; import { understand, imagine, holds } from "../src/understand.js"; import { word } from "../src/words.js"; const first = once.repeat(3);
const $ = (s) => document.querySelector(s), n = (x) => x.toLocaleString("en"), marks = Uint8Array.from(first, Number), INK = [42, 26, 0], PALE = [242, 216, 133], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function plot(cv, w, h, dot, on = INK, off) { cv.width = w; cv.height = h; const g = cv.getContext("2d"), im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = dot(i % w, (i / w) | 0), c = v ? on : off; if (c) im.data.set([...c, 255], i * 4); } g.putImageData(im, 0, 0); }
function wall() { const cv = $("#wall"), s = 5, w = Math.ceil(cv.clientWidth / s), h = Math.ceil(cv.clientHeight / s); plot(cv, w, h, (x, y) => marks[y * w + x]); }
wall(); addEventListener("resize", wall);
/** Marks as rows, side by side in as many strips as fit. */
function strips(cv, width, from, rows) { const cell = 5, wide = Math.max(1, Math.floor(cv.parentElement.clientWidth / cell / (width + 4))), tall = Math.min(rows, 60); plot(cv, wide * (width + 4), tall, (x, y) => { const k = Math.floor(x / (width + 4)), c = x % (width + 4); return c < width && marks[from + ((k * tall + y) * width + c)]; }); cv.style.width = cv.width * cell + "px"; cv.style.maxWidth = "100%"; }
const range = $("#s1 input"), show1 = () => { $("#s1 output").value = range.value; strips($("#s1 canvas"), +range.value, 18 * 330, 60); }; range.oninput = show1;
function paint(cv, r, live) { const h = r.height; plot(cv, r.width, h, () => 0, PALE, INK); const g = cv.getContext("2d"), draw = (a, b) => { const im = g.createImageData(r.width, b - a); for (let i = 0; i < r.width * (b - a); i++) im.data.set([...(r.bits[a * r.width + i] ? PALE : INK), 255], i * 4); g.putImageData(im, 0, a); };
  if (!live || calm) return draw(0, h); let y = 0; const go = () => { const b = Math.min(h, y + 5); draw(y, b); y = b; if (y < h) requestAnimationFrame(go); }; go(); }
$("#go").onclick = () => {
  const f = {}, r = readLetter([...marks], (k, v) => (f[k] = v)); $("#steps").hidden = false; learn(r);
  strips($("#s2 canvas"), 18, 0, 60);
  $("#left").innerHTML = lessons.log.map((l, i) => `<div style="--r:${i + 1}"><dd>${n(l.readings)}</dd><dt>${l.examples ? `after ${l.examples} example${l.examples > 1 ? "s" : ""}` : "before the first example"}</dt></div>`).join("");
  $("#rule").textContent = "The rule: take the first number's place and the second number's place. Subtract what is in the first from what is in the second. If the result is zero or less, go where the third number says. Otherwise go on. That is a complete computer.";
  $("#practice").textContent = `${f.practice.runs} small programs show how they start and how they end. One of them works out 6 times 7. The stranger runs them all and gets the same endings, so it knows that it understood.`;
  $("#opened").textContent = `The last chapter is one big program. The stranger runs it for ${n(f.letter.steps)} steps, and it unpacks itself into this:`;
  range.value = 8; show1(); let t = 8; const slide = () => { range.value = t; show1(); if (t++ < 18) setTimeout(slide, 260); }; calm ? ((range.value = 18), show1()) : setTimeout(slide, 700);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { paint($("#letter"), r, true); o.disconnect(); } }, { threshold: 0.05 }).observe($("#letter")); plot($("#letter"), r.width, r.height, () => 0, PALE, INK);
  $("#s1").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
};
const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); };
$("#hurt").onclick = () => {
  const m = [...marks], len = Math.floor(m.length / 3), from = Math.floor(Math.random() * (m.length - len)); m.fill(0, from, from + len);
  const cv = $("#burnt"), w = 720, h = Math.ceil(m.length / w); cv.hidden = false; plot(cv, w, h, (x, y) => m[y * w + x]); let r = null, fixed = 0; try { r = readLetter(m, (k, v) => { if (k === "copies") fixed = v.repaired; }); } catch { /* told below */ }
  $("#healed").textContent = r ? `${n(len)} marks are gone. The stranger compared the copies, repaired ${n(fixed)} marks and read the letter again, above.` : "This time the stranger could not read it."; if (r) paint($("#letter"), r, true); };
let mine = null, mind = null;
function little(p) { const cv = document.createElement("canvas"); plot(cv, p[0].length, p.length, (x, y) => p[y][x], PALE, INK); return cv; }
const box = (cls, ...kids) => { const d = document.createElement("div"); d.className = cls; d.append(...kids); return d; }, el = (t, text, cls = "") => Object.assign(document.createElement(t), { textContent: text, className: cls }), gloss = (s) => s.map(word).join(" ");
const scenes = (d) => (d.after ? [little(d.pic), el("span", "then"), little(d.after)] : [little(d.pic)]);
function learn(r) {
  mind = understand(r.language, r.value); const all = [...r.language.pictures, ...r.language.changes, ...r.language.names.filter((e) => e.length > 1)].map((e) => ({ s: e[0].map(r.value), e }));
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
$("#png").onclick = () => { const cv = document.createElement("canvas"), w = 18 * Math.max(1, Math.round(Math.sqrt(mine.length) / 18)), h = Math.ceil(mine.length / w); plot(cv, w, h, (x, y) => mine[y * w + x], [0, 0, 0], [255, 255, 255]); cv.toBlob((b) => save(b, "letter.png")); };
$("#first").onclick = () => save(new Blob([first], { type: "text/plain" }), "letter.txt");
const copy = (id, get, el) => ($(id).onclick = async (e) => { const b = e.currentTarget, was = b.dataset.was ??= b.textContent; try { await navigator.clipboard.writeText(get()); b.textContent = "Copied"; } catch { if (el) getSelection().selectAllChildren($(el)); b.textContent = el ? "Selected, now copy it" : "Copying is not allowed here"; } setTimeout(() => (b.textContent = was), 2500); });
copy("#copy", () => $("#ask").textContent, "#ask"); copy("#copyfirst", () => first); copy("#copymine", () => mine.join(""));
if (window.claude?.hot) { window.claude.hot.snapshot(() => ({ t: $("#t").value })); window.claude.hot.ready?.((d) => { if (d?.t) $("#t").value = d.t; }); }
if (self !== top) document.querySelectorAll(".save").forEach((b) => (b.hidden = true)); // a framed page may not save files
