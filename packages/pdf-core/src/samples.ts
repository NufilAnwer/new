import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

/**
 * Generates real, valid multi-page PDF documents on demand for offline onboarding,
 * local testing, and automated test fixtures (no external network fetches needed).
 */
export async function createSamplePdf(options: {
  title?: string;
  author?: string;
  pageCount?: number;
  bodyPrefix?: string;
} = {}): Promise<Uint8Array> {
  const title = options.title ?? 'PDFKit Sample Document';
  const author = options.author ?? 'Nufil Labs';
  const pageCount = Math.max(1, options.pageCount ?? 3);
  const bodyPrefix = options.bodyPrefix ?? 'Nufil Labs — Local-First PDF Productivity';

  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setAuthor(author);
  doc.setCreator('PDFKit by Nufil Labs');
  doc.setSubject('Sample document for offline PDF viewing and manipulation');

  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  for (let i = 1; i <= pageCount; i += 1) {
    const page = doc.addPage([612, 792]);
    page.drawRectangle({
      x: 44,
      y: 710,
      width: 524,
      height: 44,
      color: rgb(0.06, 0.09, 0.16),
    });
    page.drawText(`${title} — Page ${i} of ${pageCount}`, {
      x: 58,
      y: 726,
      size: 15,
      font: fontBold,
      color: rgb(0.95, 0.97, 1),
    });
    page.drawText(bodyPrefix, {
      x: 48,
      y: 668,
      size: 13,
      font: fontBold,
      color: rgb(0.08, 0.45, 0.72),
    });
    page.drawText(
      `Section ${i}: This sample PDF was generated locally inside PDFKit. You can search for keywords like "invoice", "architecture", or "section-${i}", rotate pages, extract ranges, merge files, add watermarks, and export offline.`,
      {
        x: 48,
        y: 636,
        size: 11,
        font: fontRegular,
        color: rgb(0.18, 0.22, 0.29),
        maxWidth: 516,
        lineHeight: 16,
      },
    );
    page.drawText(`Reference Token: PDFKIT-SAMPLE-PAGE-${i}`, {
      x: 48,
      y: 550,
      size: 10,
      font: fontRegular,
      color: rgb(0.4, 0.45, 0.55),
    });
  }

  return doc.save({ useObjectStreams: false });
}

/**
 * Generates a realistic minimal encrypted PDF byte fixture (contains standard /Encrypt trailer)
 * for verifying that PDFKit detects encrypted files cleanly without bypassing security.
 */
export function createEncryptedPdfFixture(): Uint8Array {
  const fixture = [
    '%PDF-1.7',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj',
    '3 0 obj << /Filter /Standard /V 2 /R 3 /Length 128 /P -4 /O <00> /U <00> >> endobj',
    'trailer << /Root 1 0 R /Encrypt 3 0 R >>',
    '%%EOF',
  ].join('\n');
  return new TextEncoder().encode(fixture);
}

/**
 * Generates a valid 2x2 PNG fixture (pure bytes, zero external dependencies)
 * for automated Images-to-PDF tests.
 */
export function createTinyPngFixture(): Uint8Array {
  // Valid 1x1 red PNG
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41,
    0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
    0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d,
    0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
    0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}
