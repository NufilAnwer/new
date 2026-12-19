import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  FilePlus2,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatPdfBytes, inspectPdf } from '@jsondesk/pdf-core';
import { openPdfFilesDialog, saveBinaryFileDialog } from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';
import { pdfWorkerClient } from '../workers/pdfWorkerClient.ts';
import { ProGate } from './ProGate.tsx';

interface MergeQueueItem {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
  byteSize: number;
}

export const MergeView: React.FC = () => {
  const { activeDoc, canUse, openPdfBytes, runTask, showToast, isProcessing } = usePdfKit();
  const [queue, setQueue] = useState<MergeQueueItem[]>([]);
  const [outputName, setOutputName] = useState<string>('merged-document.pdf');
  const [mergedResult, setMergedResult] = useState<{
    bytes: Uint8Array;
    pageCount: number;
    byteSize: number;
  } | null>(null);

  if (!canUse('mergePdfs')) {
    return <ProGate feature="mergePdfs" />;
  }

  const addLocalPdfs = async () => {
    const files = await openPdfFilesDialog(true);
    if (files.length === 0) return;
    const additions: MergeQueueItem[] = [];
    for (const f of files) {
      try {
        const meta = await inspectPdf(f.bytes);
        additions.push({
          id: `merge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: f.name,
          bytes: f.bytes,
          pageCount: meta.pageCount,
          byteSize: meta.byteSize,
        });
      } catch (err) {
        showToast(
          `Skipped ${f.name}: ${err instanceof Error ? err.message : 'Invalid PDF'}`,
          'error',
        );
      }
    }
    if (additions.length > 0) {
      setQueue((prev) => [...prev, ...additions]);
      showToast(`Added ${additions.length} PDF${additions.length === 1 ? '' : 's'} to merge queue`, 'success');
    }
  };

  const addActiveDocToQueue = () => {
    if (!activeDoc) {
      showToast('No active PDF document is open.', 'info');
      return;
    }
    setQueue((prev) => [
      ...prev,
      {
        id: `merge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: activeDoc.name,
        bytes: activeDoc.bytes.slice(),
        pageCount: activeDoc.metadata.pageCount,
        byteSize: activeDoc.metadata.byteSize,
      },
    ]);
    showToast(`Added "${activeDoc.name}" to merge queue`, 'success');
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf',
    );
    const additions: MergeQueueItem[] = [];
    for (const f of files) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const meta = await inspectPdf(bytes);
        additions.push({
          id: `merge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: f.name,
          bytes,
          pageCount: meta.pageCount,
          byteSize: meta.byteSize,
        });
      } catch (err) {
        showToast(`Skipped ${f.name}: ${err instanceof Error ? err.message : 'Invalid PDF'}`, 'error');
      }
    }
    if (additions.length > 0) {
      setQueue((prev) => [...prev, ...additions]);
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= queue.length) return;
    setQueue((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    const merged = await runTask('Merging PDF documents...', (onProgress) =>
      pdfWorkerClient.mergePdfs(
        queue.map((q) => q.bytes),
        onProgress,
      ),
    );
    if (!merged) return;
    const meta = await inspectPdf(merged);
    setMergedResult({
      bytes: merged,
      pageCount: meta.pageCount,
      byteSize: meta.byteSize,
    });
    showToast(`Merged ${queue.length} PDFs (${meta.pageCount} pages total)`, 'success');
  };

  const handleSaveMerged = async () => {
    if (!mergedResult) return;
    const finalName = outputName.trim().endsWith('.pdf')
      ? outputName.trim()
      : `${outputName.trim() || 'merged-document'}.pdf`;
    const saved = await saveBinaryFileDialog(finalName, mergedResult.bytes);
    if (saved.saved) showToast(`Saved ${saved.fileName}`, 'success');
  };

  const handlePreviewMerged = async () => {
    if (!mergedResult) return;
    const finalName = outputName.trim().endsWith('.pdf')
      ? outputName.trim()
      : `${outputName.trim() || 'merged-document'}.pdf`;
    await openPdfBytes(finalName, mergedResult.bytes, null, true);
    showToast(`Opened ${finalName} in Viewer`, 'success');
  };

  const totalPages = queue.reduce((sum, q) => sum + q.pageCount, 0);

  return (
    <div className="workspace-scroll" data-testid="merge-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <Layers size={22} />
            Merge PDFs
            <span className="badge badge-success">PRO</span>
          </h1>
          <p className="workspace-subtitle">
            Combine multiple local PDF documents in custom order into a single clean file.
          </p>
        </div>
        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void addLocalPdfs()}
          >
            <Plus size={15} />
            Add Local PDFs
          </button>
          <button
            type="button"
            className="btn"
            disabled={!activeDoc}
            onClick={addActiveDocToQueue}
          >
            <FilePlus2 size={15} />
            Add Active PDF
          </button>
        </div>
      </div>

      <div className="stack-md">
        <div
          className="dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => void handleDrop(e)}
        >
          <Layers size={24} style={{ color: 'var(--accent)' }} />
          <div style={{ fontWeight: 600 }}>Drop multiple PDF files here to add them to the merge queue</div>
          <div className="muted-text">
            Queue: {queue.length} {queue.length === 1 ? 'file' : 'files'} · {totalPages} total pages
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">
            Merge Queue ({queue.length})
            {queue.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setQueue([]);
                  setMergedResult(null);
                }}
              >
                Clear Queue
              </button>
            )}
          </h2>

          {queue.length === 0 ? (
            <p className="muted-text" style={{ margin: 0 }}>
              Add at least two PDF files above (or click &ldquo;Add Active PDF&rdquo; twice to test merging immediately).
            </p>
          ) : (
            <div className="item-list">
              {queue.map((item, idx) => (
                <div key={item.id} className="item-row">
                  <div className="item-row-info">
                    <div className="item-row-title">
                      {idx + 1}. {item.name}
                    </div>
                    <div className="item-row-sub">
                      {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {formatPdfBytes(item.byteSize)}
                    </div>
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      aria-label={`Move ${item.name} up`}
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      aria-label={`Move ${item.name} down`}
                      disabled={idx === queue.length - 1}
                      onClick={() => moveItem(idx, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm btn-danger"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="row-wrap" style={{ marginTop: 14 }}>
            <input
              type="text"
              className="input"
              style={{ maxWidth: 280 }}
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              aria-label="Merged output filename"
              placeholder="merged-document.pdf"
            />
            <button
              type="button"
              className="btn btn-primary"
              disabled={queue.length < 2 || isProcessing}
              onClick={() => void handleMerge()}
            >
              <Layers size={15} />
              Merge {queue.length} PDFs
            </button>
          </div>
        </div>

        {mergedResult && (
          <div className="card">
            <h2 className="card-title">
              Merged Output Ready
              <span className="badge badge-success">{mergedResult.pageCount} pages</span>
            </h2>
            <p className="muted-text" style={{ marginTop: 0 }}>
              Final size: {formatPdfBytes(mergedResult.byteSize)} · Processed 100% locally.
            </p>
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleSaveMerged()}
              >
                <Download size={15} />
                Save Merged PDF
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handlePreviewMerged()}
              >
                <Eye size={15} />
                Open in Viewer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
