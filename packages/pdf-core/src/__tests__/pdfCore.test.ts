import { describe, expect, it } from 'vitest';
import {
  addHighlightOverlays,
  addPageNumbers,
  addTextAnnotations,
  addWatermark,
  compressPdf,
  createEncryptedPdfFixture,
  createSamplePdf,
  createTinyPngFixture,
  deletePdfPages,
  extractPdfPages,
  imagesToPdf,
  inspectPdf,
  mergePdfs,
  parsePageRange,
  PdfKitError,
  reorderPdfPages,
  rotatePdfPages,
  runBatchWorkflow,
  splitPdfByRanges,
  splitPdfEveryNPages,
} from '../index.js';

describe('@jsondesk/pdf-core', () => {
  it('parses valid page ranges and rejects malformed or out-of-bounds ranges', () => {
    expect(parsePageRange('1-3, 5, 2', 6)).toEqual([1, 2, 3, 5]);
    expect(() => parsePageRange('', 5)).toThrow(PdfKitError);
    expect(() => parsePageRange('4-2', 5)).toThrow(/inverted/i);
    expect(() => parsePageRange('1, 9', 5)).toThrow(/out of bounds/i);
    expect(() => parsePageRange('abc', 5)).toThrow(/Invalid page number/i);
  });

  it('opens and inspects valid PDF metadata and pages', async () => {
    const sample = await createSamplePdf({ title: 'Quarterly Report', author: 'Nufil Labs', pageCount: 4 });
    const meta = await inspectPdf(sample);
    expect(meta.pageCount).toBe(4);
    expect(meta.title).toBe('Quarterly Report');
    expect(meta.author).toBe('Nufil Labs');
    expect(meta.isEncrypted).toBe(false);
    expect(meta.pages[0].width).toBe(612);
    expect(meta.pages[0].height).toBe(792);
  });

  it('detects encrypted PDFs cleanly without bypassing security', async () => {
    const encrypted = createEncryptedPdfFixture();
    await expect(inspectPdf(encrypted)).rejects.toMatchObject({ code: 'PDF_ENCRYPTED' });
  });

  it('detects empty and corrupt PDFs cleanly', async () => {
    await expect(inspectPdf(new Uint8Array())).rejects.toMatchObject({ code: 'PDF_EMPTY' });
    const garbage = new TextEncoder().encode('not a pdf binary at all');
    await expect(inspectPdf(garbage)).rejects.toMatchObject({ code: 'PDF_CORRUPT' });
    const truncated = new TextEncoder().encode('%PDF-1.7\ncorrupted body without xref');
    await expect(inspectPdf(truncated)).rejects.toMatchObject({ code: 'PDF_CORRUPT' });
  });

  it('rotates and extracts selected pages accurately', async () => {
    const sample = await createSamplePdf({ pageCount: 4 });
    const rotated = await rotatePdfPages(sample, 90, [2, 4]);
    const rotMeta = await inspectPdf(rotated);
    expect(rotMeta.pages.map((p) => p.rotation)).toEqual([0, 90, 0, 90]);

    const extracted = await extractPdfPages(rotated, '2, 4');
    const extMeta = await inspectPdf(extracted);
    expect(extMeta.pageCount).toBe(2);
    expect(extMeta.pages[0].rotation).toBe(90);
  });

  it('merges multiple PDFs and reports progress', async () => {
    const a = await createSamplePdf({ title: 'Doc A', pageCount: 2 });
    const b = await createSamplePdf({ title: 'Doc B', pageCount: 3 });
    const progress: number[] = [];
    const merged = await mergePdfs([a, b], (p) => progress.push(p));
    const meta = await inspectPdf(merged);
    expect(meta.pageCount).toBe(5);
    expect(progress).toEqual([50, 100]);
  });

  it('splits PDFs by custom ranges and every N pages', async () => {
    const sample = await createSamplePdf({ pageCount: 5 });
    const byRange = await splitPdfByRanges(sample, ['1-2', '3-5']);
    expect(byRange).toHaveLength(2);
    expect((await inspectPdf(byRange[0].bytes)).pageCount).toBe(2);
    expect((await inspectPdf(byRange[1].bytes)).pageCount).toBe(3);

    const chunked = await splitPdfEveryNPages(sample, 2);
    expect(chunked).toHaveLength(3);
    expect((await inspectPdf(chunked[2].bytes)).pageCount).toBe(1);
  });

  it('reorders and deletes pages safely while forbidding deleting all pages', async () => {
    const sample = await createSamplePdf({ pageCount: 3 });
    const rotated = await rotatePdfPages(sample, 90, [3]);
    const reordered = await reorderPdfPages(rotated, [3, 1, 2]);
    const reMeta = await inspectPdf(reordered);
    expect(reMeta.pages[0].rotation).toBe(90);

    const afterDelete = await deletePdfPages(reordered, [2]);
    expect((await inspectPdf(afterDelete)).pageCount).toBe(2);

    await expect(deletePdfPages(sample, '1-3')).rejects.toMatchObject({ code: 'EMPTY_SELECTION' });
  });

  it('compresses PDFs using object streams and reports size metrics', async () => {
    const sample = await createSamplePdf({ pageCount: 8 });
    const result = await compressPdf(sample, { stripMetadata: true });
    expect(result.originalBytes).toBe(sample.byteLength);
    expect(result.compressedBytes).toBeGreaterThan(0);
    expect(result.compressedBytes).toBeLessThanOrEqual(result.originalBytes);
    const meta = await inspectPdf(result.bytes);
    expect(meta.pageCount).toBe(8);
    expect(meta.title).toBeNull();
  });

  it('converts PNG images to a valid multi-page PDF', async () => {
    const png = createTinyPngFixture();
    const out = await imagesToPdf(
      [
        { name: 'slide1.png', mimeType: 'image/png', bytes: png },
        { name: 'slide2.png', mimeType: 'image/png', bytes: png },
      ],
      { pageFit: 'a4', margin: 24 },
    );
    const meta = await inspectPdf(out);
    expect(meta.pageCount).toBe(2);
  });

  it('applies text annotations, highlight overlays, page numbers, and watermarks', async () => {
    const sample = await createSamplePdf({ pageCount: 2 });
    const annotated = await addTextAnnotations(sample, [
      { pageNumber: 1, text: 'Reviewed locally by Nufil Labs', x: 50, y: 400, fontSize: 12 },
    ]);
    const highlighted = await addHighlightOverlays(annotated, [
      { pageNumber: 1, x: 48, y: 396, width: 220, height: 18 },
    ]);
    const numbered = await addPageNumbers(highlighted, { position: 'bottom-right' });
    const watermarked = await addWatermark(numbered, { text: 'CONFIDENTIAL', opacity: 0.25 });

    const meta = await inspectPdf(watermarked);
    expect(meta.pageCount).toBe(2);
    expect(meta.byteSize).toBeGreaterThan(0);
  });

  it('handles large 60-page PDFs and batch workflows with per-file error isolation', async () => {
    const large = await createSamplePdf({ title: 'Large Spec', pageCount: 60 });
    const largeMeta = await inspectPdf(large);
    expect(largeMeta.pageCount).toBe(60);

    const corrupt = new TextEncoder().encode('corrupt');
    const results = await runBatchWorkflow(
      [
        { name: 'valid.pdf', bytes: large },
        { name: 'broken.pdf', bytes: corrupt },
      ],
      [
        { type: 'pageNumbers', options: { position: 'bottom-center' } },
        { type: 'compress', stripMetadata: false },
      ],
    );
    expect(results[0].ok).toBe(true);
    expect(results[1].ok).toBe(false);
    expect(results[1].error).toBeTruthy();
  });
});
