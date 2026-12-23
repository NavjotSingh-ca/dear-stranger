// From a photo of the printed sheet to the marks. The sheet may be tilted, a little curved, and badly lit.
// It follows the dark line at the left side of every column, then counts the rows along each line, and looks at every mark.
// This is a tool of ours, not a part of the stranger: a stranger with eyes does not need it.
import { fromSheet } from "./sheet.js";
const ROW = 19,
  STEP = 21;

/** How dark each dot is, from 0 to 1, compared with the paper and the ink around it. */
function ink(light, W, H) {
  const b = Math.max(4, Math.round(W / 250)),
    w = Math.ceil(W / b),
    h = Math.ceil(H / b),
    hi = new Float32Array(w * h),
    lo = new Float32Array(w * h).fill(255);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = ((y / b) | 0) * w + ((x / b) | 0),
        v = light[y * W + x];
      if (v > hi[i]) hi[i] = v;
      if (v < lo[i]) lo[i] = v;
    }
  const around = (a, r, f) => {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = a[y * w + x];
        for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++)
          for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) v = f(v, a[j * w + i]);
        out[y * w + x] = v;
      }
    return out;
  };
  const soft = (a) => {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0,
          n = 0;
        for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++)
          for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) {
            s += a[j * w + i];
            n++;
          }
        out[y * w + x] = s / n;
      }
    return out;
  };
  const white = soft(around(hi, 3, Math.max)),
    black = soft(around(lo, 3, Math.min)),
    spans = Array.from(white, (v, i) => v - black[i]).sort((p, q) => p - q),
    least = spans[Math.floor(spans.length * 0.6)] * 0.35,
    out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / b - 0.5)),
      j = fy | 0,
      v = fy - j;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / b - 0.5)),
        i = fx | 0,
        u = fx - i,
        k = j * w + i,
        mix = (a) => (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v,
        p = mix(white),
        q = mix(black);
      out[y * W + x] = p - q < least ? 0 : Math.min(1, Math.max(0, (p - light[y * W + x]) / (p - q)));
    }
  }
  return out;
}

/** The best curve a + b x + c x x through points, where points that lie far off count less and less. */
function curve(xs, ys, ws) {
  let k = [0, 0, 0];
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length,
    sx = Math.max(1e-9, ...xs.map((x) => Math.abs(x - mx))),
    u = xs.map((x) => (x - mx) / sx);
  let w = [...ws];
  for (let round = 0; round < 8; round++) {
    const A = [
      [1e-9, 0, 0, 0],
      [0, 1e-6, 0, 0],
      [0, 0, 1e-6, 0],
    ];
    for (let i = 0; i < u.length; i++) {
      const f = [1, u[i], u[i] * u[i]];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) A[r][c] += w[i] * f[r] * f[c];
        A[r][3] += w[i] * f[r] * ys[i];
      }
    }
    for (let r = 0; r < 3; r++) {
      for (let q = r + 1; q < 3; q++) {
        const f = A[q][r] / A[r][r];
        for (let c = r; c < 4; c++) A[q][c] -= f * A[r][c];
      }
    }
    for (let r = 2; r >= 0; r--) {
      let s = A[r][3];
      for (let c = r + 1; c < 3; c++) s -= A[r][c] * k[c];
      k[r] = s / A[r][r];
    }
    const off = u.map((x, i) => Math.abs(ys[i] - k[0] - k[1] * x - k[2] * x * x)),
      mid = [...off].sort((a, b) => a - b)[off.length >> 1] + 1e-6;
    w = ws.map((v, i) => v / (1 + (off[i] / (2.5 * mid)) ** 2));
  }
  return (x) => {
    const q = (x - mx) / sx;
    return k[0] + k[1] * q + k[2] * q * q;
  };
}

/** `light` holds the brightness of each dot, 0 to 255. Gives the marks, and where each column and row was found. */
export function fromPhoto({ width: W, height: H, light }) {
  const v = ink(light, W, H),
    at = (x, y) => {
      if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return 0;
      const i = x | 0,
        j = y | 0,
        a = x - i,
        b = y - j,
        k = j * W + i;
      return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + W] * (1 - a) + v[k + W + 1] * a) * b;
    },
    none = () => new Error("The columns of marks can't be found in this photo");

  // 1. In a band across the middle: how do the lines lean, and how far apart are they?
  const y0 = H / 2,
    band = H / 40,
    pile = (s) => {
      const p = new Float32Array(W);
      for (let y = Math.ceil(y0 - band); y <= y0 + band; y++) {
        const d = s * (y - y0);
        for (let x = Math.floor(W * 0.36); x < W * 0.64; x++) {
          const q = Math.round(x - d);
          if (q >= 0 && q < W) p[q] += v[y * W + x];
        }
      }
      return p;
    };
  let lean = 0,
    top = -1;
  for (let s = -0.2; s <= 0.2; s += 0.004) {
    let n = 0;
    for (const q of pile(s)) n += q * q * q;
    if (n > top) {
      top = n;
      lean = s;
    }
  }
  const p = pile(lean),
    mean = p.reduce((a, b) => a + b, 0) / (W * 0.28),
    like = (d) => {
      let n = 0;
      for (let x = Math.ceil(W * 0.38); x + d < W * 0.62; x++) n += (p[x] - mean) * (p[x + d] - mean);
      return n / (W * 0.24 - d);
    };
  let gap = 0;
  top = -1;
  const all = [];
  for (let d = Math.round(W / 70); d < W / 15; d++) {
    const n = like(d);
    all[d] = n;
    if (n > top) top = n;
  }
  for (let d = Math.round(W / 70); d < W / 15 && !gap; d++)
    if (all[d] > 0.75 * top && all[d] >= (all[d - 1] ?? -1) && all[d] >= (all[d + 1] ?? -1)) gap = d;
  if (!gap) throw none();
  // A line is dark, and the marks next to it are empty: two on its left, one on its right.
  const lineAt = (x, t, m) => {
    let n = 0;
    for (let y = -band; y <= band; y += m) {
      const q = x + t * y,
        z = y0 + y;
      n += at(q, z) - Math.max(at(q - m, z), at(q - 1.8 * m, z), at(q + m, z));
    }
    return (n * m) / (2 * band);
  };
  const nearby = (x, t, m, far) => {
    let best = [x, t, -1];
    for (let d = -0.02; d <= 0.0201; d += 0.005)
      for (let q = x - far; q <= x + far; q += 0.2 * m) {
        const n = lineAt(q, t + d, m);
        if (n > best[2]) best = [q, t + d, n];
      }
    return best;
  };
  const size = gap / STEP;
  let first = null;
  for (let x = W * 0.42; x < W * 0.58; x += 0.25 * size) {
    const n =
      lineAt(x, lean, size) +
      0.7 * (nearby(x + gap, lean, size, size)[2] + nearby(x - gap, lean, size, size)[2]);
    if (!first || n > first[1]) first = [x, n];
  }
  first = nearby(first[0], lean, size, size * 0.4);
  const enough = 0.4 * first[2],
    walk = (way) => {
      const got = [];
      let [x, t] = first,
        d = gap,
        bend = 0,
        missed = 0;
      while (missed < 3) {
        const [q, u, n] = nearby(x + way * d, t + bend, d / STEP, (1.2 * d) / STEP);
        if (q < 0 || q >= W) break;
        const good = n > enough;
        if (good) {
          d = 0.6 * d + 0.4 * Math.abs(q - x);
          bend = 0.8 * bend + 0.2 * (u - t);
          x = q;
          t = u;
          missed = 0;
        } else {
          x += way * d;
          t += bend;
          missed++;
        }
        got.push([x, t, good]);
      }
      while (got.length && !got.at(-1)[2]) got.pop();
      return got;
    };
  const start = [...walk(-1).reverse(), first, ...walk(1)],
    C = start.length,
    ids = start.map((_, i) => i);
  if (C < 3) throw none();

  // 2. Follow the lines up and down.
  const hop = 3 * size,
    lines = ids.map(() => new Map()),
    slot = (y) => Math.round((y - y0) / hop),
    S = [];
  const leans = curve(
    ids,
    start.map((q) => q[1]),
    ids.map(() => 1),
  );
  for (const way of [-1, 1]) {
    let x = start.map((q) => q[0]),
      lead = ids.map((c) => leans(c) * way * hop);
    for (let y = y0, n = 0; y > -hop && y < H + hop; y += way * hop, n += way) {
      if (n) x = x.map((q, c) => q + lead[c]);
      const off = [],
        w = [];
      for (const c of ids) {
        const m =
          Math.abs(
            (x[Math.min(C - 1, c + 1)] - x[Math.max(0, c - 1)]) /
              (Math.min(C - 1, c + 1) - Math.max(0, c - 1)),
          ) / STEP;
        let best = 0,
          o = 0;
        for (let k = -6; k <= 6; k++) {
          const d = (k / 6) * 1.1 * m;
          let s = 0;
          for (let j = -8; j <= 8; j++) {
            const yy = y + j * m,
              xx = x[c] + d + (lead[c] / (way * hop)) * j * m;
            s += at(xx, yy) - Math.max(at(xx - m, yy), at(xx - 1.8 * m, yy), at(xx + m, yy));
          }
          if (s > best) {
            best = s;
            o = d;
          }
        }
        off.push(o);
        w.push(best > 5 ? best : 0.001);
      }
      const f = curve(ids, off, w),
        sure = Math.min(1, w.filter((q) => q > 5).length / (C / 2));
      const own = off.map((o, c) => (w[c] > 5 && Math.abs(o - f(c)) < 0.9 * size ? o - f(c) : 0));
      x = x.map((q, c) => q + 0.6 * sure * f(c) + 0.4 * own[c]);
      if (n) lead = lead.map((q, c) => q + 0.12 * sure * f(c) + 0.04 * own[c]);
      for (const c of ids) lines[c].set(n, x[c]);
    }
  }
  const lineX = (c, y) => {
      const q = (y - y0) / hop,
        n = Math.floor(q),
        a = lines[c].get(n) ?? lines[c].get(n + 1),
        b = lines[c].get(n + 1) ?? a;
      return a + (b - a) * (q - n);
    },
    wide = (c, y) => (c < C - 1 ? lineX(c + 1, y) - lineX(c, y) : lineX(c, y) - lineX(c - 1, y)) / STEP;

  // 3. Where do the columns begin and end? That also shows how the rows lean.
  const dark = (c, y) => {
    const x = lineX(c, y),
      m = wide(c, y);
    return at(x, y) - Math.max(at(x - m, y), at(x - 1.8 * m, y), at(x + m, y)) > 0.35 ? 1 : 0;
  };
  const edge = (c, way) => {
    let run = [],
      last = y0;
    const s = size / 3;
    for (let y = y0; y > 0 && y < H; y += way * s) {
      const d = dark(c, y);
      run.push(d);
      if (run.length > 60) run.shift();
      if (d) last = y;
      if (run.length === 60 && run.reduce((a, b) => a + b, 0) < 2) break;
    }
    return last + (way * s) / 2;
  };
  const tops = ids.map((c) => edge(c, -1)),
    ends = ids.map((c) => edge(c, 1)),
    one = ids.map(() => 1);
  /** A smooth curve through the edges, then as far beside it as most columns nearby are: paper bends in its own ways. */
  const along = (list) => {
      const f = curve(ids, list, one),
        rest = list.map((y, c) => y - f(c)),
        mid = ids.map((c) => {
          const near = rest.slice(Math.max(0, c - 3), c + 4).sort((a, b) => a - b);
          return near[near.length >> 1];
        }),
        soft = ids.map((c) => {
          const near = mid.slice(Math.max(0, c - 2), c + 3);
          return near.reduce((a, b) => a + b, 0) / near.length;
        });
      return (x) => {
        const i = Math.min(C - 2, Math.max(0, Math.floor(x)));
        return f(x) + soft[i] + (soft[i + 1] - soft[i]) * (x - i);
      };
    },
    topF = along(tops),
    endF = along(ends);
  const leanAt = (c, y) => {
    const f = (g, way) => {
        const a = Math.max(0, c - 0.5),
          b = Math.min(C - 1, c + 0.5);
        return (
          (((g(b) - g(a)) /
            (lineX(Math.min(C - 1, Math.round(c + 1)), g(c)) - lineX(Math.max(0, Math.round(c - 1)), g(c)))) *
            (Math.min(C - 1, Math.round(c + 1)) - Math.max(0, Math.round(c - 1)))) /
          (b - a)
        );
      },
      a = topF(c),
      b = endF(c),
      t = Math.min(1.1, Math.max(-0.1, (y - a) / (b - a)));
    return f(topF) * (1 - t) + f(endF) * t;
  };

  // 4. Count the rows. Marks change only where one row ends and the next begins. All columns count together, since a row runs across the whole page.
  const tall = ids.map((c) => endF(c) - topF(c)),
    change = ids.map((c) => {
      const from = Math.floor(topF(c) - 30 * size),
        E = new Float32Array(Math.ceil(tall[c] + 60 * size) + 1);
      let before = null;
      for (let n = 0; n < E.length; n++) {
        const y = from + n,
          now = [],
          m = wide(c, y),
          x = lineX(c, y),
          t = leanAt(c, y);
        for (let i = -0.25; i < ROW - 1; i += 0.5) now.push(at(x + i * m, y + 0.5 + t * i * m));
        if (before) {
          let d = 0;
          for (let i = 0; i < now.length; i++) d += Math.abs(now[i] - before[i]);
          E[n] = d;
        }
        before = now;
      }
      return { from, E };
    });
  /** Where in its row is the point `t` of the way down column c, if a row is `s` of the column? As an angle, with its strength. */
  const wave = (c, t, s, half = 24) => {
      const { from, E } = change[c],
        mid = topF(c) + t * tall[c],
        row = s * tall[c],
        reach = half * row;
      let a = 0,
        b = 0,
        n = 0;
      for (
        let y = Math.max(from, Math.ceil(mid - reach));
        y <= Math.min(from + E.length - 1, mid + reach);
        y++
      ) {
        const e = E[y - from] * (1 - Math.abs(y - mid) / reach),
          q = (-2 * Math.PI * (y - mid)) / row;
        a += e * Math.cos(q);
        b += e * Math.sin(q);
        n += e;
      }
      return [a / (n + 1e-3), b / (n + 1e-3)];
    },
    turn = (q) => q - Math.round(q);
  const scale = ids.map(() => 1); // seen at an angle, the rows are a little larger on one side of the page
  const best = (t, guess, part) => {
    let top = null;
    for (let k = -10; k <= 10; k++) {
      const s = guess * (1 + (part * k) / 10);
      let n = 0;
      const f = ids.map((c) => {
        const w = wave(c, t, s * scale[c]);
        n += w[0] * w[0] + w[1] * w[1];
        return w;
      });
      if (!top || n > top.n) top = { n, s, f };
    }
    return top;
  };
  const fit = (t, s) => {
    const near = ids.map((c) => {
        let top = null;
        for (let k = -12; k <= 12; k++) {
          const q = scale[c] * (1 + 0.005 * k);
          let n = 0;
          for (let d = Math.max(0, c - 2); d <= Math.min(C - 1, c + 2); d++) {
            const w = wave(d, t, s * q);
            n += w[0] * w[0] + w[1] * w[1];
          }
          if (!top || n > top[0]) top = [n, q];
        }
        return top;
      }),
      f = curve(
        ids,
        near.map((q) => q[1]),
        near.map((q) => q[0] + 1e-6),
      );
    for (const c of ids) scale[c] = f(c);
  };
  const guess = ids.map((c) => wide(c, topF(c) + tall[c] / 2) / tall[c]).sort((p, q) => p - q)[C >> 1],
    rough = best(0.5, guess, 0.1);
  fit(0.5, rough.s);
  const heart = best(0.5, rough.s, 0.02),
    middle = [...scale],
    nodes = ids.map(() => []),
    angle = (w) => Math.atan2(w[1], w[0]) / (2 * Math.PI);
  for (const way of [-1, 1]) {
    let t = 0.5,
      k = 0,
      { s, f } = heart,
      round = 0;
    for (const c of ids) scale[c] = middle[c];
    const own = f.map(angle),
      power = f.map((q) => Math.hypot(...q));
    // At the start, neighbours are less than half a row apart. Weak columns, where little changes, take the place between their neighbours.
    const firm = power.map((q) => q > 0.35 * [...power].sort((a, b) => a - b)[C >> 1]);
    let last = firm.indexOf(true);
    for (let c = last + 1; c < C; c++)
      if (firm[c]) {
        own[c] = own[last] + turn(own[c] - own[last]);
        last = c;
      }
    const settle = () => {
      const now = [...own];
      for (const c of ids) {
        let n = 0,
          sx = 0,
          sy = 0,
          xx = 0,
          xy = 0;
        for (let d = -4; d <= 4; d++)
          if (d && firm[c + d]) {
            n++;
            sx += d;
            sy += now[c + d];
            xx += d * d;
            xy += d * now[c + d];
          }
        if (n < 2) continue;
        const slope = (n * xy - sx * sy) / (n * xx - sx * sx || 1),
          m = (sy - slope * sx) / n;
        if (!firm[c] || Math.abs(now[c] - m) > 0.45) own[c] = m;
      }
    };
    settle();
    if (way > 0) for (const c of ids) nodes[c].push([own[c], topF(c) + t * tall[c]]);
    while (t > -0.02 && t < 1.02) {
      if (++round % 12 === 0 && t > 0.05 && t < 0.95) fit(t, s);
      const u = t + way * 6 * s,
        w = best(u, s, 0.012);
      let a = 0,
        b = 0;
      for (const c of ids) {
        a += w.f[c][0] * f[c][0] + w.f[c][1] * f[c][1];
        b += w.f[c][1] * f[c][0] - w.f[c][0] * f[c][1];
      } // how far the angle moved, in all columns
      const step = way * 6 + (Math.hypot(a, b) > 0.02 ? Math.atan2(b, a) / (2 * Math.PI) : 0);
      k += step;
      t = u;
      s = 0.5 * s + 0.2 * w.s + (0.3 * way * 6 * s) / step;
      f = w.f;
      for (const c of ids) {
        const sure = t > 0.005 && t < 0.995 ? Math.min(1, Math.hypot(...f[c]) * 6) : 0;
        own[c] += 0.5 * sure * turn(angle(f[c]) - k - own[c]);
        firm[c] = sure > 0.5;
      }
      settle();
      for (const c of ids) nodes[c].push([k + own[c], topF(c) + t * tall[c]]);
    }
  }
  const rowsAt = nodes.map((list) => list.sort((a, b) => a[0] - b[0]));
  const place = (list, k) => {
      let i = list.findIndex((f) => f[0] > k);
      if (i < 1) i = i < 0 ? list.length - 1 : 1;
      const [a, p] = list[i - 1],
        [b, q] = list[i];
      return p + ((q - p) * (k - a)) / (b - a);
    },
    count = (list, y) => {
      let i = list.findIndex((f) => f[1] > y);
      if (i < 1) i = i < 0 ? list.length - 1 : 1;
      const [a, p] = list[i - 1],
        [b, q] = list[i];
      return a + ((b - a) * (y - p)) / (q - p);
    };
  // The upper edge is row 0. Some columns begin or end with empty rows, so ask the columns nearby too.
  const most = (list) => {
      const n = new Map();
      for (const q of list) n.set(q, (n.get(q) ?? 0) + 1);
      return [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    },
    begins = ids.map((c) => Math.round(count(rowsAt[c], tops[c])));
  const zero = ids.map((c) => most(begins.slice(Math.max(0, Math.min(c - 5, C - 11)), Math.max(11, c + 6)))),
    Y = (c, r) => place(rowsAt[c], r + zero[c]),
    full = ids.map((c) => Math.round(count(rowsAt[c], ends[c])) - zero[c]);
  const votes = new Map();
  for (const n of full) votes.set(n, (votes.get(n) ?? 0) + 1);
  const usual = [...full].sort((a, b) => a - b)[C >> 1],
    rows = Math.max(
      ...[...votes].filter(([n, k]) => k >= C / 6 && Math.abs(n - usual) < 4).map(([n]) => n),
      usual,
    );

  // 5. Look at every mark.
  const marks = [],
    strength = [];
  let doubt = 0;
  for (const c of ids)
    for (let r = 0; r < rows; r++) {
      const y = (Y(c, r) + Y(c, r + 1)) / 2,
        y1 = c < C - 1 ? (Y(c + 1, r) + Y(c + 1, r + 1)) / 2 : y + leanAt(c, y) * STEP * wide(c, y),
        a = lineX(c, y),
        b = c < C - 1 ? lineX(c + 1, y1) : a + STEP * wide(c, y),
        z = size * 0.18;
      for (let i = 0; i < ROW; i++) {
        const t = i / STEP,
          x = a + (b - a) * t,
          q = y + (y1 - y) * t,
          d = (2 * at(x, q) + at(x - z, q) + at(x + z, q) + at(x, q - z) + at(x, q + z)) / 6;
        marks.push(d > 0.5 ? 1 : 0);
        strength.push(d);
        if (d > 0.35 && d < 0.65) doubt++;
      }
    }
  let n = marks.length;
  while (n > ROW && marks.slice(n - ROW, n).every((m) => !m)) n -= ROW;
  return {
    marks: marks.slice(0, n),
    columns: C,
    rows,
    doubt: doubt / marks.length,
    full,
    tops: ids.map((c) => Math.round(count(rowsAt[c], tops[c]) - zero[c])),
    lineX,
    Y,
  };
}

/** A quarter turn to the right. */
const turned = ({ width: W, height: H, light }) => {
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[x * H + (H - 1 - y)] = light[y * W + x];
  return { width: H, height: W, light: out };
};

/** Ways to see the marks in a photo or a scan, best first, whichever side is up. The reader has to find out which one makes sense. */
export function* proposals(picture) {
  let p = picture.width > picture.height ? turned(picture) : picture;
  for (let half = 0; half < 2; half++) {
    try {
      yield fromPhoto(p).marks;
    } catch {}
    try {
      yield fromSheet({ ...p, dark: Uint8Array.from(p.light, (v) => (v < 128 ? 1 : 0)) });
    } catch {}
    if (!half) p = turned(turned(p));
  }
}
