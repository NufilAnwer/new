import {
  addHighlightOverlays,
  addPageNumbers,
  addTextAnnotations,
  addWatermark,
  compressPdf,
  deletePdfPages,
  extractPdfPages,
  imagesToPdf,
  mergePdfs,
  reorderPdfPages,
  rotatePdfPages,
  runBatchWorkflow,
  splitPdfByRanges,
  splitPdfEveryNPages,
  type BatchItemInput,
  type BatchItemResult,
  type CompressionResult,
  type HighlightOverlayInput,
  type ImageInput,
  type ImagesToPdfOptions,
  type PageNumberOptions,
  type RotationDelta,
  type SplitPart,
  type TextAnnotationInput,
  type WatermarkOptions,
  type WorkflowStep,
} from '@jsondesk/pdf-core';
import type { PdfWorkerRequest, PdfWorkerResponse } from './pdfWorker.ts';

export type ProgressCallback = (percent: number, label?: string) => void;

type PendingJob = {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  onProgress?: ProgressCallback;
};

let sharedWorker: Worker | null = null;
let workerFailed = false;
let nextRequestId = 1;
const pendingJobs = new Map<number, PendingJob>();

function isBrowserWorkerSupported(): boolean {
  if (workerFailed) return false;
  if (typeof Worker === 'undefined') return false;
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false;
  }
  return true;
}

function getOrCreateWorker(): Worker | null {
  if (!isBrowserWorkerSupported()) return null;
  if (sharedWorker) return sharedWorker;

  try {
    const worker = new Worker(new URL('./pdfWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<PdfWorkerResponse>) => {
      const msg = event.data;
      const pending = pendingJobs.get(msg.id);
      if (!pending) return;

      if (msg.type === 'progress') {
        pending.onProgress?.(msg.percent, msg.label);
      } else if (msg.type === 'result') {
        pendingJobs.delete(msg.id);
        pending.resolve(msg.data);
      } else if (msg.type === 'error') {
        pendingJobs.delete(msg.id);
        pending.reject(new Error(msg.message));
      }
    };
    worker.onerror = (ev) => {
      workerFailed = true;
      sharedWorker = null;
      const err = new Error(ev.message || 'PDF background worker encountered an error.');
      for (const [, job] of pendingJobs) {
        job.reject(err);
      }
      pendingJobs.clear();
    };
    sharedWorker = worker;
    return worker;
  } catch {
    workerFailed = true;
    return null;
  }
}

async function dispatchWorkerOp<T>(
  buildReq: (id: number) => PdfWorkerRequest,
  directFallback: (onProgress?: ProgressCallback) => Promise<T>,
  onProgress?: ProgressCallback,
): Promise<T> {
  const worker = getOrCreateWorker();
  if (!worker) {
    onProgress?.(10);
    const result = await directFallback(onProgress);
    onProgress?.(100);
    return result;
  }

  const id = nextRequestId++;
  return new Promise<T>((resolve, reject) => {
    pendingJobs.set(id, {
      resolve: (val) => resolve(val as T),
      reject,
      onProgress,
    });
    try {
      worker.postMessage(buildReq(id));
    } catch {
      pendingJobs.delete(id);
      workerFailed = true;
      sharedWorker = null;
      directFallback(onProgress).then(resolve, reject);
    }
  });
}

export const pdfWorkerClient = {
  mergePdfs(documents: Uint8Array[], onProgress?: ProgressCallback): Promise<Uint8Array> {
    const cloned = documents.map((d) => d.slice());
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'mergePdfs', documents: cloned }),
      (cb) => mergePdfs(cloned, (pct) => cb?.(pct, `Merging (${pct}%)...`)),
      onProgress,
    );
  },

  splitPdfByRanges(
    bytes: Uint8Array,
    rangeGroups: string[],
    onProgress?: ProgressCallback,
  ): Promise<SplitPart[]> {
    const copy = bytes.slice();
    return dispatchWorkerOp<SplitPart[]>(
      (id) => ({ id, op: 'splitPdfByRanges', bytes: copy, rangeGroups }),
      () => splitPdfByRanges(copy, rangeGroups),
      onProgress,
    );
  },

  splitPdfEveryNPages(
    bytes: Uint8Array,
    chunkSize: number,
    onProgress?: ProgressCallback,
  ): Promise<SplitPart[]> {
    const copy = bytes.slice();
    return dispatchWorkerOp<SplitPart[]>(
      (id) => ({ id, op: 'splitPdfEveryNPages', bytes: copy, chunkSize }),
      () => splitPdfEveryNPages(copy, chunkSize),
      onProgress,
    );
  },

  compressPdf(
    bytes: Uint8Array,
    options?: { stripMetadata?: boolean },
    onProgress?: ProgressCallback,
  ): Promise<CompressionResult> {
    const copy = bytes.slice();
    return dispatchWorkerOp<CompressionResult>(
      (id) => ({ id, op: 'compressPdf', bytes: copy, options }),
      () => compressPdf(copy, options),
      onProgress,
    );
  },

  rotatePdfPages(
    bytes: Uint8Array,
    delta: RotationDelta,
    pageNumbers?: number[],
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'rotatePdfPages', bytes: copy, delta, pageNumbers }),
      () => rotatePdfPages(copy, delta, pageNumbers),
      onProgress,
    );
  },

  extractPdfPages(
    bytes: Uint8Array,
    pageNumbersOrRange: number[] | string,
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'extractPdfPages', bytes: copy, pageNumbersOrRange }),
      () => extractPdfPages(copy, pageNumbersOrRange),
      onProgress,
    );
  },

  reorderPdfPages(
    bytes: Uint8Array,
    newOrder: number[],
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'reorderPdfPages', bytes: copy, newOrder }),
      () => reorderPdfPages(copy, newOrder),
      onProgress,
    );
  },

  deletePdfPages(
    bytes: Uint8Array,
    pagesToDelete: number[] | string,
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'deletePdfPages', bytes: copy, pagesToDelete }),
      () => deletePdfPages(copy, pagesToDelete),
      onProgress,
    );
  },

  imagesToPdf(
    images: ImageInput[],
    options?: ImagesToPdfOptions,
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const cloned = images.map((img) => ({ ...img, bytes: img.bytes.slice() }));
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'imagesToPdf', images: cloned, options }),
      () => imagesToPdf(cloned, options),
      onProgress,
    );
  },

  addTextAnnotations(
    bytes: Uint8Array,
    annotations: TextAnnotationInput[],
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'addTextAnnotations', bytes: copy, annotations }),
      () => addTextAnnotations(copy, annotations),
      onProgress,
    );
  },

  addHighlightOverlays(
    bytes: Uint8Array,
    highlights: HighlightOverlayInput[],
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'addHighlightOverlays', bytes: copy, highlights }),
      () => addHighlightOverlays(copy, highlights),
      onProgress,
    );
  },

  addPageNumbers(
    bytes: Uint8Array,
    options?: PageNumberOptions,
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'addPageNumbers', bytes: copy, options }),
      () => addPageNumbers(copy, options),
      onProgress,
    );
  },

  addWatermark(
    bytes: Uint8Array,
    options: WatermarkOptions,
    onProgress?: ProgressCallback,
  ): Promise<Uint8Array> {
    const copy = bytes.slice();
    return dispatchWorkerOp<Uint8Array>(
      (id) => ({ id, op: 'addWatermark', bytes: copy, options }),
      () => addWatermark(copy, options),
      onProgress,
    );
  },

  runBatchWorkflow(
    items: BatchItemInput[],
    steps: WorkflowStep[],
    onProgress?: ProgressCallback,
  ): Promise<BatchItemResult[]> {
    const cloned = items.map((item) => ({ ...item, bytes: item.bytes.slice() }));
    return dispatchWorkerOp<BatchItemResult[]>(
      (id) => ({ id, op: 'runBatchWorkflow', items: cloned, steps }),
      (cb) =>
        runBatchWorkflow(cloned, steps, (completed, total) => {
          const pct = total > 0 ? Math.round((completed / total) * 100) : 100;
          cb?.(pct, `Processed ${completed} of ${total} files...`);
        }),
      onProgress,
    );
  },
};
