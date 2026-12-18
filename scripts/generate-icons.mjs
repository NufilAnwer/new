#!/usr/bin/env node
/**
 * JSONDesk Icon Generator (Pure Node.js, zero external dependencies)
 *
 * Generates valid, crisp anti-aliased Tauri 2 icons in app/src-tauri/icons/:
 *   - 32x32.png        (32x32 RGBA PNG)
 *   - 128x128.png      (128x128 RGBA PNG)
 *   - 128x128@2x.png   (256x256 RGBA PNG)
 *   - icon.png         (512x512 RGBA PNG)
 *   - icon.ico         (Windows ICO wrapping 32x32 + 256x256 PNG frames)
 *   - icon.icns        (Apple ICNS wrapping ic07 128px, ic08 256px, ic09 512px PNGs)
 *
 * Usage:
 *   node scripts/generate-icons.mjs [--out <directory>]
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

// ---------------------------------------------------------------------------
// CRC-32 (IEEE 802.3) for PNG chunks
// ---------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// ---------------------------------------------------------------------------
// PNG Encoder (RGBA 8-bit, filter type 0)
// ---------------------------------------------------------------------------
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // interlace: none

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type 0 (None)
    rgba.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    PNG_SIGNATURE,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// ICO Encoder (PNG-compressed frames)
// ---------------------------------------------------------------------------
function encodeIco(frames) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = icon
  header.writeUInt16LE(frames.length, 4);

  const dirSize = frames.length * 16;
  const dirEntries = [];
  let offset = 6 + dirSize;

  for (const frame of frames) {
    const entry = Buffer.alloc(16);
    entry[0] = frame.size >= 256 ? 0 : frame.size;
    entry[1] = frame.size >= 256 ? 0 : frame.size;
    entry[2] = 0; // color count
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(frame.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += frame.png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...frames.map((f) => f.png)]);
}

// ---------------------------------------------------------------------------
// ICNS Encoder (Apple PNG-backed icon blocks: ic07, ic08, ic09)
// ---------------------------------------------------------------------------
function encodeIcns(entries) {
  const chunks = [];
  let totalSize = 8;

  for (const entry of entries) {
    const typeBuf = Buffer.from(entry.ostype, 'ascii');
    if (typeBuf.length !== 4) {
      throw new Error(`Invalid ICNS OSType: ${entry.ostype}`);
    }
    const chunkLen = 8 + entry.png.length;
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(chunkLen, 0);
    chunks.push(typeBuf, lenBuf, entry.png);
    totalSize += chunkLen;
  }

  const header = Buffer.alloc(8);
  header.write('icns', 0, 4, 'ascii');
  header.writeUInt32BE(totalSize, 4);

  return Buffer.concat([header, ...chunks]);
}

// ---------------------------------------------------------------------------
// Signed Distance Field (SDF) Primitives & Renderer
// ---------------------------------------------------------------------------
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Signed distance to an axis-aligned rounded rectangle centered at (0, 0). */
function sdRoundedBox(x, y, halfW, halfH, radius) {
  const qx = Math.abs(x) - halfW + radius;
  const qy = Math.abs(y) - halfH + radius;
  const outX = Math.max(qx, 0);
  const outY = Math.max(qy, 0);
  return Math.hypot(outX, outY) + Math.min(Math.max(qx, qy), 0) - radius;
}

/** Distance to a line segment from (ax, ay) to (bx, by). */
function distSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

/**
 * Distance to a circular arc centered at (cx, cy) with radius r,
 * spanning angles [a0, a1] in radians (where a0 < a1).
 */
function distArc(px, py, cx, cy, r, a0, a1) {
  const dx = px - cx;
  const dy = py - cy;
  let angle = Math.atan2(dy, dx);
  while (angle < a0 - Math.PI) angle += Math.PI * 2;
  while (angle > a1 + Math.PI) angle -= Math.PI * 2;

  if (angle >= a0 && angle <= a1) {
    return Math.abs(Math.hypot(dx, dy) - r);
  }

  const p0x = cx + r * Math.cos(a0);
  const p0y = cy + r * Math.sin(a0);
  const p1x = cx + r * Math.cos(a1);
  const p1y = cy + r * Math.sin(a1);
  return Math.min(Math.hypot(px - p0x, py - p0y), Math.hypot(px - p1x, py - p1y));
}

/**
 * Exact geometric SDF for symmetric `{ }` curly braces in normalized coords [-1, 1].
 * Mirroring across both axes yields both `{` and `}` in a single evaluation.
 */
function sdCurlyBraces(u, v) {
  const x = -Math.abs(u);
  const y = Math.abs(v);

  const bx = -0.32;
  const r = 0.125;
  const yTop = 0.45;
  const cap = 0.055;
  const halfStroke = 0.056;

  // 1. Center tip arc curving from (bx - r, 0) to (bx, r)
  const dTipArc = distArc(x, y, bx - r, r, r, -Math.PI / 2, 0);

  // 2. Vertical spine from (bx, r) to (bx, yTop - r)
  const dSpine = distSegment(x, y, bx, r, bx, yTop - r);

  // 3. Top/bottom serif arc curving from (bx, yTop - r) to (bx + r, yTop)
  const dTopArc = distArc(x, y, bx + r, yTop - r, r, Math.PI / 2, Math.PI);

  // 4. Short horizontal serif cap from (bx + r, yTop) to (bx + r + cap, yTop)
  const dCap = distSegment(x, y, bx + r, yTop, bx + r + cap, yTop);

  return Math.min(dTipArc, dSpine, dTopArc, dCap) - halfStroke;
}

/**
 * Center colon `:` glyph in normalized coords [-1, 1] representing JSON key:value syntax.
 */
function sdColonAccent(u, v) {
  const dotOffset = 0.135;
  const dotRadius = 0.062;
  const dTop = Math.hypot(u, v + dotOffset) - dotRadius;
  const dBot = Math.hypot(u, v - dotOffset) - dotRadius;
  return Math.min(dTop, dBot);
}

/**
 * Evaluates a single RGBA sample at normalized coordinates (u, v) in [-1, 1].
 */
function sampleIcon(u, v, aaWidth) {
  // Outer rounded square: occupies 88% of canvas with macOS-friendly corner radius
  const boxHalf = 0.88;
  const cornerR = 0.23;
  const dBox = sdRoundedBox(u, v, boxHalf, boxHalf, cornerR);

  // Coverage for outer silhouette
  const boxAlpha = 1 - smoothstep(-aaWidth, aaWidth, dBox);
  if (boxAlpha <= 0.001) {
    return [0, 0, 0, 0];
  }

  // Base background: dark slate gradient (#162033 top -> #0F172A bottom) with subtle top cyan ambient
  const gradT = clamp((v + boxHalf) / (2 * boxHalf), 0, 1);
  let r = lerp(22, 15, gradT);
  let g = lerp(32, 23, gradT);
  let b = lerp(51, 42, gradT);

  // Subtle top-center radial glow
  const glowDist = Math.hypot(u * 0.9, v + 0.55);
  const glow = Math.max(0, 1 - glowDist / 1.15) * 0.14;
  r = lerp(r, 14, glow);
  g = lerp(g, 165, glow);
  b = lerp(b, 233, glow);

  // Crisp cyan/teal border (#0EA5E9 with lighter #38BDF8 top edge)
  const borderWidth = 0.055;
  const innerEdge = dBox + borderWidth;
  const borderMask = smoothstep(-aaWidth, aaWidth, innerEdge);
  const borderR = lerp(56, 14, gradT);
  const borderG = lerp(189, 165, gradT);
  const borderB = lerp(248, 233, gradT);
  r = lerp(r, borderR, borderMask * 0.92);
  g = lerp(g, borderG, borderMask * 0.92);
  b = lerp(b, borderB, borderMask * 0.92);

  // Subtle soft drop shadow under the `{ }` glyph
  const dBracesShadow = sdCurlyBraces(u, v - 0.025);
  const shadowMask = (1 - smoothstep(-0.04, 0.06, dBracesShadow)) * 0.35;
  r *= 1 - shadowMask;
  g *= 1 - shadowMask;
  b *= 1 - shadowMask;

  // Crisp `{ }` curly brackets in bright slate-white (#F8FAFC -> #E2E8F0)
  const dBraces = sdCurlyBraces(u, v);
  const braceMask = 1 - smoothstep(-aaWidth, aaWidth, dBraces);
  if (braceMask > 0) {
    const braceR = lerp(248, 226, gradT);
    const braceG = lerp(250, 232, gradT);
    const braceB = lerp(252, 240, gradT);
    r = lerp(r, braceR, braceMask);
    g = lerp(g, braceG, braceMask);
    b = lerp(b, braceB, braceMask);
  }

  // Center JSON colon accent `:` in Nufil Labs cyan (#38BDF8 -> #0EA5E9)
  const dColon = sdColonAccent(u, v);
  const colonMask = 1 - smoothstep(-aaWidth, aaWidth, dColon);
  if (colonMask > 0) {
    const cR = lerp(56, 14, gradT);
    const cG = lerp(189, 165, gradT);
    const cB = lerp(248, 233, gradT);
    r = lerp(r, cR, colonMask);
    g = lerp(g, cG, colonMask);
    b = lerp(b, cB, colonMask);
  }

  return [r, g, b, boxAlpha * 255];
}

/**
 * Renders an RGBA buffer of size `size x size` using 4x4 supersampling.
 */
function renderIconRgba(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = size <= 64 ? 4 : size <= 128 ? 3 : 2;
  const invTotal = 1 / (ss * ss);
  const aaWidth = 1.15 / size;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < ss; sy += 1) {
        const fy = (py + (sy + 0.5) / ss) / size;
        const v = fy * 2 - 1;

        for (let sx = 0; sx < ss; sx += 1) {
          const fx = (px + (sx + 0.5) / ss) / size;
          const u = fx * 2 - 1;
          const [sr, sg, sb, sa] = sampleIcon(u, v, aaWidth);
          const alphaNorm = sa / 255;
          // Premultiply RGB during supersampling to avoid dark fringes
          rAcc += sr * alphaNorm;
          gAcc += sg * alphaNorm;
          bAcc += sb * alphaNorm;
          aAcc += sa;
        }
      }

      const avgAlpha = aAcc * invTotal;
      const idx = (py * size + px) * 4;
      if (avgAlpha > 0.5) {
        const invAlpha = 255 / avgAlpha;
        rgba[idx] = clamp(Math.round(rAcc * invTotal * invAlpha), 0, 255);
        rgba[idx + 1] = clamp(Math.round(gAcc * invTotal * invAlpha), 0, 255);
        rgba[idx + 2] = clamp(Math.round(bAcc * invTotal * invAlpha), 0, 255);
        rgba[idx + 3] = clamp(Math.round(avgAlpha), 0, 255);
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }
    }
  }

  return rgba;
}

// ---------------------------------------------------------------------------
// CLI Entry Point
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  let outDir = path.join(REPO_ROOT, 'app', 'src-tauri', 'icons');
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/generate-icons.mjs [--out <directory>]');
      process.exit(0);
    }
  }
  return { outDir };
}

function main() {
  const { outDir } = parseArgs(process.argv.slice(2));
  fs.mkdirSync(outDir, { recursive: true });

  const sizes = [32, 128, 256, 512];
  const pngBySize = new Map();

  for (const size of sizes) {
    const rgba = renderIconRgba(size);
    pngBySize.set(size, encodePng(size, size, rgba));
  }

  const outputs = [
    { name: '32x32.png', data: pngBySize.get(32) },
    { name: '128x128.png', data: pngBySize.get(128) },
    { name: '128x128@2x.png', data: pngBySize.get(256) },
    { name: 'icon.png', data: pngBySize.get(512) },
    {
      name: 'icon.ico',
      data: encodeIco([
        { size: 32, png: pngBySize.get(32) },
        { size: 256, png: pngBySize.get(256) },
      ]),
    },
    {
      name: 'icon.icns',
      data: encodeIcns([
        { ostype: 'ic07', png: pngBySize.get(128) },
        { ostype: 'ic08', png: pngBySize.get(256) },
        { ostype: 'ic09', png: pngBySize.get(512) },
      ]),
    },
  ];

  for (const file of outputs) {
    const dest = path.join(outDir, file.name);
    fs.writeFileSync(dest, file.data);
    console.log(`Generated ${file.name} (${file.data.length.toLocaleString()} bytes) -> ${dest}`);
  }
}

main();
