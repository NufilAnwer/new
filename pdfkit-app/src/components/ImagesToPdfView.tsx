import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  formatPdfBytes,
  type ImageInput,
  type ImagesToPdfOptions,
} from '@jsondesk/pdf-core';
import { openImageFilesDialog, saveBinaryFileDialog } from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';
import { pdfWorkerClient } from '../workers/pdfWorkerClient.ts';
import { ProGate } from './ProGate.tsx';

interface QueuedImage extends ImageInput {
  id: string;
}

export const ImagesToPdfView: React.FC = () => {
  const { canUse, openPdfBytes, runTask, showToast, isProcessing } = usePdfKit();
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [pageFit, setPageFit] = useState<NonNullable<ImagesToPdfOptions['pageFit']>>('a4');
  const [outputName, setOutputName] = useState<string>('images-bundle.pdf');
  const [generatedPdf, setGeneratedPdf] = useState<Uint8Array | null>(null);

  if (!canUse('imagesToPdf')) {
    return <ProGate feature="imagesToPdf" />;
  }

  const normalizeMime = (name: string, mime: string): 'image/png' | 'image/jpeg' | null => {
    const lower = name.toLowerCase();
    if (mime === 'image/png' || lower.endsWith('.png')) return 'image/png';
    if (mime === 'image/jpeg' || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      return 'image/jpeg';
    }
    return null;
  };

  const handleSelectImages = async () => {
    const picked = await openImageFilesDialog(true);
    if (picked.length === 0) return;
    const added: QueuedImage[] = [];
    for (const file of picked) {
      const mimeType = normalizeMime(file.name, file.mimeType);
      if (!mimeType) {
        showToast(`Skipped unsupported image "${file.name}" (use PNG or JPEG).`, 'error');
        continue;
      }
      added.push({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        mimeType,
        bytes: file.bytes,
      });
    }
    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
      showToast(`Added ${added.length} image${added.length === 1 ? '' : 's'}`, 'success');
    }
  };

  const handleDropImages = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files);
    const added: QueuedImage[] = [];
    for (const file of files) {
      const mimeType = normalizeMime(file.name, file.type);
      if (!mimeType) continue;
      added.push({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        mimeType,
        bytes: new Uint8Array(await file.arrayBuffer()),
      });
    }
    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
    } else {
      showToast('Drop PNG or JPEG image files.', 'error');
    }
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleConvert = async () => {
    const pdfBytes = await runTask('Building PDF from images...', (onProgress) =>
      pdfWorkerClient.imagesToPdf(
        images.map(({ name, mimeType, bytes }) => ({ name, mimeType, bytes })),
        { pageFit, margin: 24 },
        onProgress,
      ),
    );
    if (pdfBytes) {
      setGeneratedPdf(pdfBytes);
      showToast(`Converted ${images.length} image${images.length === 1 ? '' : 's'} into PDF`, 'success');
    }
  };

  const finalFileName = outputName.trim().endsWith('.pdf')
    ? outputName.trim()
    : `${outputName.trim() || 'images-bundle'}.pdf`;

  return (
    <div className="workspace-scroll" data-testid="images-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <ImageIcon size={22} />
            Images to PDF
            <span className="badge badge-success">PRO</span>
          </h1>
          <p className="workspace-subtitle">
            Package local PNG and JPEG images into a crisp multi-page PDF document.
          </p>
        </div>
        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleSelectImages()}
          >
            <Plus size={15} />
            Select PNG / JPEG Images
          </button>
        </div>
      </div>

      <div className="stack-md">
        <div
          className="dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => void handleDropImages(e)}
        >
          <ImageIcon size={24} style={{ color: 'var(--accent)' }} />
          <div style={{ fontWeight: 600 }}>Drop PNG or JPEG images here</div>
          <div className="muted-text">Reorder images below before converting to PDF.</div>
        </div>

        <div className="card">
          <h2 className="card-title">Image Queue ({images.length})</h2>
          {images.length === 0 ? (
            <p className="muted-text" style={{ margin: 0 }}>
              No images queued yet. Select or drop PNG/JPEG images above.
            </p>
          ) : (
            <div className="item-list">
              {images.map((img, idx) => (
                <div key={img.id} className="item-row">
                  <div className="item-row-info">
                    <div className="item-row-title">
                      {idx + 1}. {img.name}
                    </div>
                    <div className="item-row-sub">
                      {img.mimeType} · {formatPdfBytes(img.bytes.byteLength)}
                    </div>
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      disabled={idx === 0}
                      aria-label={`Move ${img.name} up`}
                      onClick={() => moveImage(idx, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      disabled={idx === images.length - 1}
                      aria-label={`Move ${img.name} down`}
                      onClick={() => moveImage(idx, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm btn-danger"
                      aria-label={`Remove ${img.name}`}
                      onClick={() => setImages((prev) => prev.filter((item) => item.id !== img.id))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="row-wrap" style={{ marginTop: 14 }}>
            <select
              className="select"
              style={{ maxWidth: 180 }}
              value={pageFit}
              onChange={(e) => setPageFit(e.target.value as NonNullable<ImagesToPdfOptions['pageFit']>)}
              aria-label="Page Fit"
            >
              <option value="a4">A4 Page</option>
              <option value="letter">US Letter</option>
              <option value="image">Fit Image Size</option>
            </select>
            <input
              type="text"
              className="input"
              style={{ maxWidth: 240 }}
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              aria-label="Output PDF filename"
            />
            <button
              type="button"
              className="btn btn-primary"
              disabled={images.length === 0 || isProcessing}
              onClick={() => void handleConvert()}
            >
              Convert to PDF
            </button>
          </div>
        </div>

        {generatedPdf && (
          <div className="card">
            <h2 className="card-title">
              PDF Created ({formatPdfBytes(generatedPdf.byteLength)})
            </h2>
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  const res = await saveBinaryFileDialog(finalFileName, generatedPdf);
                  if (res.saved) showToast(`Saved ${res.fileName}`, 'success');
                }}
              >
                <Download size={15} />
                Save PDF
              </button>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  await openPdfBytes(finalFileName, generatedPdf, null, true);
                  showToast(`Opened ${finalFileName} in Viewer`, 'success');
                }}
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
