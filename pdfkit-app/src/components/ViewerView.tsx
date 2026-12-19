import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  FileOutput,
  FilePlus2,
  FolderOpen,
  Highlighter,
  Image as ImageIcon,
  Info,
  Lock,
  PanelLeft,
  RotateCcw,
  RotateCw,
  Search,
  Stamp,
  Trash2,
  Type,
  ZoomIn,
  ZoomOut,
  Hash,
} from 'lucide-react';
import {
  formatPdfBytes,
  type PageNumberPosition,
  type RotationDelta,
} from '@jsondesk/pdf-core';
import {
  exportPdfPageAsImage,
  extractPdfTextByPage,
  isCanvasRenderingSupported,
  renderPdfPageToCanvas,
  renderPdfThumbnails,
  searchExtractedText,
} from '../services/pdfRenderer.ts';
import { saveBinaryFileDialog } from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';
import { pdfWorkerClient } from '../workers/pdfWorkerClient.ts';

type InspectorTab = 'info' | 'search' | 'pages' | 'annotate';

export const ViewerView: React.FC = () => {
  const {
    activeDoc,
    currentPage,
    setCurrentPage,
    zoom,
    setZoom,
    selectedPages,
    togglePageSelection,
    clearSelectedPages,
    showThumbnails,
    setShowThumbnails,
    openLocalPdfDialog,
    loadSampleDocument,
    exportCurrentPdf,
    updateActivePdfBytes,
    openPdfBytes,
    runTask,
    canUse,
    setNav,
    showToast,
    isProcessing,
  } = usePdfKit();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasRendered, setCanvasRendered] = useState<boolean>(false);
  const [thumbnails, setThumbnails] = useState<Map<number, string>>(() => new Map());
  const [pageTexts, setPageTexts] = useState<Map<number, string>>(() => new Map());
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('info');

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract & reorder state
  const [extractRangeInput, setExtractRangeInput] = useState<string>('1');
  const [customOrderInput, setCustomOrderInput] = useState<string>('');

  // Annotation state
  const [noteText, setNoteText] = useState<string>('Reviewed locally in PDFKit');
  const [noteX, setNoteX] = useState<number>(56);
  const [noteY, setNoteY] = useState<number>(720);
  const [noteColor, setNoteColor] = useState<string>('#1d4ed8');
  const [noteSize, setNoteSize] = useState<number>(13);

  const [hlX, setHlX] = useState<number>(48);
  const [hlY, setHlY] = useState<number>(620);
  const [hlWidth, setHlWidth] = useState<number>(360);
  const [hlHeight, setHlHeight] = useState<number>(22);
  const [hlColor, setHlColor] = useState<string>('#fde047');

  const [pageNumPosition, setPageNumPosition] = useState<PageNumberPosition>('bottom-center');
  const [pageNumFormat, setPageNumFormat] = useState<string>('Page {n} of {total}');

  const [watermarkText, setWatermarkText] = useState<string>('CONFIDENTIAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.22);
  const [watermarkRotation, setWatermarkRotation] = useState<number>(40);

  // Sync default extract & order inputs when doc changes
  useEffect(() => {
    if (!activeDoc) return;
    const count = activeDoc.metadata.pageCount;
    setExtractRangeInput(selectedPages.length > 0 ? selectedPages.join(', ') : String(currentPage));
    setCustomOrderInput(Array.from({ length: count }, (_, i) => i + 1).join(', '));
  }, [activeDoc, currentPage, selectedPages]);

  // Render active page to canvas
  useEffect(() => {
    if (!activeDoc || !canvasRef.current) {
      setCanvasRendered(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await renderPdfPageToCanvas(
          activeDoc.bytes,
          currentPage,
          canvasRef.current!,
          zoom,
        );
        if (!cancelled) {
          setCanvasRendered(res.rendered);
        }
      } catch {
        if (!cancelled) setCanvasRendered(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDoc, currentPage, zoom]);

  // Render thumbnails + extract searchable text on document revision changes
  useEffect(() => {
    if (!activeDoc) {
      setThumbnails(new Map());
      setPageTexts(new Map());
      return;
    }
    let cancelled = false;
    void (async () => {
      const [thumbs, texts] = await Promise.all([
        renderPdfThumbnails(activeDoc.bytes).catch(() => new Map<number, string>()),
        extractPdfTextByPage(activeDoc.bytes, activeDoc.metadata.pageCount).catch(
          () => new Map<number, string>(),
        ),
      ]);
      if (!cancelled) {
        setThumbnails(thumbs);
        setPageTexts(texts);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDoc]);

  const searchMatches = useMemo(
    () => searchExtractedText(pageTexts, searchQuery),
    [pageTexts, searchQuery],
  );

  const currentPageMetric = useMemo(() => {
    if (!activeDoc) return null;
    return activeDoc.metadata.pages[currentPage - 1] ?? null;
  }, [activeDoc, currentPage]);

  if (!activeDoc) {
    return (
      <div className="workspace-scroll">
        <div className="pro-gate-card">
          <h2 className="pro-gate-title">No PDF Document Loaded</h2>
          <p className="muted-text" style={{ margin: 0 }}>
            Open a local PDF file from disk or load PDFKit&apos;s built-in sample PDF to start
            viewing, searching, rotating, and extracting pages offline.
          </p>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void openLocalPdfDialog()}
            >
              <FolderOpen size={15} />
              Open Local PDF
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => void loadSampleDocument(true)}
            >
              <FilePlus2 size={15} />
              Load Sample PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalPages = activeDoc.metadata.pageCount;

  const handleRotate = async (delta: RotationDelta) => {
    const targetPages = selectedPages.length > 0 ? selectedPages : [currentPage];
    const rotated = await runTask(
      `Rotating ${targetPages.length === 1 ? `page ${targetPages[0]}` : `${targetPages.length} pages`}...`,
      (onProgress) => pdfWorkerClient.rotatePdfPages(activeDoc.bytes, delta, targetPages, onProgress),
    );
    if (rotated) {
      await updateActivePdfBytes(rotated);
      showToast(
        `Rotated ${targetPages.length === 1 ? `page ${targetPages[0]}` : `${targetPages.length} pages`} by ${delta > 0 ? `+${delta}°` : `${delta}°`}`,
        'success',
      );
    }
  };

  const handleExtractPages = async (mode: 'export' | 'open') => {
    const selection = selectedPages.length > 0 ? selectedPages : extractRangeInput;
    const extracted = await runTask('Extracting selected pages...', (onProgress) =>
      pdfWorkerClient.extractPdfPages(activeDoc.bytes, selection, onProgress),
    );
    if (!extracted) return;

    const baseName = activeDoc.name.replace(/\.pdf$/i, '');
    const outName = `${baseName}-extracted.pdf`;
    if (mode === 'open') {
      await openPdfBytes(outName, extracted, null, true);
      showToast(`Opened extracted PDF (${outName})`, 'success');
    } else {
      const saved = await saveBinaryFileDialog(outName, extracted);
      if (saved.saved) {
        showToast(`Exported ${saved.fileName}`, 'success');
      }
    }
  };

  const handleMoveCurrentPage = async (direction: -1 | 1) => {
    if (!canUse('reorderPages')) {
      setNav('upgrade');
      return;
    }
    const targetIdx = currentPage - 1 + direction;
    if (targetIdx < 0 || targetIdx >= totalPages) return;
    const order = Array.from({ length: totalPages }, (_, i) => i + 1);
    const [moved] = order.splice(currentPage - 1, 1);
    order.splice(targetIdx, 0, moved);

    const updated = await runTask('Reordering pages...', (onProgress) =>
      pdfWorkerClient.reorderPdfPages(activeDoc.bytes, order, onProgress),
    );
    if (updated) {
      await updateActivePdfBytes(updated);
      setCurrentPage(targetIdx + 1);
      showToast(`Moved page to position ${targetIdx + 1}`, 'success');
    }
  };

  const handleApplyCustomOrder = async () => {
    if (!canUse('reorderPages')) {
      setNav('upgrade');
      return;
    }
    const parsed = customOrderInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n));
    const updated = await runTask('Applying custom page order...', (onProgress) =>
      pdfWorkerClient.reorderPdfPages(activeDoc.bytes, parsed, onProgress),
    );
    if (updated) {
      await updateActivePdfBytes(updated);
      setCurrentPage(1);
      showToast('Reordered pages successfully', 'success');
    }
  };

  const handleDeleteSelectedPages = async () => {
    if (!canUse('deletePages')) {
      setNav('upgrade');
      return;
    }
    const targets = selectedPages.length > 0 ? selectedPages : [currentPage];
    const updated = await runTask('Deleting selected pages...', (onProgress) =>
      pdfWorkerClient.deletePdfPages(activeDoc.bytes, targets, onProgress),
    );
    if (updated) {
      clearSelectedPages();
      await updateActivePdfBytes(updated);
      showToast(
        `Deleted ${targets.length} ${targets.length === 1 ? 'page' : 'pages'}`,
        'success',
      );
    }
  };

  const handleExportPageImage = async (format: 'png' | 'jpeg') => {
    if (!canUse('exportImages')) {
      setNav('upgrade');
      return;
    }
    const rendered = await runTask(`Rendering page ${currentPage} as ${format.toUpperCase()}...`, () =>
      exportPdfPageAsImage(activeDoc.bytes, currentPage, format, 2),
    );
    if (!rendered) return;
    const baseName = activeDoc.name.replace(/\.pdf$/i, '');
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const saved = await saveBinaryFileDialog(`${baseName}-page-${currentPage}.${ext}`, rendered.bytes, {
      name: format === 'jpeg' ? 'JPEG Image' : 'PNG Image',
      extensions: [ext],
      mimeType: rendered.mimeType,
    });
    if (saved.saved) {
      showToast(`Exported ${saved.fileName}`, 'success');
    }
  };

  const handleAddTextAnnotation = async () => {
    if (!canUse('textAnnotations')) {
      setNav('upgrade');
      return;
    }
    const updated = await runTask('Adding text annotation...', (onProgress) =>
      pdfWorkerClient.addTextAnnotations(
        activeDoc.bytes,
        [
          {
            pageNumber: currentPage,
            text: noteText,
            x: noteX,
            y: noteY,
            fontSize: noteSize,
            colorHex: noteColor,
          },
        ],
        onProgress,
      ),
    );
    if (updated) {
      await updateActivePdfBytes(updated);
      showToast(`Added text annotation on page ${currentPage}`, 'success');
    }
  };

  const handleAddHighlight = async () => {
    if (!canUse('highlightText')) {
      setNav('upgrade');
      return;
    }
    const updated = await runTask('Applying highlight overlay...', (onProgress) =>
      pdfWorkerClient.addHighlightOverlays(
        activeDoc.bytes,
        [
          {
            pageNumber: currentPage,
            x: hlX,
            y: hlY,
            width: hlWidth,
            height: hlHeight,
            colorHex: hlColor,
            opacity: 0.36,
          },
        ],
        onProgress,
      ),
    );
    if (updated) {
      await updateActivePdfBytes(updated);
      showToast(`Added highlight overlay on page ${currentPage}`, 'success');
    }
  };

  const handleAddPageNumbers = async () => {
    if (!canUse('pageNumbers')) {
      setNav('upgrade');
      return;
    }
    const updated = await runTask('Stamping page numbers...', (onProgress) =>
      pdfWorkerClient.addPageNumbers(
        activeDoc.bytes,
        {
          position: pageNumPosition,
          format: pageNumFormat,
          fontSize: 10,
        },
        onProgress,
      ),
    );
    if (updated) {
      await updateActivePdfBytes(updated);
      showToast('Stamped page numbers on all pages', 'success');
    }
  };

  const handleAddWatermark = async () => {
    if (!canUse('watermarks')) {
      setNav('upgrade');
      return;
    }
    const updated = await runTask('Applying watermark...', (onProgress) =>
      pdfWorkerClient.addWatermark(
        activeDoc.bytes,
        {
          text: watermarkText,
          opacity: watermarkOpacity,
          rotationDegrees: watermarkRotation,
        },
        onProgress,
      ),
    );
    if (updated) {
      await updateActivePdfBytes(updated);
      showToast(`Applied "${watermarkText}" watermark`, 'success');
    }
  };

  const currentPageText = pageTexts.get(currentPage) ?? '';

  return (
    <div className="viewer-root">
      {/* Top Toolbar */}
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className={`btn btn-sm ${showThumbnails ? 'btn-primary' : ''}`}
            onClick={() => setShowThumbnails(!showThumbnails)}
            title="Toggle thumbnail sidebar"
          >
            <PanelLeft size={14} />
            Thumbnails
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void openLocalPdfDialog()}
          >
            <FolderOpen size={14} />
            Open
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void exportCurrentPdf()}
          >
            <Download size={14} />
            Export PDF
          </button>
        </div>

        {/* Page Navigation */}
        <div className="toolbar-group">
          <button
            type="button"
            className="btn btn-icon btn-sm"
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span
            style={{ fontSize: 12.5, fontWeight: 600, minWidth: 96, textAlign: 'center' }}
            data-testid="viewer-page-indicator"
          >
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            aria-label="Next page"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            <ChevronRight size={15} />
          </button>

          <span className="toolbar-divider" />

          {/* Zoom */}
          <button
            type="button"
            className="btn btn-icon btn-sm"
            aria-label="Zoom out"
            onClick={() => setZoom(zoom - 0.15)}
          >
            <ZoomOut size={14} />
          </button>
          <span style={{ fontSize: 12, minWidth: 44, textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            aria-label="Zoom in"
            onClick={() => setZoom(zoom + 0.15)}
          >
            <ZoomIn size={14} />
          </button>
        </div>

        {/* Free Rotate Actions */}
        <div className="toolbar-group">
          <button
            type="button"
            className="btn btn-sm"
            disabled={isProcessing}
            onClick={() => void handleRotate(270)}
            title="Rotate page 90° counter-clockwise (270°)"
          >
            <RotateCcw size={14} />
            Rotate 270°
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={isProcessing}
            onClick={() => void handleRotate(90)}
            title="Rotate page 90° clockwise"
          >
            <RotateCw size={14} />
            Rotate 90°
          </button>
        </div>
      </div>

      {/* Main Viewer Body */}
      <div className="viewer-body">
        {showThumbnails && (
          <aside className="thumb-rail" aria-label="Page thumbnails">
            <div className="row-between" style={{ padding: '2px 2px 4px' }}>
              <span className="muted-text" style={{ fontWeight: 600 }}>
                Pages ({totalPages})
              </span>
              {selectedPages.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 5px', fontSize: 11 }}
                  onClick={clearSelectedPages}
                >
                  Clear ({selectedPages.length})
                </button>
              )}
            </div>

            {activeDoc.metadata.pages.map((p) => {
              const isCurrent = p.pageNumber === currentPage;
              const isSelected = selectedPages.includes(p.pageNumber);
              const thumbUrl = thumbnails.get(p.pageNumber);

              return (
                <div
                  key={p.pageNumber}
                  className={`thumb-card ${isCurrent ? 'active' : ''} ${isSelected ? 'selected' : ''}`}
                  onClick={() => setCurrentPage(p.pageNumber)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setCurrentPage(p.pageNumber);
                    }
                  }}
                >
                  <div className="thumb-preview">
                    {thumbUrl ? (
                      <img src={thumbUrl} alt={`Page ${p.pageNumber} thumbnail`} />
                    ) : (
                      <span>
                        Page {p.pageNumber}
                        {p.rotation ? ` (${p.rotation}°)` : ''}
                      </span>
                    )}
                  </div>
                  <div className="thumb-meta">
                    <label
                      className="checkbox-row"
                      style={{ fontSize: 11.5 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => togglePageSelection(p.pageNumber)}
                        aria-label={`Select page ${p.pageNumber}`}
                      />
                      Page {p.pageNumber}
                    </label>
                    {p.rotation !== 0 && (
                      <span className="badge badge-free" style={{ fontSize: 9.5 }}>
                        {p.rotation}°
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </aside>
        )}

        {/* Stage */}
        <div className="viewer-stage">
          <div className="page-canvas-frame">
            <canvas
              ref={canvasRef}
              style={{ display: canvasRendered ? 'block' : 'none' }}
              aria-label={`Rendered PDF page ${currentPage}`}
            />
            {(!canvasRendered || !isCanvasRenderingSupported()) && (
              <div className="page-fallback-sheet" data-testid="viewer-page-sheet">
                <div className="row-between">
                  <strong style={{ fontSize: 15 }}>{activeDoc.name}</strong>
                  <span style={{ fontSize: 12, color: '#475569' }}>
                    Page {currentPage} / {totalPages}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  {currentPageMetric
                    ? `${currentPageMetric.width} × ${currentPageMetric.height} pt · Rotation ${currentPageMetric.rotation}°`
                    : 'Standard PDF Page'}
                </div>
                <hr style={{ width: '100%', border: 'none', borderTop: '1px solid #e2e8f0' }} />
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: '#1e293b' }}>
                  {currentPageText ||
                    'PDF page loaded locally. Open in desktop or modern browser canvas for full high-DPI vector rendering.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Inspector Sidebar */}
        <aside className="viewer-inspector" aria-label="Document Inspector">
          <div className="inspector-tabs">
            <button
              type="button"
              className={`inspector-tab ${inspectorTab === 'info' ? 'active' : ''}`}
              onClick={() => setInspectorTab('info')}
            >
              Info
            </button>
            <button
              type="button"
              className={`inspector-tab ${inspectorTab === 'search' ? 'active' : ''}`}
              onClick={() => setInspectorTab('search')}
            >
              Search
            </button>
            <button
              type="button"
              className={`inspector-tab ${inspectorTab === 'pages' ? 'active' : ''}`}
              onClick={() => setInspectorTab('pages')}
            >
              Pages
            </button>
            <button
              type="button"
              className={`inspector-tab ${inspectorTab === 'annotate' ? 'active' : ''}`}
              onClick={() => setInspectorTab('annotate')}
            >
              Annotate
            </button>
          </div>

          <div className="inspector-content">
            {/* INFO TAB (FREE) */}
            {inspectorTab === 'info' && (
              <div className="stack-md" data-testid="viewer-info-panel">
                <div className="row-between">
                  <strong className="row-wrap">
                    <Info size={14} /> Document Info
                  </strong>
                  <span className="badge badge-free">FREE</span>
                </div>
                <div className="meta-table">
                  <div className="meta-row">
                    <span className="meta-key">File</span>
                    <span className="meta-val">{activeDoc.name}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Title</span>
                    <span className="meta-val">{activeDoc.metadata.title ?? '—'}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Author</span>
                    <span className="meta-val">{activeDoc.metadata.author ?? '—'}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Pages</span>
                    <span className="meta-val">{totalPages}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">File Size</span>
                    <span className="meta-val">{formatPdfBytes(activeDoc.metadata.byteSize)}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Current Page Size</span>
                    <span className="meta-val">
                      {currentPageMetric
                        ? `${currentPageMetric.width} × ${currentPageMetric.height} pt`
                        : '—'}
                    </span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Current Rotation</span>
                    <span className="meta-val" data-testid="current-page-rotation">
                      {currentPageMetric ? `${currentPageMetric.rotation}°` : '0°'}
                    </span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Creator</span>
                    <span className="meta-val">{activeDoc.metadata.creator ?? '—'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* SEARCH TAB (FREE) */}
            {inspectorTab === 'search' && (
              <div className="stack-md">
                <div className="row-between">
                  <strong className="row-wrap">
                    <Search size={14} /> Local Text Search
                  </strong>
                  <span className="badge badge-free">FREE</span>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pdf-search-input">
                    Find text across all {totalPages} pages
                  </label>
                  <input
                    id="pdf-search-input"
                    type="search"
                    className="input"
                    placeholder="e.g. invoice, section-2..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                {searchQuery.trim() ? (
                  searchMatches.length === 0 ? (
                    <p className="muted-text" style={{ margin: 0 }}>
                      No matches found for &ldquo;{searchQuery}&rdquo;.
                    </p>
                  ) : (
                    <div className="item-list">
                      {searchMatches.map((m) => (
                        <button
                          key={m.pageNumber}
                          type="button"
                          className="item-row"
                          style={{ cursor: 'pointer', textAlign: 'left', width: '100%' }}
                          onClick={() => setCurrentPage(m.pageNumber)}
                        >
                          <div className="item-row-info">
                            <div className="item-row-title">
                              Page {m.pageNumber} ({m.matchCount}{' '}
                              {m.matchCount === 1 ? 'match' : 'matches'})
                            </div>
                            <div className="item-row-sub" style={{ whiteSpace: 'normal' }}>
                              {m.snippet}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )
                ) : (
                  <p className="muted-text" style={{ margin: 0 }}>
                    Type any word or phrase to search locally across every page.
                  </p>
                )}
              </div>
            )}

            {/* PAGES TAB (FREE Extract + PRO Reorder / Delete / Export Image) */}
            {inspectorTab === 'pages' && (
              <div className="stack-md">
                {/* FREE Extract */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong className="row-wrap" style={{ fontSize: 13 }}>
                      <FileOutput size={14} /> Extract Pages
                    </strong>
                    <span className="badge badge-free">FREE</span>
                  </div>
                  <div className="field" style={{ marginBottom: 8 }}>
                    <label className="field-label" htmlFor="extract-range-input">
                      Page Range (or use checkboxes)
                    </label>
                    <input
                      id="extract-range-input"
                      type="text"
                      className="input"
                      value={selectedPages.length > 0 ? selectedPages.join(', ') : extractRangeInput}
                      onChange={(e) => {
                        clearSelectedPages();
                        setExtractRangeInput(e.target.value);
                      }}
                      placeholder="e.g. 1-2, 3"
                    />
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleExtractPages('export')}
                    >
                      Export Selected PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleExtractPages('open')}
                    >
                      Open Extracted
                    </button>
                  </div>
                </div>

                {/* PRO Reorder & Delete */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: 13 }}>Organize Pages</strong>
                    <span className={`badge ${canUse('reorderPages') ? 'badge-success' : 'badge-pro'}`}>
                      {!canUse('reorderPages') && <Lock size={9} />} PRO
                    </span>
                  </div>

                  <div className="stack-sm">
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={isProcessing || (canUse('reorderPages') && currentPage <= 1)}
                        onClick={() => void handleMoveCurrentPage(-1)}
                      >
                        <ArrowUp size={13} /> Move Page Up
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={isProcessing || (canUse('reorderPages') && currentPage >= totalPages)}
                        onClick={() => void handleMoveCurrentPage(1)}
                      >
                        <ArrowDown size={13} /> Move Page Down
                      </button>
                    </div>

                    <div className="field">
                      <label className="field-label" htmlFor="custom-order-input">
                        Custom Page Order (comma-separated)
                      </label>
                      <div className="row-wrap">
                        <input
                          id="custom-order-input"
                          type="text"
                          className="input"
                          style={{ flex: 1 }}
                          value={customOrderInput}
                          onChange={(e) => setCustomOrderInput(e.target.value)}
                          placeholder="3, 1, 2"
                        />
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={isProcessing}
                          onClick={() => void handleApplyCustomOrder()}
                        >
                          Apply
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={isProcessing || (canUse('deletePages') && totalPages <= 1)}
                      onClick={() => void handleDeleteSelectedPages()}
                    >
                      <Trash2 size={13} />
                      Delete {selectedPages.length > 0 ? `${selectedPages.length} Selected` : `Page ${currentPage}`}
                    </button>
                  </div>
                </div>

                {/* PRO Export Page as Image */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong className="row-wrap" style={{ fontSize: 13 }}>
                      <ImageIcon size={14} /> Export Page as Image
                    </strong>
                    <span className={`badge ${canUse('exportImages') ? 'badge-success' : 'badge-pro'}`}>
                      {!canUse('exportImages') && <Lock size={9} />} PRO
                    </span>
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleExportPageImage('png')}
                    >
                      Save Page {currentPage} PNG
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleExportPageImage('jpeg')}
                    >
                      Save Page {currentPage} JPEG
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ANNOTATE TAB (PRO) */}
            {inspectorTab === 'annotate' && (
              <div className="stack-md">
                {!canUse('textAnnotations') && (
                  <div className="notice-box">
                    <div className="row-between">
                      <strong>Pro Annotation Tools</strong>
                      <button
                        type="button"
                        className="btn btn-pro btn-sm"
                        onClick={() => setNav('upgrade')}
                      >
                        Unlock Pro
                      </button>
                    </div>
                    <p style={{ margin: '6px 0 0' }}>
                      Activate PDFKit Pro ($14.99 one-time) to apply text notes, highlight overlays,
                      page numbers, and watermarks.
                    </p>
                  </div>
                )}

                {/* Text Annotation */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong className="row-wrap" style={{ fontSize: 13 }}>
                      <Type size={14} /> Text Annotation
                    </strong>
                    <span className="badge badge-pro">PRO</span>
                  </div>
                  <div className="stack-sm">
                    <input
                      type="text"
                      className="input"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Annotation text"
                      aria-label="Annotation text"
                    />
                    <div className="row-wrap">
                      <input
                        type="number"
                        className="input"
                        style={{ width: 68 }}
                        value={noteX}
                        onChange={(e) => setNoteX(Number(e.target.value))}
                        aria-label="Annotation X"
                        title="X position (pt)"
                      />
                      <input
                        type="number"
                        className="input"
                        style={{ width: 68 }}
                        value={noteY}
                        onChange={(e) => setNoteY(Number(e.target.value))}
                        aria-label="Annotation Y"
                        title="Y position (pt)"
                      />
                      <input
                        type="number"
                        className="input"
                        style={{ width: 58 }}
                        value={noteSize}
                        min={8}
                        max={48}
                        onChange={(e) => setNoteSize(Number(e.target.value))}
                        aria-label="Annotation font size"
                        title="Font size"
                      />
                      <input
                        type="color"
                        value={noteColor}
                        onChange={(e) => setNoteColor(e.target.value)}
                        aria-label="Annotation color"
                        style={{ width: 32, height: 32, border: 'none', background: 'transparent' }}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleAddTextAnnotation()}
                    >
                      Add Text to Page {currentPage}
                    </button>
                  </div>
                </div>

                {/* Highlight Overlay */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong className="row-wrap" style={{ fontSize: 13 }}>
                      <Highlighter size={14} /> Highlight Overlay
                    </strong>
                    <span className="badge badge-pro">PRO</span>
                  </div>
                  <div className="stack-sm">
                    <div className="row-wrap">
                      <input
                        type="number"
                        className="input"
                        style={{ width: 62 }}
                        value={hlX}
                        onChange={(e) => setHlX(Number(e.target.value))}
                        aria-label="Highlight X"
                        title="X"
                      />
                      <input
                        type="number"
                        className="input"
                        style={{ width: 62 }}
                        value={hlY}
                        onChange={(e) => setHlY(Number(e.target.value))}
                        aria-label="Highlight Y"
                        title="Y"
                      />
                      <input
                        type="number"
                        className="input"
                        style={{ width: 62 }}
                        value={hlWidth}
                        onChange={(e) => setHlWidth(Number(e.target.value))}
                        aria-label="Highlight Width"
                        title="Width"
                      />
                      <input
                        type="number"
                        className="input"
                        style={{ width: 54 }}
                        value={hlHeight}
                        onChange={(e) => setHlHeight(Number(e.target.value))}
                        aria-label="Highlight Height"
                        title="Height"
                      />
                    </div>
                    <div className="row-between">
                      <label className="row-wrap" style={{ fontSize: 12 }}>
                        Color
                        <input
                          type="color"
                          value={hlColor}
                          onChange={(e) => setHlColor(e.target.value)}
                          style={{ width: 28, height: 26, border: 'none', background: 'transparent' }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={isProcessing}
                        onClick={() => void handleAddHighlight()}
                      >
                        Apply Highlight
                      </button>
                    </div>
                  </div>
                </div>

                {/* Page Numbers */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong className="row-wrap" style={{ fontSize: 13 }}>
                      <Hash size={14} /> Page Numbers
                    </strong>
                    <span className="badge badge-pro">PRO</span>
                  </div>
                  <div className="stack-sm">
                    <select
                      className="select"
                      value={pageNumPosition}
                      onChange={(e) => setPageNumPosition(e.target.value as PageNumberPosition)}
                      aria-label="Page number position"
                    >
                      <option value="bottom-center">Bottom Center</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-right">Top Right</option>
                    </select>
                    <input
                      type="text"
                      className="input"
                      value={pageNumFormat}
                      onChange={(e) => setPageNumFormat(e.target.value)}
                      aria-label="Page number format"
                    />
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleAddPageNumbers()}
                    >
                      Stamp All Pages
                    </button>
                  </div>
                </div>

                {/* Watermark */}
                <div className="card" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <strong className="row-wrap" style={{ fontSize: 13 }}>
                      <Stamp size={14} /> Watermark
                    </strong>
                    <span className="badge badge-pro">PRO</span>
                  </div>
                  <div className="stack-sm">
                    <input
                      type="text"
                      className="input"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="Watermark text"
                      aria-label="Watermark text"
                    />
                    <div className="row-between" style={{ fontSize: 12 }}>
                      <span>Opacity: {Math.round(watermarkOpacity * 100)}%</span>
                      <input
                        type="range"
                        min={0.08}
                        max={0.75}
                        step={0.02}
                        value={watermarkOpacity}
                        onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                        aria-label="Watermark opacity"
                      />
                    </div>
                    <div className="row-between" style={{ fontSize: 12 }}>
                      <span>Angle: {watermarkRotation}°</span>
                      <input
                        type="range"
                        min={0}
                        max={65}
                        step={5}
                        value={watermarkRotation}
                        onChange={(e) => setWatermarkRotation(Number(e.target.value))}
                        aria-label="Watermark angle"
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isProcessing}
                      onClick={() => void handleAddWatermark()}
                    >
                      Apply Watermark
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
