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
  type HighlightOverlayInput,
  type ImageInput,
  type ImagesToPdfOptions,
  type PageNumberOptions,
  type RotationDelta,
  type TextAnnotationInput,
  type WatermarkOptions,
  type WorkflowStep,
} from '@jsondesk/pdf-core';

export type PdfWorkerRequest =
  | { id: number; op: 'mergePdfs'; documents: Uint8Array[] }
  | { id: number; op: 'splitPdfByRanges'; bytes: Uint8Array; rangeGroups: string[] }
  | { id: number; op: 'splitPdfEveryNPages'; bytes: Uint8Array; chunkSize: number }
  | { id: number; op: 'compressPdf'; bytes: Uint8Array; options?: { stripMetadata?: boolean } }
  | { id: number; op: 'rotatePdfPages'; bytes: Uint8Array; delta: RotationDelta; pageNumbers?: number[] }
  | { id: number; op: 'extractPdfPages'; bytes: Uint8Array; pageNumbersOrRange: number[] | string }
  | { id: number; op: 'reorderPdfPages'; bytes: Uint8Array; newOrder: number[] }
  | { id: number; op: 'deletePdfPages'; bytes: Uint8Array; pagesToDelete: number[] | string }
  | { id: number; op: 'imagesToPdf'; images: ImageInput[]; options?: ImagesToPdfOptions }
  | { id: number; op: 'addTextAnnotations'; bytes: Uint8Array; annotations: TextAnnotationInput[] }
  | { id: number; op: 'addHighlightOverlays'; bytes: Uint8Array; highlights: HighlightOverlayInput[] }
  | { id: number; op: 'addPageNumbers'; bytes: Uint8Array; options?: PageNumberOptions }
  | { id: number; op: 'addWatermark'; bytes: Uint8Array; options: WatermarkOptions }
  | { id: number; op: 'runBatchWorkflow'; items: BatchItemInput[]; steps: WorkflowStep[] };

export type PdfWorkerResponse =
  | { id: number; type: 'progress'; percent: number; label?: string }
  | { id: number; type: 'result'; data: unknown }
  | { id: number; type: 'error'; message: string };

const workerScope = self as unknown as {
  onmessage: ((ev: MessageEvent<PdfWorkerRequest>) => void) | null;
  postMessage: (msg: PdfWorkerResponse) => void;
};

workerScope.onmessage = async (event: MessageEvent<PdfWorkerRequest>) => {
  const req = event.data;
  const emitProgress = (percent: number, label?: string) => {
    workerScope.postMessage({ id: req.id, type: 'progress', percent, label });
  };

  try {
    emitProgress(10);
    let data: unknown;

    switch (req.op) {
      case 'mergePdfs':
        data = await mergePdfs(req.documents, (pct) => emitProgress(pct, `Merging (${pct}%)...`));
        break;
      case 'splitPdfByRanges':
        data = await splitPdfByRanges(req.bytes, req.rangeGroups);
        emitProgress(100);
        break;
      case 'splitPdfEveryNPages':
        data = await splitPdfEveryNPages(req.bytes, req.chunkSize);
        emitProgress(100);
        break;
      case 'compressPdf':
        data = await compressPdf(req.bytes, req.options);
        emitProgress(100);
        break;
      case 'rotatePdfPages':
        data = await rotatePdfPages(req.bytes, req.delta, req.pageNumbers);
        emitProgress(100);
        break;
      case 'extractPdfPages':
        data = await extractPdfPages(req.bytes, req.pageNumbersOrRange);
        emitProgress(100);
        break;
      case 'reorderPdfPages':
        data = await reorderPdfPages(req.bytes, req.newOrder);
        emitProgress(100);
        break;
      case 'deletePdfPages':
        data = await deletePdfPages(req.bytes, req.pagesToDelete);
        emitProgress(100);
        break;
      case 'imagesToPdf':
        data = await imagesToPdf(req.images, req.options);
        emitProgress(100);
        break;
      case 'addTextAnnotations':
        data = await addTextAnnotations(req.bytes, req.annotations);
        emitProgress(100);
        break;
      case 'addHighlightOverlays':
        data = await addHighlightOverlays(req.bytes, req.highlights);
        emitProgress(100);
        break;
      case 'addPageNumbers':
        data = await addPageNumbers(req.bytes, req.options);
        emitProgress(100);
        break;
      case 'addWatermark':
        data = await addWatermark(req.bytes, req.options);
        emitProgress(100);
        break;
      case 'runBatchWorkflow':
        data = await runBatchWorkflow(req.items, req.steps, (completed, total) => {
          const pct = total > 0 ? Math.round((completed / total) * 100) : 100;
          emitProgress(pct, `Processed ${completed} of ${total} files...`);
        });
        break;
      default: {
        const exhaustive: never = req;
        throw new Error(`Unknown worker operation: ${JSON.stringify(exhaustive)}`);
      }
    }

    workerScope.postMessage({ id: req.id, type: 'result', data });
  } catch (err) {
    workerScope.postMessage({
      id: req.id,
      type: 'error',
      message: err instanceof Error ? err.message : 'PDF processing failed.',
    });
  }
};
