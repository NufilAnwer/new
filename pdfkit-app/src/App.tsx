import React, { useState } from 'react';
import { AlertCircle, Upload, X } from 'lucide-react';
import type { PdfKitEntitlementService } from '@jsondesk/licensing';
import { CompressView } from './components/CompressView.tsx';
import { ImagesToPdfView } from './components/ImagesToPdfView.tsx';
import { LibraryView } from './components/LibraryView.tsx';
import { MergeView } from './components/MergeView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { SplitView } from './components/SplitView.tsx';
import { UpgradeView } from './components/UpgradeView.tsx';
import { ViewerView } from './components/ViewerView.tsx';
import { WorkflowsView } from './components/WorkflowsView.tsx';
import { PdfKitProvider, usePdfKit, type PdfKitNav } from './state/PdfKitContext.tsx';

const PdfKitWorkspaceShell: React.FC = () => {
  const {
    nav,
    isProcessing,
    progressPercent,
    progressLabel,
    errorBanner,
    clearErrorBanner,
    toast,
    openPdfBytes,
    showToast,
  } = usePdfKit();

  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      if (!isDraggingFile) setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = Array.from(e.dataTransfer.files);
    const pdf = files.find(
      (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf',
    );
    if (!pdf) return;
    const buffer = await pdf.arrayBuffer();
    const ok = await openPdfBytes(pdf.name, new Uint8Array(buffer), null, true);
    if (ok) {
      showToast(`Opened ${pdf.name}`, 'success');
    }
  };

  const renderActiveView = () => {
    switch (nav) {
      case 'library':
        return <LibraryView />;
      case 'viewer':
        return <ViewerView />;
      case 'merge':
        return <MergeView />;
      case 'split':
        return <SplitView />;
      case 'compress':
        return <CompressView />;
      case 'images':
        return <ImagesToPdfView />;
      case 'workflows':
        return <WorkflowsView />;
      case 'settings':
        return <SettingsView />;
      case 'upgrade':
        return <UpgradeView />;
    }
  };

  return (
    <div
      className="pdfkit-shell"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={(e) => void handleDrop(e)}
    >
      <Sidebar />

      <main className="pdfkit-main">
        {isProcessing && (
          <div className="progress-strip" role="status" aria-live="polite">
            <span>{progressLabel || 'Processing PDF...'}</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <span>{progressPercent}%</span>
          </div>
        )}

        {errorBanner && (
          <div className="error-banner" role="alert">
            <div className="error-banner-left">
              <AlertCircle size={15} style={{ color: 'var(--danger)', flexShrink: 0 }} />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              aria-label="Dismiss error"
              onClick={clearErrorBanner}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {renderActiveView()}
      </main>

      {isDraggingFile && (
        <div className="pdfkit-drag-overlay">
          <div className="pdfkit-drag-card">
            <Upload size={32} style={{ color: 'var(--accent)' }} />
            <strong style={{ fontSize: 16 }}>Drop PDF to Open in PDFKit</strong>
            <span className="muted-text">100% local processing — never uploaded</span>
          </div>
        </div>
      )}

      {toast && (
        <div className={`pdfkit-toast ${toast.tone}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </div>
  );
};

export interface AppProps {
  entitlementService?: PdfKitEntitlementService;
  initialNav?: PdfKitNav;
}

export const App: React.FC<AppProps> = ({ entitlementService, initialNav }) => {
  return (
    <PdfKitProvider entitlementService={entitlementService} initialNav={initialNav}>
      <PdfKitWorkspaceShell />
    </PdfKitProvider>
  );
};

export default App;
