import React, { useState } from 'react';
import { Download, Eye, Scissors } from 'lucide-react';
import { formatPdfBytes, type SplitPart } from '@jsondesk/pdf-core';
import { saveBinaryFileDialog } from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';
import { pdfWorkerClient } from '../workers/pdfWorkerClient.ts';
import { ProGate } from './ProGate.tsx';

type SplitMode = 'ranges' | 'everyN';

export const SplitView: React.FC = () => {
  const { activeDoc, canUse, openPdfBytes, runTask, showToast, isProcessing } = usePdfKit();
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangesInput, setRangesInput] = useState<string>('1-2; 3');
  const [chunkSize, setChunkSize] = useState<number>(1);
  const [parts, setParts] = useState<SplitPart[]>([]);

  if (!canUse('splitPdfs')) {
    return <ProGate feature="splitPdfs" />;
  }

  const handleSplit = async () => {
    if (!activeDoc) {
      showToast('Open a PDF document first.', 'info');
      return;
    }

    if (mode === 'ranges') {
      const groups = rangesInput
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      const result = await runTask('Splitting PDF by page ranges...', (onProgress) =>
        pdfWorkerClient.splitPdfByRanges(activeDoc.bytes, groups, onProgress),
      );
      if (result) {
        setParts(result);
        showToast(`Split into ${result.length} PDF part${result.length === 1 ? '' : 's'}`, 'success');
      }
    } else {
      const result = await runTask(`Splitting PDF every ${chunkSize} pages...`, (onProgress) =>
        pdfWorkerClient.splitPdfEveryNPages(activeDoc.bytes, chunkSize, onProgress),
      );
      if (result) {
        setParts(result);
        showToast(`Split into ${result.length} PDF part${result.length === 1 ? '' : 's'}`, 'success');
      }
    }
  };

  const handleSavePart = async (part: SplitPart) => {
    const base = (activeDoc?.name ?? 'document').replace(/\.pdf$/i, '');
    const fileName = `${base}-${part.label}.pdf`;
    const saved = await saveBinaryFileDialog(fileName, part.bytes);
    if (saved.saved) showToast(`Saved ${saved.fileName}`, 'success');
  };

  const handlePreviewPart = async (part: SplitPart) => {
    const base = (activeDoc?.name ?? 'document').replace(/\.pdf$/i, '');
    await openPdfBytes(`${base}-${part.label}.pdf`, part.bytes, null, true);
    showToast(`Opened ${part.label} in Viewer`, 'success');
  };

  return (
    <div className="workspace-scroll" data-testid="split-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <Scissors size={22} />
            Split PDF
            <span className="badge badge-success">PRO</span>
          </h1>
          <p className="workspace-subtitle">
            Split the active document by custom semicolon-separated ranges or fixed page intervals.
          </p>
        </div>
      </div>

      <div className="stack-md">
        <div className="card">
          <h2 className="card-title">
            Active Source Document
            {activeDoc && (
              <span className="badge badge-free">{activeDoc.metadata.pageCount} pages</span>
            )}
          </h2>
          {activeDoc ? (
            <div className="muted-text">
              {activeDoc.name} · {formatPdfBytes(activeDoc.metadata.byteSize)}
            </div>
          ) : (
            <div className="muted-text">No active PDF loaded. Open a document in Library or Viewer.</div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Split Mode</h2>
          <div className="stack-md">
            <div className="row-wrap">
              <button
                type="button"
                className={`btn btn-sm ${mode === 'ranges' ? 'btn-primary' : ''}`}
                onClick={() => setMode('ranges')}
              >
                Custom Ranges (e.g. 1-2; 3)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'everyN' ? 'btn-primary' : ''}`}
                onClick={() => setMode('everyN')}
              >
                Every N Pages
              </button>
            </div>

            {mode === 'ranges' ? (
              <div className="field">
                <label className="field-label" htmlFor="split-ranges-input">
                  Range Groups (separate output parts with semicolons ;)
                </label>
                <input
                  id="split-ranges-input"
                  type="text"
                  className="input"
                  value={rangesInput}
                  onChange={(e) => setRangesInput(e.target.value)}
                  placeholder="1-2; 3-4"
                />
              </div>
            ) : (
              <div className="field" style={{ maxWidth: 240 }}>
                <label className="field-label" htmlFor="split-chunk-input">
                  Pages per output PDF
                </label>
                <input
                  id="split-chunk-input"
                  type="number"
                  className="input"
                  min={1}
                  max={activeDoc?.metadata.pageCount ?? 100}
                  value={chunkSize}
                  onChange={(e) => setChunkSize(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
            )}

            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!activeDoc || isProcessing}
                onClick={() => void handleSplit()}
              >
                <Scissors size={15} />
                Split Active PDF
              </button>
            </div>
          </div>
        </div>

        {parts.length > 0 && (
          <div className="card">
            <h2 className="card-title">Split Results ({parts.length} parts)</h2>
            <div className="item-list">
              {parts.map((part) => (
                <div key={part.label} className="item-row">
                  <div className="item-row-info">
                    <div className="item-row-title">{part.label}.pdf</div>
                    <div className="item-row-sub">
                      Pages: {part.pageNumbers.join(', ')} · {formatPdfBytes(part.bytes.byteLength)}
                    </div>
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => void handlePreviewPart(part)}
                    >
                      <Eye size={14} />
                      Preview
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => void handleSavePart(part)}
                    >
                      <Download size={14} />
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
