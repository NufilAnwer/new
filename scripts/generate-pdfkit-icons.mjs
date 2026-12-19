#!/usr/bin/env node
/**
 * PDFKit Icon Generator (Pure Node.js, zero external dependencies)
 *
 * Generates valid, crisp anti-aliased Tauri 2 icons in pdfkit-app/src-tauri/icons/:
 *   - 32x32.png        (32x32 RGBA PNG)
 *   - 128x128.png      (128x128 RGBA PNG)
 *   - 128x128@2x.png   (256x256 RGBA PNG)
 *   - icon.png         (512x512 RGBA PNG)
 *   - icon.ico         (Windows ICO wrapping 32x32 + 256x256 PNG frames)
 *   - icon.icns        (Apple ICNS wrapping ic07 128px, ic08 256px, ic09 512px PNGs)
 *
 * Visual design:
 *   Deep slate (#111827) macOS-style rounded square with a crisp crimson/coral
 *   (#EF4444) border and a folded document + horizontal text lines emblem.
 *
 * Usage:
 *   node scripts/generate-pdfkit-icons.mjs [--out <directory>]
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
// Signed Distance Field (SDF) Primitives & PDFKit Emblem Renderer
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

// Folded document geometry in normalized coordinates [-1, 1]
const DOC_HALF_W = 0.36;
const DOC_HALF_H = 0.46;
const DOC_CORNER_R = 0.075;
const FOLD_SIZE = 0.24;
const FOLD_LEFT = DOC_HALF_W - FOLD_SIZE; // 0.12
const FOLD_BOTTOM = -DOC_HALF_H + FOLD_SIZE; // -0.22

/**
 * Signed distance to the half-plane removed by the top-right dog-ear fold.
 * Positive outside the folded diagonal (top-right), negative inside the page.
 */
function sdFoldDiagonal(u, v) {
  return ((u - FOLD_LEFT) - (v + DOC_HALF_H)) * Math.SQRT1_2;
}

/**
 * Signed distance to the folded document body silhouette.
 */
function sdFoldedDocument(u, v) {
  const dRect = sdRoundedBox(u, v, DOC_HALF_W, DOC_HALF_H, DOC_CORNER_R);
  const dCut = sdFoldDiagonal(u, v);
  return Math.max(dRect, dCut);
}

/**
 * Signed distance to the folded top-right corner flap triangle.
 */
function sdFoldFlap(u, v) {
  const dCut = sdFoldDiagonal(u, v);
  const dLeft = FOLD_LEFT - u;
  const dBottom = v - FOLD_BOTTOM;
  return Math.max(dCut, Math.max(dLeft, dBottom));
}

/**
 * Signed distance to the crimson accent header bar on the document.
 */
function sdAccentBar(u, v) {
  return sdRoundedBox(u + 0.10, v + 0.26, 0.12, 0.044, 0.044);
}

/**
 * Signed distance to the three crisp horizontal text lines on the document.
 */
function sdTextLines(u, v) {
  const dLine1 = sdRoundedBox(u, v + 0.04, 0.22, 0.040, 0.040);
  const dLine2 = sdRoundedBox(u, v - 0.13, 0.22, 0.040, 0.040);
  const dLine3 = sdRoundedBox(u + 0.06, v - 0.30, 0.16, 0.040, 0.040);
  return Math.min(dLine1, Math.min(dLine2, dLine3));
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

  // Base background: deep slate gradient (#1B2436 top -> #111827 bottom)
  const gradT = clamp((v + boxHalf) / (2 * boxHalf), 0, 1);
  let r = lerp(27, 17, gradT);
  let g = lerp(36, 24, gradT);
  let b = lerp(54, 39, gradT);

  // Subtle crimson/coral top-center ambient glow (#EF4444)
  const glowDist = Math.hypot(u * 0.9, v + 0.55);
  const glow = Math.max(0, 1 - glowDist / 1.15) * 0.14;
  r = lerp(r, 239, glow);
  g = lerp(g, 68, glow);
  b = lerp(b, 68, glow);

  // Crisp crimson/coral border (#F87171 top -> #EF4444 mid -> #DC2626 bottom)
  const borderWidth = 0.055;
  const innerEdge = dBox + borderWidth;
  const borderMask = smoothstep(-aaWidth, aaWidth, innerEdge);
  const borderR = lerp(248, 220, gradT);
  const borderG = lerp(113, 38, gradT);
  const borderB = lerp(113, 38, gradT);
  r = lerp(r, borderR, borderMask * 0.94);
  g = lerp(g, borderG, borderMask * 0.94);
  b = lerp(b, borderB, borderMask * 0.94);

  // Soft drop shadow beneath the folded document emblem
  const dDocShadow = sdFoldedDocument(u, v - 0.032);
  const shadowMask = (1 - smoothstep(-0.04, 0.07, dDocShadow)) * 0.42;
  r *= 1 - shadowMask;
  g *= 1 - shadowMask;
  b *= 1 - shadowMask;

  // Folded document sheet in crisp bright slate-white (#F8FAFC -> #E2E8F0)
  const dDoc = sdFoldedDocument(u, v);
  const docMask = 1 - smoothstep(-aaWidth, aaWidth, dDoc);
  if (docMask > 0) {
    const docGrad = clamp((v + DOC_HALF_H) / (2 * DOC_HALF_H), 0, 1);
    let docR = lerp(248, 226, docGrad);
    let docG = lerp(250, 232, docGrad);
    let docB = lerp(252, 240, docGrad);

    // Subtle cast shadow directly beneath the folded dog-ear flap
    const dFlapShadow = sdFoldFlap(u + 0.015, v - 0.025);
    const flapShadowMask = (1 - smoothstep(-0.015, 0.045, dFlapShadow)) * 0.22;
    docR *= 1 - flapShadowMask;
    docG *= 1 - flapShadowMask;
    docB *= 1 - flapShadowMask;

    // Folded dog-ear corner flap in crimson/coral (#F87171 -> #EF4444)
    const dFlap = sdFoldFlap(u, v);
    const flapMask = 1 - smoothstep(-aaWidth, aaWidth, dFlap);
    if (flapMask > 0) {
      const flapT = clamp((v + DOC_HALF_H) / FOLD_SIZE, 0, 1);
      const flapR = lerp(248, 239, flapT);
      const flapG = lerp(113, 68, flapT);
      const flapB = lerp(113, 68, flapT);
      docR = lerp(docR, flapR, flapMask);
      docG = lerp(docG, flapG, flapMask);
      docB = lerp(docB, flapB, flapMask);
    }

    // Crimson accent header pill (#EF4444)
    const dAccent = sdAccentBar(u, v);
    const accentMask = 1 - smoothstep(-aaWidth, aaWidth, dAccent);
    if (accentMask > 0) {
      docR = lerp(docR, 239, accentMask);
      docG = lerp(docG, 68, accentMask);
      docB = lerp(docB, 68, accentMask);
    }

    // Crisp horizontal text lines in deep slate (#1E293B -> #334155)
    const dLines = sdTextLines(u, v);
    const linesMask = 1 - smoothstep(-aaWidth, aaWidth, dLines);
    if (linesMask > 0) {
      const lineR = lerp(30, 51, docGrad);
      const lineG = lerp(41, 65, docGrad);
      const lineB = lerp(59, 85, docGrad);
      docR = lerp(docR, lineR, linesMask);
      docG = lerp(docG, lineG, linesMask);
      docB = lerp(docB, lineB, linesMask);
    }

    r = lerp(r, docR, docMask);
    g = lerp(g, docG, docMask);
    b = lerp(b, docB, docMask);
  }

  return [r, g, b, boxAlpha * 255];
}

/**
 * Renders an RGBA buffer of size `size x size` using supersampling.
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
  let outDir = path.join(REPO_ROOT, 'pdfkit-app', 'src-tauri', 'icons');
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/generate-pdfkit-icons.mjs [--out <directory>]');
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
