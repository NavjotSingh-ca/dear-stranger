// The whole letter on one sheet of paper. Every row of the letter is a row of dots, and the rows stand under each other in columns,
// from left to right. The number of columns can't be divided by 3, so the three copies of a letter stand at different heights, and a tear across
// the page does not hit the same place in all of them. The first mark of a row is almost always there, so each column has a dark line on its left side.
const ROW = 19,
  STEP = ROW + 2;

/** Lay the marks out in columns, for a sheet of paper that is `tall` times as high as it is wide. */
export function toSheet(marks, tall = 277 / 190) {
  const rows = Math.ceil(marks.length / ROW),
    best = Math.max(1, Math.round(Math.sqrt(rows / tall / STEP))),
    columns = best % 3 ? best : best - 1,
    height = Math.ceil(rows / columns),
    width = columns * STEP - 3,
    dots = new Uint8Array(width * height);
  for (let i = 0; i < marks.length; i++)
    if (marks[i]) {
      const r = Math.floor(i / ROW);
      dots[(r % height) * width + Math.floor(r / height) * STEP + (i % ROW)] = 1;
    }
  return { width, height, dots, columns };
}

/** Scans are never quite straight. Turn the picture a little, until the dark lines of the columns stand upright. */
function straighten({ width: W, height: H, dark }) {
  const xs = [],
    ys = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (dark[y * W + x] && (x * 7 + y * 13) % 11 === 0) {
        xs.push(x);
        ys.push(y);
      }
  const sharp = (t) => {
    const c = Math.cos(t),
      s = Math.sin(t),
      pile = new Float64Array(2 * W + 2 * H);
    for (let i = 0; i < xs.length; i++) pile[Math.round(xs[i] * c + ys[i] * s) + H]++;
    let sum = 0;
    for (const n of pile) sum += n * n;
    return sum;
  };
  const best = (mid, far, step) => {
      let top = -1,
        at = mid;
      for (let i = -Math.round(far / step); i <= Math.round(far / step); i++) {
        const n = sharp(mid + i * step);
        if (n > top) {
          top = n;
          at = mid + i * step;
        }
      }
      return at;
    },
    deg = Math.PI / 180,
    t = best(best(0, 3 * deg, 0.03 * deg), 0.04 * deg, 0.004 * deg);
  if (Math.abs(t) * H < 1) return { width: W, height: H, dark };
  const c = Math.cos(t),
    s = Math.sin(t),
    out = new Uint8Array(W * H),
    mx = W / 2,
    my = H / 2;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = Math.round(mx + (x - mx) * c - (y - my) * s),
        v = Math.round(my + (x - mx) * s + (y - my) * c);
      if (u >= 0 && u < W && v >= 0 && v < H) out[y * W + x] = dark[v * W + u];
    }
  return { width: W, height: H, dark: out };
}

/** The other way: from a flat scan of the sheet to the marks. `dark` has 1 for a dark dot. One mark must be at least about 2 dots wide. */
export function fromSheet(picture) {
  const { width: W, height: H, dark } = straighten(picture);
  const across = new Uint32Array(W),
    down = new Uint32Array(H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (dark[y * W + x]) {
        across[x]++;
        down[y]++;
      }
  // The dark lines on the left side of the columns stand at equal distances. Other lines may be dark too, but do not fit in between.
  const most = across.reduce((a, b) => Math.max(a, b), 0),
    found = [];
  for (let x = 0; x < W; x++)
    if (across[x] > most * 0.75) {
      const from = x;
      while (across[x + 1] > most * 0.75) x++;
      found.push((from + x + 1) / 2);
    }
  const none = () => new Error("There are no columns of marks in this picture");
  let lines = [],
    near = 0;
  for (let i = 0; i < found.length; i++)
    for (let j = i + 1; j < Math.min(found.length, i + 9); j++) {
      // walk from line to line, and correct the distance on the way
      const l = [found[i], found[j]];
      let d = found[j] - found[i],
        k = 1,
        missed = 0;
      if (d < STEP * 1.5) continue;
      while (missed < 3) {
        k++;
        const at = found[i] + k * d,
          x = found.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
        if (Math.abs(x - at) < (0.7 * d) / STEP) {
          l.push(x);
          d = (x - found[i]) / k;
          missed = 0;
        } else missed++;
      }
      if (l.length > lines.length) {
        lines = l;
        near = d;
      }
    }
  if (lines.length < 2) throw none();
  let steps = Math.round((lines.at(-1) - lines[0]) / near);
  near = (lines.at(-1) - lines[0]) / steps;
  const size = near / STEP,
    there = (x) => {
      let n = 0;
      for (let i = Math.floor(x - size / 4); i <= x + size / 4; i++) n = Math.max(n, across[i] ?? 0);
      return n > most * 0.15;
    };
  let left = lines[0],
    columns = steps + 1;
  while (there(left - near)) {
    left -= near;
    columns++;
  }
  while (there(left + columns * near)) columns++;
  const full = columns * size * 0.4,
    top = down.findIndex((n) => n > full),
    end = down.findLastIndex((n) => n > full),
    tall = end + 1 - top,
    marks = [];
  // How many rows? With the right number, the upper and the lower half of a mark are always the same.
  const differ = (n) => {
    let bad = 0;
    for (let c = 0; c < columns; c++)
      for (let r = 0; r < n; r++)
        for (let i = 0; i < 6; i++) {
          const x = Math.floor(left + (c * STEP + i) * size),
            y = top + (r * tall) / n,
            q = tall / n;
          bad += dark[Math.floor(y + 0.28 * q) * W + x] !== dark[Math.floor(y + 0.72 * q) * W + x];
        }
    return bad;
  };
  const guess = Math.round(tall / size),
    rows = [0, -1, 1, -2, 2, -3, 3]
      .map((d) => guess + d)
      .filter((n) => n > 0)
      .map((n) => [differ(n), n])
      .reduce((a, b) => (b[0] < a[0] ? b : a))[1],
    high = tall / rows;
  // The last column may be so short that it has no line, so look one column further
  for (let c = 0; c <= columns; c++)
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < ROW; i++) {
        const x = Math.floor(left + (c * STEP + i) * size),
          y = Math.floor(top + (r + 0.5) * high);
        marks.push(x < W && dark[y * W + x] ? 1 : 0);
      }
  let n = marks.length;
  while (n > ROW && marks.slice(n - ROW, n).every((m) => !m)) n -= ROW;
  return marks.slice(0, n);
}

/** The sheet as a PDF of one A4 page. `pack` may make the picture in it smaller (zlib). */
export function sheetPdf(marks, pack = null) {
  const s = toSheet(marks),
    Z = 3,
    w = s.width * Z,
    h = s.height * Z,
    line = Math.ceil(w / 8),
    raw = new Uint8Array(line * h).fill(255),
    mm = 72 / 25.4,
    size = Math.min(190 / s.width, 277 / s.height, 1) * mm,
    pw = s.width * size,
    ph = s.height * size;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (s.dots[Math.floor(y / Z) * s.width + Math.floor(x / Z)])
        raw[y * line + (x >> 3)] &= ~(128 >> (x & 7));
  const data = pack ? pack(raw) : raw,
    enc = new TextEncoder(),
    parts = [],
    at = [];
  let n = 0;
  const put = (x) => {
      const b = typeof x === "string" ? enc.encode(x) : x;
      parts.push(b);
      n += b.length;
    },
    obj = (i, head, body) => {
      at[i] = n;
      put(`${i} 0 obj\n${head}\n`);
      if (body) {
        put("stream\n");
        put(body);
        put("\nendstream\n");
      }
      put("endobj\n");
    };
  const draw = enc.encode(
    `q ${pw.toFixed(3)} 0 0 ${ph.toFixed(3)} ${((210 * mm - pw) / 2).toFixed(3)} ${((297 * mm - ph) / 2).toFixed(3)} cm /I Do Q`,
  );
  put("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>");
  obj(
    3,
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${(210 * mm).toFixed(3)} ${(297 * mm).toFixed(3)}]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>`,
  );
  obj(4, `<</Length ${draw.length}>>`, draw);
  obj(
    5,
    `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceGray/BitsPerComponent 1${pack ? "/Filter/FlateDecode" : ""}/Length ${data.length}>>`,
    data,
  );
  const xref = n;
  put(
    `xref\n0 6\n0000000000 65535 f \n${at
      .slice(1)
      .map((a) => String(a).padStart(10, "0") + " 00000 n \n")
      .join("")}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`,
  );
  const out = new Uint8Array(n);
  let p = 0;
  for (const b of parts) {
    out.set(b, p);
    p += b.length;
  }
  return { pdf: out, ...s, mm: size / mm };
}
