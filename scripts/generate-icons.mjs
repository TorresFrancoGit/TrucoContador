import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '..', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

// Minimal zero-dependency PNG encoder (RGBA8)
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', idat), makeChunk('IEND', Buffer.alloc(0))]);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blendOver(dst, r, g, b, a) {
  if (a <= 0) return;
  const inv = 1 - a;
  dst[0] = r * a + dst[0] * inv;
  dst[1] = g * a + dst[1] * inv;
  dst[2] = b * a + dst[2] * inv;
  dst[3] = a + dst[3] * inv;
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return {
    d: Math.hypot(pax - bax * h, pay - bay * h),
    t: h,
    cross: (pax * bay - pay * bax) / Math.hypot(bax, bay),
  };
}

function renderIcon(size, { maskable = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.72 : 0.92;

  // Matchstick definitions in normalized [-1, 1] icon coordinates
  const half = 0.45 * scale;
  const diag = 0.47 * scale;
  const rShaft = 0.046 * scale;
  const rHead = 0.072 * scale;

  const matches = [
    // 1: Top
    { ax: -half, ay: -half, bx: half, by: -half, headAtA: true },
    // 2: Right
    { ax: half, ay: -half, bx: half, by: half, headAtA: true },
    // 3: Bottom
    { ax: half, ay: half, bx: -half, by: half, headAtA: true },
    // 4: Left
    { ax: -half, ay: half, bx: -half, by: -half, headAtA: true },
    // 5: Diagonal on top
    { ax: -diag, ay: diag, bx: diag, by: -diag, headAtA: false },
  ];

  const aa = 1.6 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized [-1, 1]
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;

      const px = [0, 0, 0, 0];

      // Outer shape (full square for maskable / iOS, rounded for standard)
      const outerD = maskable ? -1 : sdRoundedBox(nx, ny, 0.98, 0.98, 0.42);
      const outerAlpha = clamp(0.5 - outerD / (aa * 2), 0, 1);
      if (outerAlpha <= 0) continue;

      // Wood frame background
      const diagGrad = clamp((nx + ny) * 0.35 + 0.5, 0, 1);
      const woodR = lerp(74, 28, diagGrad);
      const woodG = lerp(43, 16, diagGrad);
      const woodB = lerp(22, 8, diagGrad);
      blendOver(px, woodR, woodG, woodB, outerAlpha);

      // Inner felt pad
      const padHalf = maskable ? 0.86 : 0.87;
      const padRadius = maskable ? 0.24 : 0.32;
      const feltD = sdRoundedBox(nx, ny, padHalf, padHalf, padRadius);
      const feltAlpha = clamp(0.5 - feltD / (aa * 2), 0, 1);

      if (feltAlpha > 0) {
        const radial = clamp(Math.hypot(nx * 0.95, (ny + 0.1) * 0.95) / 1.25, 0, 1);
        const feltR = lerp(24, 9, radial);
        const feltG = lerp(92, 36, radial);
        const feltB = lerp(59, 23, radial);
        blendOver(px, feltR, feltG, feltB, feltAlpha * outerAlpha);
      }

      // Gold hairline trim around felt
      const ringD = Math.abs(feltD) - 0.011;
      const ringAlpha = clamp(0.5 - ringD / (aa * 2), 0, 1) * 0.65;
      if (ringAlpha > 0) {
        blendOver(px, 218, 174, 90, ringAlpha * outerAlpha);
      }

      // Render 5 matchsticks with drop shadow
      for (const m of matches) {
        const hx = m.headAtA ? m.ax : m.bx;
        const hy = m.headAtA ? m.ay : m.by;

        // Soft drop shadow offset down-right
        const shShaft = sdSegment(nx - 0.014, ny - 0.026, m.ax, m.ay, m.bx, m.by);
        const shHead = Math.hypot(nx - 0.014 - hx, ny - 0.026 - hy) - rHead * 1.05;
        const shDist = Math.min(shShaft.d - rShaft, shHead);
        const shAlpha = clamp((0.045 - shDist) / 0.065, 0, 1) * 0.42;
        if (shAlpha > 0) {
          blendOver(px, 0, 0, 0, shAlpha * outerAlpha);
        }

        // Wooden shaft
        const seg = sdSegment(nx, ny, m.ax, m.ay, m.bx, m.by);
        const shaftAlpha = clamp(0.5 - (seg.d - rShaft) / (aa * 2), 0, 1);
        if (shaftAlpha > 0) {
          const lit = clamp(0.5 - seg.cross / (rShaft * 2.2), 0, 1);
          const sr = lerp(192, 250, lit);
          const sg = lerp(146, 230, lit);
          const sb = lerp(84, 188, lit);
          blendOver(px, sr, sg, sb, shaftAlpha * outerAlpha);
        }

        // Crimson match head
        const hd = Math.hypot(nx - hx, ny - hy) - rHead;
        const headAlpha = clamp(0.5 - hd / (aa * 2), 0, 1);
        if (headAlpha > 0) {
          const spec = clamp(1 - Math.hypot(nx - (hx - rHead * 0.3), ny - (hy - rHead * 0.3)) / (rHead * 1.45), 0, 1);
          const hr = lerp(155, 255, Math.pow(spec, 0.75));
          const hg = lerp(22, 108, Math.pow(spec, 1.4));
          const hb = lerp(16, 86, Math.pow(spec, 1.8));
          blendOver(px, hr, hg, hb, headAlpha * outerAlpha);
        }
      }

      const idx = (y * size + x) * 4;
      buf[idx] = Math.round(clamp(px[0], 0, 255));
      buf[idx + 1] = Math.round(clamp(px[1], 0, 255));
      buf[idx + 2] = Math.round(clamp(px[2], 0, 255));
      buf[idx + 3] = Math.round(clamp(px[3] * 255, 0, 255));
    }
  }

  return encodePng(size, size, buf);
}

const specs = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: true },
];

for (const spec of specs) {
  const png = renderIcon(spec.size, { maskable: spec.maskable });
  fs.writeFileSync(path.join(outDir, spec.name), png);
  console.log(`Generated ${spec.name} (${png.length} bytes)`);
}
