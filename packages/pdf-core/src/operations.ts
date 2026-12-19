import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { parsePageRange } from './pageRanges.js';
import {
  PdfKitError,
  type BatchItemInput,
  type BatchItemResult,
  type CompressionResult,
  type HighlightOverlayInput,
  type ImageInput,
  type ImagesToPdfOptions,
  type PageNumberOptions,
  type PdfDocumentMetadata,
  type RotationDelta,
  type SplitPart,
  type TextAnnotationInput,
  type WatermarkOptions,
  type WorkflowStep,
} from './types.js';

function assertPdfHeader(bytes: Uint8Array): void {
  if (!bytes || bytes.byteLength === 0) {
    throw new PdfKitError('PDF_EMPTY', 'The PDF file is empty (0 bytes).');
  }
  const headLen = Math.min(bytes.byteLength, 1024);
  let headerStr = '';
  for (let i = 0; i < headLen; i += 1) {
    headerStr += String.fromCharCode(bytes[i]);
  }
  if (!headerStr.includes('%PDF-')) {
    throw new PdfKitError(
      'PDF_CORRUPT',
      'File does not contain a valid %PDF- header. It may be corrupted or not a PDF document.',
    );
  }
}

function hasEncryptDictionary(bytes: Uint8Array): boolean {
  // Scan tail/body for standard /Encrypt reference
  const decoder = new TextDecoder('latin1');
  const text = decoder.decode(bytes);
  return /\/Encrypt\s+(\d+\s+\d+\s+R|<<)/.test(text);
}

async function loadDocumentStrict(bytes: Uint8Array): Promise<PDFDocument> {
  assertPdfHeader(bytes);
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    if (doc.isEncrypted) {
      throw new PdfKitError(
        'PDF_ENCRYPTED',
        'This PDF is encrypted or password-protected. PDFKit respects PDF security restrictions and does not bypass encryption without authorization.',
      );
    }
    // Verify catalog and page tree are structurally readable (catches truncated PDFs)
    const pages = doc.getPages();
    if (!Array.isArray(pages)) {
      throw new PdfKitError('PDF_CORRUPT', 'PDF page tree is missing or corrupted.');
    }
    return doc;
  } catch (err) {
    if (err instanceof PdfKitError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    if (/encrypt|password/i.test(msg) || hasEncryptDictionary(bytes)) {
      throw new PdfKitError(
        'PDF_ENCRYPTED',
        'This PDF is encrypted or password-protected. PDFKit respects PDF security restrictions and does not bypass encryption without authorization.',
      );
    }
    throw new PdfKitError(
      'PDF_CORRUPT',
      `Unable to parse PDF document: ${msg || 'Corrupt or malformed PDF structure.'}`,
    );
  }
}

function parseHexColor(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback;
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export async function inspectPdf(bytes: Uint8Array): Promise<PdfDocumentMetadata> {
  assertPdfHeader(bytes);

  // Detect encrypted PDFs cleanly before failing
  if (hasEncryptDictionary(bytes)) {
    try {
      await PDFDocument.load(bytes, { ignoreEncryption: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/encrypt|password/i.test(msg)) {
        throw new PdfKitError(
          'PDF_ENCRYPTED',
          'This PDF is encrypted or password-protected. PDFKit respects PDF security restrictions and does not bypass encryption without authorization.',
        );
      }
    }
  }

  const doc = await loadDocumentStrict(bytes);
  const pages = doc.getPages().map((page, idx) => {
    const { width, height } = page.getSize();
    return {
      pageNumber: idx + 1,
      width: Math.round(width),
      height: Math.round(height),
      rotation: page.getRotation().angle,
    };
  });

  return {
    pageCount: pages.length,
    byteSize: bytes.byteLength,
    title: doc.getTitle() ?? null,
    author: doc.getAuthor() ?? null,
    subject: doc.getSubject() ?? null,
    creator: doc.getCreator() ?? null,
    producer: doc.getProducer() ?? null,
    creationDate: doc.getCreationDate()?.toISOString() ?? null,
    modificationDate: doc.getModificationDate()?.toISOString() ?? null,
    isEncrypted: doc.isEncrypted,
    pages,
  };
}

/** FREE: Rotate selected pages (or all pages if pageNumbers omitted) */
export async function rotatePdfPages(
  bytes: Uint8Array,
  delta: RotationDelta,
  pageNumbers?: number[],
): Promise<Uint8Array> {
  const doc = await loadDocumentStrict(bytes);
  const pages = doc.getPages();
  const total = pages.length;

  const targetPages =
    pageNumbers && pageNumbers.length > 0
      ? pageNumbers
      : pages.map((_, idx) => idx + 1);

  for (const num of targetPages) {
    if (num < 1 || num > total) {
      throw new PdfKitError(
        'INVALID_PAGE_RANGE',
        `Cannot rotate page ${num}; document has ${total} pages.`,
      );
    }
    const page = pages[num - 1];
    const nextAngle = (((page.getRotation().angle + delta) % 360) + 360) % 360;
    page.setRotation(degrees(nextAngle));
  }

  return doc.save({ useObjectStreams: true });
}

/** FREE: Extract & export selected 1-based pages into a standalone PDF */
export async function extractPdfPages(
  bytes: Uint8Array,
  pageNumbersOrRange: number[] | string,
): Promise<Uint8Array> {
  const src = await loadDocumentStrict(bytes);
  const total = src.getPageCount();
  const pageNumbers =
    typeof pageNumbersOrRange === 'string'
      ? parsePageRange(pageNumbersOrRange, total)
      : pageNumbersOrRange;

  if (pageNumbers.length === 0) {
    throw new PdfKitError('EMPTY_SELECTION', 'Select at least one page to extract.');
  }

  const zeroBased = pageNumbers.map((n) => {
    if (n < 1 || n > total) {
      throw new PdfKitError(
        'INVALID_PAGE_RANGE',
        `Page ${n} is out of bounds (1..${total}).`,
      );
    }
    return n - 1;
  });

  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, zeroBased);
  for (const page of copied) {
    out.addPage(page);
  }
  return out.save({ useObjectStreams: true });
}

/** PRO: Merge multiple PDFs in order */
export async function mergePdfs(
  documents: Uint8Array[],
  onProgress?: (percent: number) => void,
): Promise<Uint8Array> {
  if (!documents || documents.length < 2) {
    throw new PdfKitError(
      'EMPTY_SELECTION',
      'Select at least two PDF files to merge.',
    );
  }

  const merged = await PDFDocument.create();
  for (let i = 0; i < documents.length; i += 1) {
    const src = await loadDocumentStrict(documents[i]);
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    for (const page of copied) {
      merged.addPage(page);
    }
    onProgress?.(Math.round(((i + 1) / documents.length) * 100));
  }

  return merged.save({ useObjectStreams: true });
}

/** PRO: Split PDF by ranges ("1-2; 3-5") or every N pages */
export async function splitPdfByRanges(
  bytes: Uint8Array,
  rangeGroups: string[],
): Promise<SplitPart[]> {
  const src = await loadDocumentStrict(bytes);
  const total = src.getPageCount();
  if (rangeGroups.length === 0) {
    throw new PdfKitError('INVALID_PAGE_RANGE', 'Provide at least one range group to split.');
  }

  const parts: SplitPart[] = [];
  for (let i = 0; i < rangeGroups.length; i += 1) {
    const pageNums = parsePageRange(rangeGroups[i], total);
    const out = await PDFDocument.create();
    const copied = await out.copyPages(
      src,
      pageNums.map((p) => p - 1),
    );
    for (const page of copied) out.addPage(page);
    parts.push({
      label: `part-${i + 1}_pages-${rangeGroups[i].trim().replace(/[^0-9a-zA-Z-_]+/g, '_')}`,
      pageNumbers: pageNums,
      bytes: await out.save({ useObjectStreams: true }),
    });
  }
  return parts;
}

export async function splitPdfEveryNPages(
  bytes: Uint8Array,
  chunkSize: number,
): Promise<SplitPart[]> {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new PdfKitError('INVALID_PAGE_RANGE', 'Split chunk size must be a positive whole number.');
  }
  const src = await loadDocumentStrict(bytes);
  const total = src.getPageCount();
  const ranges: string[] = [];
  for (let start = 1; start <= total; start += chunkSize) {
    const end = Math.min(total, start + chunkSize - 1);
    ranges.push(start === end ? `${start}` : `${start}-${end}`);
  }
  return splitPdfByRanges(bytes, ranges);
}

/** PRO: Reorder pages using 1-based newOrder array */
export async function reorderPdfPages(
  bytes: Uint8Array,
  newOrder: number[],
): Promise<Uint8Array> {
  const src = await loadDocumentStrict(bytes);
  const total = src.getPageCount();
  if (newOrder.length === 0) {
    throw new PdfKitError('EMPTY_SELECTION', 'Reordered page list cannot be empty.');
  }
  for (const num of newOrder) {
    if (!Number.isInteger(num) || num < 1 || num > total) {
      throw new PdfKitError(
        'INVALID_PAGE_RANGE',
        `Page ${num} in new order is outside 1..${total}.`,
      );
    }
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    src,
    newOrder.map((p) => p - 1),
  );
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

/** PRO: Delete selected 1-based pages */
export async function deletePdfPages(
  bytes: Uint8Array,
  pagesToDelete: number[] | string,
): Promise<Uint8Array> {
  const src = await loadDocumentStrict(bytes);
  const total = src.getPageCount();
  const deleteList =
    typeof pagesToDelete === 'string'
      ? parsePageRange(pagesToDelete, total)
      : pagesToDelete;

  const deleteSet = new Set(deleteList);
  const remaining: number[] = [];
  for (let p = 1; p <= total; p += 1) {
    if (!deleteSet.has(p)) remaining.push(p);
  }
  if (remaining.length === 0) {
    throw new PdfKitError(
      'EMPTY_SELECTION',
      'Cannot delete every page in the document. At least one page must remain.',
    );
  }
  return extractPdfPages(bytes, remaining);
}

/** PRO: Compress PDF using object streams & optional metadata stripping */
export async function compressPdf(
  bytes: Uint8Array,
  options: { stripMetadata?: boolean } = {},
): Promise<CompressionResult> {
  const src = await loadDocumentStrict(bytes);
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, src.getPageIndices());
  for (const page of copied) out.addPage(page);

  if (!options.stripMetadata) {
    const title = src.getTitle();
    const author = src.getAuthor();
    if (title) out.setTitle(title);
    if (author) out.setAuthor(author);
  }

  const compressed = await out.save({
    useObjectStreams: true,
    addDefaultPage: false,
    objectsPerTick: 100,
  });

  const originalBytes = bytes.byteLength;
  const compressedBytes = compressed.byteLength;
  const savedBytes = Math.max(0, originalBytes - compressedBytes);
  const savingsPercent =
    originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 1000) / 10 : 0;

  return {
    bytes: compressed,
    originalBytes,
    compressedBytes,
    savedBytes,
    savingsPercent,
    strategy: options.stripMetadata
      ? 'Object stream repack + unused object pruning + metadata stripping'
      : 'Object stream repack + unused object pruning',
  };
}

/** PRO: Convert PNG/JPEG images into a multi-page PDF */
export async function imagesToPdf(
  images: ImageInput[],
  options: ImagesToPdfOptions = {},
): Promise<Uint8Array> {
  if (!images || images.length === 0) {
    throw new PdfKitError('EMPTY_SELECTION', 'Add at least one PNG or JPEG image.');
  }

  const doc = await PDFDocument.create();
  const pageFit = options.pageFit ?? 'a4';
  const margin = options.margin ?? 24;

  for (const img of images) {
    if (!img.bytes || img.bytes.byteLength === 0) {
      throw new PdfKitError('UNSUPPORTED_IMAGE', `Image "${img.name}" is empty.`);
    }

    let embedded;
    try {
      if (img.mimeType === 'image/png') {
        embedded = await doc.embedPng(img.bytes);
      } else if (img.mimeType === 'image/jpeg') {
        embedded = await doc.embedJpg(img.bytes);
      } else {
        throw new PdfKitError(
          'UNSUPPORTED_IMAGE',
          `Unsupported image format for "${img.name}". Use PNG or JPEG.`,
        );
      }
    } catch (err) {
      if (err instanceof PdfKitError) throw err;
      throw new PdfKitError(
        'UNSUPPORTED_IMAGE',
        `Failed to decode image "${img.name}": ${err instanceof Error ? err.message : 'Invalid image data'}`,
      );
    }

    const { width: imgW, height: imgH } = embedded.scale(1);

    if (pageFit === 'image') {
      const page = doc.addPage([imgW + margin * 2, imgH + margin * 2]);
      page.drawImage(embedded, { x: margin, y: margin, width: imgW, height: imgH });
    } else {
      const [pageW, pageH] = pageFit === 'letter' ? [612, 792] : [595.28, 841.89];
      const page = doc.addPage([pageW, pageH]);
      const maxW = Math.max(10, pageW - margin * 2);
      const maxH = Math.max(10, pageH - margin * 2);
      const scale = Math.min(maxW / imgW, maxH / imgH, 1);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      page.drawImage(embedded, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }

  return doc.save({ useObjectStreams: true });
}

/** PRO: Add text annotations using standard embedded Helvetica (immune to missing system fonts) */
export async function addTextAnnotations(
  bytes: Uint8Array,
  annotations: TextAnnotationInput[],
): Promise<Uint8Array> {
  const doc = await loadDocumentStrict(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  for (const ann of annotations) {
    if (ann.pageNumber < 1 || ann.pageNumber > pages.length) {
      throw new PdfKitError(
        'INVALID_PAGE_RANGE',
        `Annotation page ${ann.pageNumber} is out of bounds (1..${pages.length}).`,
      );
    }
    const text = ann.text.trim();
    if (!text) continue;
    const page = pages[ann.pageNumber - 1];
    const [r, g, b] = parseHexColor(ann.colorHex, [0.06, 0.09, 0.16]);
    page.drawText(text, {
      x: Math.max(0, ann.x),
      y: Math.max(0, ann.y),
      size: ann.fontSize ?? 13,
      font,
      color: rgb(r, g, b),
    });
  }

  return doc.save({ useObjectStreams: true });
}

/** PRO: Apply translucent highlight rectangles on PDF pages */
export async function addHighlightOverlays(
  bytes: Uint8Array,
  highlights: HighlightOverlayInput[],
): Promise<Uint8Array> {
  const doc = await loadDocumentStrict(bytes);
  const pages = doc.getPages();

  for (const hl of highlights) {
    if (hl.pageNumber < 1 || hl.pageNumber > pages.length) {
      throw new PdfKitError(
        'INVALID_PAGE_RANGE',
        `Highlight page ${hl.pageNumber} is out of bounds (1..${pages.length}).`,
      );
    }
    const page = pages[hl.pageNumber - 1];
    const [r, g, b] = parseHexColor(hl.colorHex, [0.99, 0.88, 0.28]);
    page.drawRectangle({
      x: Math.max(0, hl.x),
      y: Math.max(0, hl.y),
      width: Math.max(4, hl.width),
      height: Math.max(4, hl.height),
      color: rgb(r, g, b),
      opacity: Math.max(0.08, Math.min(0.85, hl.opacity ?? 0.35)),
    });
  }

  return doc.save({ useObjectStreams: true });
}

/** PRO: Stamp page numbers across all pages */
export async function addPageNumbers(
  bytes: Uint8Array,
  options: PageNumberOptions = {},
): Promise<Uint8Array> {
  const doc = await loadDocumentStrict(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  const position = options.position ?? 'bottom-center';
  const format = options.format?.trim() || 'Page {n} of {total}';
  const fontSize = options.fontSize ?? 10;
  const startAt = options.startAt ?? 1;
  const margin = options.margin ?? 24;

  pages.forEach((page, idx) => {
    const label = format
      .replace(/\{n\}/g, String(idx + startAt))
      .replace(/\{total\}/g, String(total + startAt - 1));
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, fontSize);

    let x = (width - textWidth) / 2;
    let y = margin;

    if (position === 'bottom-left') x = margin;
    else if (position === 'bottom-right') x = Math.max(margin, width - textWidth - margin);
    else if (position === 'top-center') y = Math.max(margin, height - margin - fontSize);
    else if (position === 'top-right') {
      x = Math.max(margin, width - textWidth - margin);
      y = Math.max(margin, height - margin - fontSize);
    }

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.32, 0.36, 0.44),
    });
  });

  return doc.save({ useObjectStreams: true });
}

/** PRO: Stamp diagonal/centered text watermark on every page */
export async function addWatermark(
  bytes: Uint8Array,
  options: WatermarkOptions,
): Promise<Uint8Array> {
  const text = options.text.trim();
  if (!text) {
    throw new PdfKitError('PROCESSING_ERROR', 'Watermark text cannot be empty.');
  }

  const doc = await loadDocumentStrict(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontSize = options.fontSize ?? 44;
  const opacity = Math.max(0.05, Math.min(0.9, options.opacity ?? 0.22));
  const rotation = options.rotationDegrees ?? 40;
  const [r, g, b] = parseHexColor(options.colorHex, [0.45, 0.5, 0.6]);

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: Math.max(24, (width - textWidth * 0.7) / 2),
      y: height / 2 - fontSize / 2,
      size: fontSize,
      font,
      color: rgb(r, g, b),
      opacity,
      rotate: degrees(rotation),
    });
  }

  return doc.save({ useObjectStreams: true });
}

/** PRO: Execute a saved sequence of workflow steps on a single PDF */
export async function runWorkflowSteps(
  bytes: Uint8Array,
  steps: WorkflowStep[],
): Promise<Uint8Array> {
  let current = bytes;
  for (const step of steps) {
    switch (step.type) {
      case 'rotate':
        current = await rotatePdfPages(current, step.delta, step.pages);
        break;
      case 'pageNumbers':
        current = await addPageNumbers(current, step.options);
        break;
      case 'watermark':
        current = await addWatermark(current, step.options);
        break;
      case 'compress': {
        const res = await compressPdf(current, { stripMetadata: step.stripMetadata });
        current = res.bytes;
        break;
      }
    }
  }
  return current;
}

/** PRO: Batch process multiple PDFs with isolated per-file error recovery */
export async function runBatchWorkflow(
  items: BatchItemInput[],
  steps: WorkflowStep[],
  onProgress?: (completed: number, total: number) => void,
): Promise<BatchItemResult[]> {
  const results: BatchItemResult[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    try {
      const output = await runWorkflowSteps(item.bytes, steps);
      results.push({
        name: item.name,
        ok: true,
        bytes: output,
        originalBytes: item.bytes.byteLength,
        outputBytes: output.byteLength,
      });
    } catch (err) {
      results.push({
        name: item.name,
        ok: false,
        originalBytes: item.bytes.byteLength,
        error: err instanceof Error ? err.message : 'Batch processing failed.',
      });
    }
    onProgress?.(i + 1, items.length);
  }
  return results;
}
