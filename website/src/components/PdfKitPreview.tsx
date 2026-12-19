import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Minimize2,
  Search,
  Stamp,
} from 'lucide-react';

type PdfPreviewTab = 'viewer' | 'merge' | 'compress' | 'watermark';
type MergeMode = 'merge' | 'split';
type CompressionPreset = 'balanced' | 'compact' | 'archive';
type WatermarkText = 'DRAFT — LOCAL COPY' | 'CONFIDENTIAL';
type PageNumberPosition = 'Bottom Center' | 'Bottom Right';

interface MockPdfPage {
  readonly number: number;
  readonly heading: string;
  readonly body: string;
  readonly keyword: string;
}

const MOCK_PAGES: readonly [MockPdfPage, MockPdfPage, MockPdfPage] = [
  {
    number: 1,
    heading: '1. Executive Summary — Offline Research Brief',
    body: 'All PDF parsing, search indexing, and page transforms execute locally on macOS without uploading files to external servers.',
    keyword: 'local',
  },
  {
    number: 2,
    heading: '2. Document Structure & Page Extraction',
    body: 'Rotate individual sheets, inspect document metadata, and extract selected page ranges into a clean standalone PDF.',
    keyword: 'extract',
  },
  {
    number: 3,
    heading: '3. Local Compression & Batch Export Pipeline',
    body: 'Optimize embedded images and stream objects offline while preserving sharp vector typography and selectable text.',
    keyword: 'compression',
  },
];

const MERGE_QUEUE = [
  { file: '01_cover_sheet.pdf', pages: '2 pages', size: '310 KB' },
  { file: '02_research_report.pdf', pages: '12 pages', size: '2.4 MB' },
  { file: '03_appendix_tables.pdf', pages: '4 pages', size: '640 KB' },
];

const COMPRESSION_PRESETS: Record<
  CompressionPreset,
  {
    readonly label: string;
    readonly targetDpi: string;
    readonly outputSize: string;
    readonly reductionPercent: number;
    readonly note: string;
  }
> = {
  balanced: {
    label: 'Balanced (Recommended)',
    targetDpi: '150 DPI',
    outputSize: '2.9 MB',
    reductionPercent: 65,
    note: 'Ideal for email attachments, course handouts, and client deliverables.',
  },
  compact: {
    label: 'Compact Web',
    targetDpi: '110 DPI',
    outputSize: '1.6 MB',
    reductionPercent: 81,
    note: 'Maximum local size reduction for strict upload portals while keeping text crisp.',
  },
  archive: {
    label: 'Archive High-Res',
    targetDpi: '300 DPI',
    outputSize: '5.8 MB',
    reductionPercent: 31,
    note: 'Lossless stream cleanup with print-ready image fidelity preserved.',
  },
};

export function PdfKitPreview(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<PdfPreviewTab>('viewer');
  const [pageIndex, setPageIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('local');
  const [zoomPercent, setZoomPercent] = useState<100 | 125>(100);
  const [mergeMode, setMergeMode] = useState<MergeMode>('merge');
  const [compressionPreset, setCompressionPreset] = useState<CompressionPreset>('balanced');
  const [watermarkText, setWatermarkText] = useState<WatermarkText>('DRAFT — LOCAL COPY');
  const [pageNumberPosition, setPageNumberPosition] = useState<PageNumberPosition>('Bottom Right');

  const currentPage = MOCK_PAGES[pageIndex] ?? MOCK_PAGES[0];
  const activePreset = COMPRESSION_PRESETS[compressionPreset];

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const hasSearchMatch =
    normalizedSearch.length > 0 &&
    `${currentPage.heading} ${currentPage.body}`.toLowerCase().includes(normalizedSearch);

  return (
    <div className="preview-shell" aria-label="Interactive PDFKit workspace preview">
      <div className="preview-titlebar">
        <div className="window-dots" aria-hidden="true">
          <span className="window-dot window-dot-red" />
          <span className="window-dot window-dot-yellow" />
          <span className="window-dot window-dot-green" />
        </div>

        <div className="preview-tabs" role="tablist" aria-label="PDFKit workspace views">
          <button
            type="button"
            role="tab"
            id="pdfkit-tab-viewer"
            aria-selected={activeTab === 'viewer'}
            aria-controls="pdfkit-panel-viewer"
            className={`preview-tab${activeTab === 'viewer' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('viewer')}
          >
            <Search size={14} aria-hidden="true" />
            Viewer &amp; Search
          </button>
          <button
            type="button"
            role="tab"
            id="pdfkit-tab-merge"
            aria-selected={activeTab === 'merge'}
            aria-controls="pdfkit-panel-merge"
            className={`preview-tab${activeTab === 'merge' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('merge')}
          >
            <Layers size={14} aria-hidden="true" />
            Merge &amp; Split
          </button>
          <button
            type="button"
            role="tab"
            id="pdfkit-tab-compress"
            aria-selected={activeTab === 'compress'}
            aria-controls="pdfkit-panel-compress"
            className={`preview-tab${activeTab === 'compress' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('compress')}
          >
            <Minimize2 size={14} aria-hidden="true" />
            Compress
          </button>
          <button
            type="button"
            role="tab"
            id="pdfkit-tab-watermark"
            aria-selected={activeTab === 'watermark'}
            aria-controls="pdfkit-panel-watermark"
            className={`preview-tab${activeTab === 'watermark' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('watermark')}
          >
            <Stamp size={14} aria-hidden="true" />
            Watermark &amp; Page Numbers
          </button>
        </div>

        <div className="preview-status">
          <CheckCircle2 size={14} aria-hidden="true" />
          PDF 1.7 · Local
        </div>
      </div>

      <div className="preview-body">
        <aside className="preview-sidebar" aria-label="Local PDF workspace files">
          <div>
            <div className="preview-sidebar-label">Local PDF Files</div>
            <div className="preview-file-list" style={{ marginTop: 8 }}>
              <div className="preview-file-item preview-file-item-active">
                <span>research_brief.pdf</span>
                <span>2.4 MB</span>
              </div>
              <div className="preview-file-item">
                <span>lecture_notes.pdf</span>
                <span>1.8 MB</span>
              </div>
              <div className="preview-file-item">
                <span>client_proposal.pdf</span>
                <span>840 KB</span>
              </div>
            </div>
          </div>

          <div>
            <div className="preview-sidebar-label">Document Info</div>
            <div
              style={{
                marginTop: 8,
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontFamily: 'var(--font-mono)',
              }}
            >
              <span>Pages: 12</span>
              <span>Engine: MIT / Apache-2.0</span>
              <span>Mode: Offline</span>
            </div>
          </div>
        </aside>

        {activeTab === 'viewer' && (
          <div
            id="pdfkit-panel-viewer"
            role="tabpanel"
            aria-labelledby="pdfkit-tab-viewer"
            className="preview-pane"
            data-testid="pdfkit-preview-viewer"
          >
            <div className="preview-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label htmlFor="pdfkit-preview-search" className="sr-only">
                  Search PDF text
                </label>
                <input
                  id="pdfkit-preview-search"
                  type="search"
                  className="form-input"
                  style={{ maxWidth: 210, padding: '6px 10px', fontSize: '0.82rem' }}
                  placeholder="Search document text..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setZoomPercent((prev) => (prev === 100 ? 125 : 100))}
                >
                  Zoom: {zoomPercent}%
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPageIndex((prev) => Math.max(0, prev - 1))}
                  disabled={pageIndex === 0}
                  aria-label="Previous preview page"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                </button>
                <span className="badge">
                  Page {currentPage.number} of {MOCK_PAGES.length}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPageIndex((prev) => Math.min(MOCK_PAGES.length - 1, prev + 1))}
                  disabled={pageIndex === MOCK_PAGES.length - 1}
                  aria-label="Next preview page"
                >
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="pdf-page-sheet">
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <span className="badge badge-accent">
                    <FileText size={12} aria-hidden="true" />
                    research_brief.pdf
                  </span>
                  <span className={`badge ${hasSearchMatch ? 'badge-success' : ''}`}>
                    {normalizedSearch.length === 0
                      ? 'Ready to search'
                      : hasSearchMatch
                        ? `Match found: "${searchQuery.trim()}"`
                        : 'No match on this page'}
                  </span>
                </div>
                <h3 className="pdf-page-heading">{currentPage.heading}</h3>
                <p className="pdf-page-paragraph">
                  {currentPage.body}{' '}
                  {hasSearchMatch && (
                    <span className="pdf-search-hit">{searchQuery.trim()}</span>
                  )}
                </p>
              </div>
              <div className="pdf-page-footer">
                <span>A4 · Portrait · 0° rotation</span>
                <span>
                  Page {currentPage.number} / {MOCK_PAGES.length} · {zoomPercent}%
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'merge' && (
          <div
            id="pdfkit-panel-merge"
            role="tabpanel"
            aria-labelledby="pdfkit-tab-merge"
            className="preview-pane"
            data-testid="pdfkit-preview-merge"
          >
            <div className="preview-toolbar">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${mergeMode === 'merge' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setMergeMode('merge')}
                >
                  Merge Queue (3 files)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mergeMode === 'split' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setMergeMode('split')}
                >
                  Split Page Ranges
                </button>
              </div>
              <span className="badge badge-accent">Pro Workflow · Local</span>
            </div>

            {mergeMode === 'merge' ? (
              <div className="pdf-queue-list">
                {MERGE_QUEUE.map((item, idx) => (
                  <div key={item.file} className="pdf-queue-row">
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                      {idx + 1}. {item.file}
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                      {item.pages} · {item.size}
                    </span>
                  </div>
                ))}
                <div className="pdf-queue-row" style={{ borderColor: 'var(--accent-primary)' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    Combined Output: Q4_Packet_Merged.pdf
                  </span>
                  <span className="badge badge-success">18 pages · 3.35 MB</span>
                </div>
              </div>
            ) : (
              <div className="pdf-queue-list">
                <div className="pdf-queue-row">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>Range A: Pages 1–4</span>
                  <span className="badge">executive_summary.pdf (4 pages)</span>
                </div>
                <div className="pdf-queue-row">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>Range B: Pages 5–10</span>
                  <span className="badge">methodology_and_data.pdf (6 pages)</span>
                </div>
                <div className="pdf-queue-row">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>Range C: Pages 11–12</span>
                  <span className="badge">references_appendix.pdf (2 pages)</span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'compress' && (
          <div
            id="pdfkit-panel-compress"
            role="tabpanel"
            aria-labelledby="pdfkit-tab-compress"
            className="preview-pane"
            data-testid="pdfkit-preview-compress"
          >
            <div className="preview-toolbar">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['balanced', 'compact', 'archive'] as const).map((presetKey) => (
                  <button
                    key={presetKey}
                    type="button"
                    className={`btn btn-sm ${
                      compressionPreset === presetKey ? 'btn-primary' : 'btn-secondary'
                    }`}
                    onClick={() => setCompressionPreset(presetKey)}
                  >
                    {presetKey === 'balanced'
                      ? 'Balanced'
                      : presetKey === 'compact'
                        ? 'Compact'
                        : 'Archive High-Res'}
                  </button>
                ))}
              </div>
              <span className="badge badge-success">
                -{activePreset.reductionPercent}% estimated
              </span>
            </div>

            <div className="pdf-page-sheet">
              <div>
                <h3 className="pdf-page-heading">{activePreset.label}</h3>
                <p className="pdf-page-paragraph" style={{ marginBottom: 14 }}>
                  {activePreset.note}
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    fontFamily: 'var(--font-mono)',
                    marginBottom: 8,
                  }}
                >
                  <span>Input: 8.4 MB</span>
                  <span style={{ color: 'var(--accent-secondary)', fontWeight: 600 }}>
                    Estimated Output: {activePreset.outputSize} ({activePreset.targetDpi})
                  </span>
                </div>

                <div className="pdf-meter-track" aria-hidden="true">
                  <div
                    className="pdf-meter-fill"
                    style={{ width: `${100 - activePreset.reductionPercent}%` }}
                  />
                </div>
              </div>

              <div className="pdf-page-footer">
                <span>Vector fonts &amp; bookmarks preserved</span>
                <span>100% local processing · Zero cloud upload</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'watermark' && (
          <div
            id="pdfkit-panel-watermark"
            role="tabpanel"
            aria-labelledby="pdfkit-tab-watermark"
            className="preview-pane"
            data-testid="pdfkit-preview-watermark"
          >
            <div className="preview-toolbar">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    watermarkText === 'DRAFT — LOCAL COPY' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setWatermarkText('DRAFT — LOCAL COPY')}
                >
                  Draft Stamp
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    watermarkText === 'CONFIDENTIAL' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setWatermarkText('CONFIDENTIAL')}
                >
                  Confidential
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setPageNumberPosition((prev) =>
                      prev === 'Bottom Right' ? 'Bottom Center' : 'Bottom Right'
                    )
                  }
                >
                  Page #: {pageNumberPosition}
                </button>
              </div>
              <span className="badge badge-accent">Live Stamp Preview</span>
            </div>

            <div className="pdf-page-sheet">
              <div className="pdf-watermark-stamp" aria-hidden="true">
                {watermarkText}
              </div>
              <div>
                <h3 className="pdf-page-heading">Client Proposal — Statement of Work</h3>
                <p className="pdf-page-paragraph">
                  Apply diagonal text watermarks, opacity controls, and consistent page numbering
                  across multi-page deliverables before exporting a clean local PDF.
                </p>
              </div>
              <div
                className="pdf-page-footer"
                style={{
                  justifyContent:
                    pageNumberPosition === 'Bottom Center' ? 'center' : 'space-between',
                }}
              >
                {pageNumberPosition === 'Bottom Right' && (
                  <span>Watermark: {watermarkText}</span>
                )}
                <span>Page 3 of 12</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
