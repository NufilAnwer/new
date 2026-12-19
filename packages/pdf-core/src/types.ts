export type PdfErrorCode =
  | 'PDF_EMPTY'
  | 'PDF_CORRUPT'
  | 'PDF_ENCRYPTED'
  | 'INVALID_PAGE_RANGE'
  | 'EMPTY_SELECTION'
  | 'UNSUPPORTED_IMAGE'
  | 'PROCESSING_ERROR';

export class PdfKitError extends Error {
  readonly code: PdfErrorCode;

  constructor(code: PdfErrorCode, message: string) {
    super(message);
    this.name = 'PdfKitError';
    this.code = code;
  }
}

export interface PdfPageMetric {
  pageNumber: number; // 1-based
  width: number;
  height: number;
  rotation: number;
}

export interface PdfDocumentMetadata {
  pageCount: number;
  byteSize: number;
  title: string | null;
  author: string | null;
  subject: string | null;
  creator: string | null;
  producer: string | null;
  creationDate: string | null;
  modificationDate: string | null;
  isEncrypted: boolean;
  pages: PdfPageMetric[];
}

export type RotationDelta = 90 | 180 | 270 | -90;

export interface SplitPart {
  label: string;
  pageNumbers: number[]; // 1-based
  bytes: Uint8Array;
}

export interface CompressionResult {
  bytes: Uint8Array;
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  savingsPercent: number;
  strategy: string;
}

export interface ImageInput {
  name: string;
  mimeType: 'image/png' | 'image/jpeg';
  bytes: Uint8Array;
}

export interface ImagesToPdfOptions {
  pageFit?: 'image' | 'a4' | 'letter';
  margin?: number;
}

export interface TextAnnotationInput {
  pageNumber: number; // 1-based
  text: string;
  x: number;
  y: number;
  fontSize?: number;
  colorHex?: string;
}

export interface HighlightOverlayInput {
  pageNumber: number; // 1-based
  x: number;
  y: number;
  width: number;
  height: number;
  colorHex?: string;
  opacity?: number;
}

export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right';

export interface PageNumberOptions {
  position?: PageNumberPosition;
  format?: string; // e.g. "Page {n} of {total}"
  fontSize?: number;
  startAt?: number;
  margin?: number;
}

export interface WatermarkOptions {
  text: string;
  opacity?: number; // 0.05..0.9
  fontSize?: number;
  rotationDegrees?: number;
  colorHex?: string;
}

export type WorkflowStep =
  | { type: 'rotate'; delta: RotationDelta; pages?: number[] }
  | { type: 'pageNumbers'; options: PageNumberOptions }
  | { type: 'watermark'; options: WatermarkOptions }
  | { type: 'compress'; stripMetadata?: boolean };

export interface SavedWorkflowDefinition {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BatchItemInput {
  name: string;
  bytes: Uint8Array;
}

export interface BatchItemResult {
  name: string;
  ok: boolean;
  bytes?: Uint8Array;
  originalBytes: number;
  outputBytes?: number;
  error?: string;
}
