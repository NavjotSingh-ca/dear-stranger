// Reads and writes simple PNG pictures (no dependencies).
import { inflateSync, deflateSync } from "node:zlib";
/** Gives { width, height, dots }: 1 for a light dot. */
export function readPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("This is not a PNG picture");
  let at = 8,
    head,
    pal;
  const data = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at),
      type = buf.toString("latin1", at + 4, at + 8),
      d = buf.subarray(at + 8, at + 8 + n);
    if (type === "IHDR") head = d;
    if (type === "PLTE") pal = d;
    if (type === "IDAT") data.push(d);
    at += n + 12;
  }
  const width = head.readUInt32BE(0),
    height = head.readUInt32BE(4),
    depth = head[8],
    kind = head[9];
  if (head[12] || depth > 8) throw new Error("Save the picture as a normal PNG with 8 bits per colour first");
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind],
    bpp = Math.max(1, (ch * depth) >> 3),
    line = Math.ceil((width * ch * depth) / 8),
    raw = inflateSync(Buffer.concat(data)),
    px = Buffer.alloc(line * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const a = x >= bpp ? px[y * line + x - bpp] : 0,
        b = y ? px[(y - 1) * line + x] : 0,
        c = y && x >= bpp ? px[(y - 1) * line + x - bpp] : 0,
        p = a + b - c,
        pa = Math.abs(p - a),
        pb = Math.abs(p - b),
        pc = Math.abs(p - c);
      px[y * line + x] =
        raw[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    }
  }
  const v = (x, y, c) => {
      const i = (x * ch + c) * depth,
        b = px[y * line + (i >> 3)];
      return depth === 8
        ? b
        : ((b >> (8 - depth - (i & 7))) & ((1 << depth) - 1)) * (kind === 3 ? 1 : 255 / ((1 << depth) - 1));
    },
    dots = [],
    light = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let r, g, b;
      if (kind === 3) {
        const i = v(x, y, 0) * 3;
        [r, g, b] = pal.subarray(i, i + 3);
      } else if (ch < 3) r = g = b = v(x, y, 0);
      else [r, g, b] = [v(x, y, 0), v(x, y, 1), v(x, y, 2)];
      light[y * width + x] = Math.round(r * 0.3 + g * 0.59 + b * 0.11);
      dots.push(light[y * width + x] > 127 ? 1 : 0);
    }
  return { width, height, dots, light };
}
const crcT = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  }),
  crc = (b) => {
    let c = ~0;
    for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  };
export function writePng(width, height, dots) {
  const line = Math.ceil(width / 8),
    raw = Buffer.alloc((line + 1) * height);
  for (let i = 0; i < dots.length; i++)
    if (dots[i]) {
      const x = i % width,
        y = (i / width) | 0;
      raw[y * (line + 1) + 1 + (x >> 3)] |= 128 >> (x & 7);
    }
  const chunk = (t, d) => {
      const b = Buffer.concat([Buffer.from(t, "latin1"), d]),
        n = Buffer.alloc(4),
        c = Buffer.alloc(4);
      n.writeUInt32BE(d.length);
      c.writeUInt32BE(crc(b));
      return Buffer.concat([n, b, c]);
    },
    h = Buffer.alloc(13);
  h.writeUInt32BE(width);
  h.writeUInt32BE(height, 4);
  h[8] = 1;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", h),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
