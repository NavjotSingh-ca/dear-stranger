import { readLetter } from "../src/stranger.js"; import { writeLetter } from "../src/writer.js"; import lessons from "../src/lessons.json"; import first from "../letters/first.txt";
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
  const f = {}, r = readLetter([...marks], (k, v) => (f[k] = v)); $("#steps").hidden = false;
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
let mine = null;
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
