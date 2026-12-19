import React from 'react';
import {
  Clock,
  FilePlus2,
  FileText,
  FolderOpen,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatPdfBytes } from '@jsondesk/pdf-core';
import { usePdfKit } from '../state/PdfKitContext.tsx';

export const LibraryView: React.FC = () => {
  const {
    activeDoc,
    recentDocs,
    openLocalPdfDialog,
    loadSampleDocument,
    reopenRecentDoc,
    deleteRecentDoc,
    openPdfBytes,
    setNav,
    showToast,
  } = usePdfKit();

  const handleDropFiles = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const files = Array.from(event.dataTransfer.files);
    const pdf = files.find((f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf');
    if (!pdf) {
      showToast('Drop a valid .pdf document to open it.', 'error');
      return;
    }
    const buf = await pdf.arrayBuffer();
    const ok = await openPdfBytes(pdf.name, new Uint8Array(buf), null, true);
    if (ok) showToast(`Opened ${pdf.name}`, 'success');
  };

  return (
    <div className="workspace-scroll">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <FolderOpen size={22} />
            PDF Library
          </h1>
          <p className="workspace-subtitle">
            Open local PDFs directly from disk. Every operation runs 100% locally with zero cloud uploads.
          </p>
        </div>
        <div className="workspace-actions">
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

      <div className="stack-md">
        <div
          className="dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => void handleDropFiles(e)}
          data-testid="library-dropzone"
        >
          <Upload size={26} style={{ color: 'var(--accent)' }} />
          <div style={{ fontWeight: 600, fontSize: 15 }}>
            Drop a PDF anywhere here to open it immediately
          </div>
          <div className="muted-text">
            Supports local PDF viewing, text search, page rotation, range extraction, and Pro workflows.
          </div>
          <div className="row-wrap" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void openLocalPdfDialog()}
            >
              Browse Disk (Ctrl+O)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void loadSampleDocument(true)}
            >
              Load Sample PDF
            </button>
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <h2 className="card-title">
              Active Workspace Document
              <span className="badge badge-free">LOCAL</span>
            </h2>
            {activeDoc ? (
              <div className="stack-sm">
                <div className="item-row">
                  <div className="item-row-info">
                    <div className="item-row-title">{activeDoc.name}</div>
                    <div className="item-row-sub">
                      {activeDoc.metadata.pageCount}{' '}
                      {activeDoc.metadata.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {formatPdfBytes(activeDoc.metadata.byteSize)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setNav('viewer')}
                  >
                    <FileText size={14} />
                    Open Viewer
                  </button>
                </div>
                <div className="muted-text">
                  Title: {activeDoc.metadata.title ?? 'Untitled'} · Author:{' '}
                  {activeDoc.metadata.author ?? 'Unknown'}
                </div>
              </div>
            ) : (
              <p className="muted-text" style={{ margin: 0 }}>
                No document loaded yet. Open a local PDF or load the built-in sample PDF.
              </p>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">
              Privacy & Local Guarantee
              <ShieldCheck size={16} style={{ color: 'var(--success)' }} />
            </h2>
            <p className="muted-text" style={{ margin: 0 }}>
              PDFKit processes every document in local memory using open-source Apache-2.0 and MIT
              engines. Files are never uploaded to external servers, and encrypted PDFs are detected
              cleanly without bypassing security restrictions.
            </p>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">
            <span className="row-wrap">
              <Clock size={16} />
              Recent Documents ({recentDocs.length})
            </span>
          </h2>
          {recentDocs.length === 0 ? (
            <p className="muted-text" style={{ margin: 0 }}>
              Documents you open will appear here for quick access.
            </p>
          ) : (
            <div className="item-list">
              {recentDocs.map((doc) => (
                <div key={doc.id} className="item-row">
                  <div className="item-row-info">
                    <div className="item-row-title">{doc.name}</div>
                    <div className="item-row-sub">
                      {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {formatPdfBytes(doc.byteSize)}
                      {doc.filePath ? ` · ${doc.filePath}` : ''}
                    </div>
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => void reopenRecentDoc(doc)}
                    >
                      Reopen
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      aria-label={`Remove ${doc.name} from recent documents`}
                      onClick={() => void deleteRecentDoc(doc.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
