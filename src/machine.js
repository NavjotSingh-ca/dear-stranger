// The writer's side: a small assembler for the one-rule machine.
// The rule: take the numbers x, y, z at the current place. memory[y] = memory[y] - memory[x]. If the result is 0 or less, go to z. Otherwise go 3 further.
export function assemble(build) {
  const code = [],
    labels = {},
    later = [];
  const put = (v) => {
    if (typeof v === "string") later.push([code.length, v, 0]);
    else if (Array.isArray(v)) later.push([code.length, ...v]);
    code.push(typeof v === "number" ? v & 0xffff : 0);
  };
  const A = {
    here: () => code.length,
    label: (n) => {
      labels[n] = code.length;
    },
    word: (...v) => v.forEach(put),
    sub: (x, y, z) => {
      put(x);
      put(y);
      put(z ?? code.length + 1);
    }, // memory[y] -= memory[x], then z or simply on
    clear: (y) => A.sub(y, y),
    add: (x, y) => {
      A.sub(x, "tmp");
      A.sub("tmp", y);
      A.clear("tmp");
    },
    move: (x, y) => {
      A.clear(y);
      A.add(x, y);
    },
    go: (z) => A.sub("tmp", "tmp", z),
    stop: () => {
      const h = code.length;
      A.sub("tmp", "tmp", h);
    },
  };
  build(A);
  for (const [i, n, d] of later) {
    if (!(n in labels)) throw new Error("no label " + n);
    code[i] = (labels[n] + d) & 0xffff;
  }
  return { code, labels };
}
export function step(m, pc) {
  const x = m[pc],
    y = m[pc + 1],
    z = m[pc + 2],
    r = (m[y] - m[x]) & 0xffff;
  m[y] = r;
  return r === 0 || r > 0x7fff ? z : pc + 3;
}
export function runToEnd(mem, pc, limit = 4e8) {
  const m = new Uint16Array(65536);
  m.set(mem);
  for (let i = 0; i < limit; i++) {
    const y = m[pc + 1],
      before = m[y],
      n = step(m, pc);
    if (n === pc && m[y] === before) return { m, pc, steps: i };
    pc = n;
  }
  throw new Error("does not stop");
}

/** Packs words: n > 0 means n words follow; n < 0 means take -n words from d words back; 0 ends. */
export function pack(words) {
  const out = [];
  let lit = [];
  const flush = () => {
    if (lit.length) out.push(lit.length, ...lit);
    lit = [];
  };
  const seen = new Map();
  for (let i = 0; i < words.length;) {
    let len = 0,
      dist = 0;
    const near = [1, 2, 4, 8, 16, 32, 48, 64],
      key = words[i] * 65536 + (words[i + 1] ?? 0);
    for (const s of [...near.map((d) => i - d), ...(seen.get(key) ?? []).slice(-60)]) {
      if (s < 0) continue;
      let k = 0;
      while (i + k < words.length && words[s + k] === words[i + k] && k < 30000) k++;
      if (k > len) {
        len = k;
        dist = i - s;
      }
    }
    const n = len > 2 ? len : 0;
    for (let k = 0; k < (n || 1); k++) {
      const kk = words[i + k] * 65536 + (words[i + k + 1] ?? 0);
      if (!seen.has(kk)) seen.set(kk, []);
      seen.get(kk).push(i + k);
    }
    if (n) {
      flush();
      out.push(-n & 0xffff, dist);
      i += n;
    } else {
      lit.push(words[i]);
      i++;
      if (lit.length === 30000) flush();
    }
  }
  flush();
  out.push(0);
  return out;
}
/** The program that unpacks, followed by the packed words. The result is written right behind them. */
export function letterProgram(words) {
  const packed = pack(words);
  return assemble((a) => {
    a.go("start");
    a.label("tmp");
    a.word(0);
    a.label("one");
    a.word(1);
    a.label("minus");
    a.word(-1);
    a.label("n");
    a.word(0);
    a.label("d");
    a.word(0);
    a.label("in");
    a.word("data");
    a.label("out");
    a.word("result");
    a.label("from");
    a.word(0);
    a.label("t");
    a.word(0);
    // read memory[ptr] into `to`: writes the address into the next instruction first
    const read = (ptr, to) => {
      const k = "r" + a.here();
      a.move(ptr, k);
      a.clear(to);
      a.label(k);
      a.word(0, "tmp", a.here() + 3);
      a.sub("tmp", to);
      a.clear("tmp");
    };
    const write = (from, ptr) => {
      const k = "w" + a.here();
      a.move(ptr, k);
      a.sub(from, "tmp");
      a.word("tmp");
      a.label(k);
      a.word(0, a.here() + 2);
      a.clear("tmp");
    };
    const inc = (x) => a.sub("minus", x);
    a.label("start");
    read("in", "n");
    inc("in");
    a.clear("t");
    a.sub("n", "t", "plus0"); // t = -n; 0 or less means n >= 0
    a.word("minus", "t", a.here() + 3);
    a.sub("one", "t");
    a.go("copy");
    a.label("plus0");
    a.clear("t");
    a.add("n", "t");
    a.sub("tmp", "t", "end"); // n = 0: finished
    a.label("lit");
    read("in", "t");
    write("t", "out");
    inc("in");
    inc("out");
    a.sub("one", "n", "start");
    a.go("lit");
    a.label("copy");
    read("in", "d");
    inc("in");
    a.move("out", "from");
    a.sub("d", "from");
    a.label("cp");
    read("from", "t");
    write("t", "out");
    inc("from");
    inc("out");
    a.sub("minus", "n", "cp0");
    a.go("start");
    a.label("cp0");
    a.sub("tmp", "n", "cp1");
    a.label("cp1");
    a.clear("t");
    a.sub("n", "t", "start");
    a.go("cp");
    a.label("end");
    a.stop();
    a.label("data");
    a.word(...packed);
    a.label("result");
  });
}
