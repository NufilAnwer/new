import React, { useState } from 'react';
import { CheckCircle2, Download, Minimize2 } from 'lucide-react';
import { formatPdfBytes, type CompressionResult } from '@jsondesk/pdf-core';
import {
  base64ToUint8Array,
  compressPdfNative,
  isTauriRuntime,
  saveBinaryFileDialog,
} from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';
import { pdfWorkerClient } from '../workers/pdfWorkerClient.ts';
import { ProGate } from './ProGate.tsx';

export const CompressView: React.FC = () => {
  const { activeDoc, canUse, updateActivePdfBytes, runTask, showToast, setNav, isProcessing } =
    usePdfKit();
  const [stripMetadata, setStripMetadata] = useState<boolean>(true);
  const [useNativeEngine, setUseNativeEngine] = useState<boolean>(false);
  const [result, setResult] = useState<CompressionResult | null>(null);

  if (!canUse('compressPdfs')) {
    return <ProGate feature="compressPdfs" />;
  }

  const handleCompress = async () => {
    if (!activeDoc) {
      showToast('Open a PDF document first.', 'info');
      return;
    }

    const compressed = await runTask('Compressing PDF object streams...', async (onProgress) => {
      if (useNativeEngine && isTauriRuntime()) {
        onProgress(35, 'Running native Rust lopdf compressor...');
        const nativeRes = await compressPdfNative(activeDoc.bytes);
        if (nativeRes) {
          onProgress(100);
          const bytes = base64ToUint8Array(nativeRes.bytesBase64);
          const pct =
            nativeRes.originalBytes > 0
              ? Math.round((nativeRes.savedBytes / nativeRes.originalBytes) * 1000) / 10
              : 0;
          return {
            bytes,
            originalBytes: nativeRes.originalBytes,
            compressedBytes: nativeRes.compressedBytes,
            savedBytes: nativeRes.savedBytes,
            savingsPercent: pct,
            strategy: 'Native Rust lopdf stream compression + object pruning',
          } satisfies CompressionResult;
        }
      }
      return pdfWorkerClient.compressPdf(activeDoc.bytes, { stripMetadata }, onProgress);
    });

    if (compressed) {
      setResult(compressed);
      showToast(
        `Compressed PDF: saved ${formatPdfBytes(compressed.savedBytes)} (${compressed.savingsPercent}%)`,
        'success',
      );
    }
  };

  const handleApplyToViewer = async () => {
    if (!result) return;
    await updateActivePdfBytes(result.bytes);
    showToast('Applied compressed PDF to active viewer', 'success');
    setNav('viewer');
  };

  const handleExportCompressed = async () => {
    if (!result) return;
    const base = (activeDoc?.name ?? 'document').replace(/\.pdf$/i, '');
    const saved = await saveBinaryFileDialog(`${base}-compressed.pdf`, result.bytes);
    if (saved.saved) showToast(`Exported ${saved.fileName}`, 'success');
  };

  return (
    <div className="workspace-scroll" data-testid="compress-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <Minimize2 size={22} />
            Compress PDF
            <span className="badge badge-success">PRO</span>
          </h1>
          <p className="workspace-subtitle">
            Repack object streams, prune unused PDF objects, and optionally strip redundant metadata locally.
          </p>
        </div>
      </div>

      <div className="stack-md">
        <div className="card">
          <h2 className="card-title">Compression Options</h2>
          <div className="stack-md">
            <div className="muted-text">
              Active document:{' '}
              <strong>{activeDoc ? activeDoc.name : 'None open'}</strong>
              {activeDoc
                ? ` (${activeDoc.metadata.pageCount} pages · ${formatPdfBytes(activeDoc.metadata.byteSize)})`
                : ''}
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={stripMetadata}
                onChange={(e) => setStripMetadata(e.target.checked)}
              />
              Strip optional title/author metadata during repack
            </label>

            {isTauriRuntime() && (
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={useNativeEngine}
                  onChange={(e) => setUseNativeEngine(e.target.checked)}
                />
                Use native Rust lopdf compression engine
              </label>
            )}

            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!activeDoc || isProcessing}
                onClick={() => void handleCompress()}
              >
                <Minimize2 size={15} />
                Compress Active PDF
              </button>
            </div>
          </div>
        </div>

        {result && (
          <div className="card" data-testid="compression-results">
            <h2 className="card-title">
              Compression Summary
              <span className="badge badge-success">{result.savingsPercent}% saved</span>
            </h2>

            <div className="stat-grid" style={{ marginBottom: 14 }}>
              <div className="stat-box">
                <div className="stat-label">Original Size</div>
                <div className="stat-value">{formatPdfBytes(result.originalBytes)}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Compressed Size</div>
                <div className="stat-value">{formatPdfBytes(result.compressedBytes)}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Bytes Saved</div>
                <div className="stat-value" style={{ color: 'var(--success)' }}>
                  {formatPdfBytes(result.savedBytes)}
                </div>
              </div>
            </div>

            <p className="muted-text" style={{ marginTop: 0 }}>
              Strategy: {result.strategy}
            </p>

            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleExportCompressed()}
              >
                <Download size={15} />
                Export Compressed PDF
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleApplyToViewer()}
              >
                <CheckCircle2 size={15} />
                Apply to Viewer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
