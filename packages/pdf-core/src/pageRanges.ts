import { PdfKitError } from './types.js';

/**
 * Parses a human-friendly 1-based page range string such as "1-3, 5, 8-10"
 * into a deduplicated, ordered list of 1-based page numbers.
 */
export function parsePageRange(raw: string, totalPages: number): number[] {
  if (totalPages < 1) {
    throw new PdfKitError('INVALID_PAGE_RANGE', 'Document has no pages to select.');
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    throw new PdfKitError(
      'INVALID_PAGE_RANGE',
      'Page range cannot be empty. Example: "1-3, 5".',
    );
  }

  const parts = trimmed.split(',');
  const result: number[] = [];
  const seen = new Set<number>();

  for (const part of parts) {
    const token = part.trim();
    if (!token) {
      throw new PdfKitError(
        'INVALID_PAGE_RANGE',
        `Invalid empty segment in page range "${raw}".`,
      );
    }

    if (token.includes('-')) {
      const bounds = token.split('-').map((s) => s.trim());
      if (bounds.length !== 2 || !/^\d+$/.test(bounds[0]) || !/^\d+$/.test(bounds[1])) {
        throw new PdfKitError(
          'INVALID_PAGE_RANGE',
          `Invalid range segment "${token}". Use numeric start-end pairs like "2-4".`,
        );
      }
      const start = Number(bounds[0]);
      const end = Number(bounds[1]);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        throw new PdfKitError(
          'INVALID_PAGE_RANGE',
          `Range "${token}" is out of bounds (document has ${totalPages} ${totalPages === 1 ? 'page' : 'pages'}).`,
        );
      }
      if (start > end) {
        throw new PdfKitError(
          'INVALID_PAGE_RANGE',
          `Invalid inverted range "${token}": start page (${start}) is greater than end page (${end}).`,
        );
      }
      for (let p = start; p <= end; p += 1) {
        if (!seen.has(p)) {
          seen.add(p);
          result.push(p);
        }
      }
    } else {
      if (!/^\d+$/.test(token)) {
        throw new PdfKitError(
          'INVALID_PAGE_RANGE',
          `Invalid page number "${token}". Enter positive integers like "1, 3-5".`,
        );
      }
      const page = Number(token);
      if (page < 1 || page > totalPages) {
        throw new PdfKitError(
          'INVALID_PAGE_RANGE',
          `Page ${page} is out of bounds (document has ${totalPages} ${totalPages === 1 ? 'page' : 'pages'}).`,
        );
      }
      if (!seen.has(page)) {
        seen.add(page);
        result.push(page);
      }
    }
  }

  if (result.length === 0) {
    throw new PdfKitError('EMPTY_SELECTION', 'No pages matched the specified range.');
  }

  return result;
}

export function formatPdfBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
