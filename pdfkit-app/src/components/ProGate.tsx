import React from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { PDFKIT_FEATURE_LABELS, type PdfKitFeatureKey } from '@jsondesk/licensing';
import { usePdfKit } from '../state/PdfKitContext.tsx';

export interface ProGateProps {
  feature: PdfKitFeatureKey;
  title?: string;
  description?: string;
}

export const ProGate: React.FC<ProGateProps> = ({ feature, title, description }) => {
  const { setNav } = usePdfKit();
  const meta = PDFKIT_FEATURE_LABELS[feature];

  return (
    <div className="workspace-scroll">
      <div className="pro-gate-card" data-testid={`pro-gate-${feature}`}>
        <div className="row-wrap">
          <span className="badge badge-pro">
            <Lock size={11} />
            PDFKit Pro Feature
          </span>
        </div>
        <h2 className="pro-gate-title">{title ?? meta.name}</h2>
        <p className="muted-text" style={{ margin: 0 }}>
          {description ?? meta.description}
        </p>
        <p className="muted-text" style={{ margin: 0 }}>
          Unlock all 13 PDFKit Pro tools — including Merge, Split, Compress, Images to PDF,
          Annotations, Watermarks, Page Numbers, Batch Processing, and Saved Workflows — for a
          one-time $14.99 license with zero subscriptions.
        </p>
        <div className="row-wrap" style={{ marginTop: 4 }}>
          <button
            type="button"
            className="btn btn-pro"
            onClick={() => setNav('upgrade')}
          >
            <Sparkles size={14} />
            Unlock PDFKit Pro ($14.99)
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setNav('viewer')}
          >
            Back to Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
