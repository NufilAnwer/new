import React from 'react';
import {
  ArrowRight,
  Check,
  Cpu,
  Download,
  FileText,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { PdfKitPreview } from '../components/PdfKitPreview';
import { siteConfig } from '../config/siteConfig';
import { Link } from '../router/RouterContext';

const AUDIENCES = [
  {
    group: 'Students',
    detail: 'Combine lecture slides, search dense textbooks, extract study chapters, and highlight key passages offline.',
  },
  {
    group: 'Developers',
    detail: 'Inspect specs, compress build artifacts or manuals, and run repeatable local batch PDF workflows.',
  },
  {
    group: 'Researchers',
    detail: 'Annotate papers, extract figures or selected pages, and organize citations without uploading drafts.',
  },
  {
    group: 'Office Workers & Freelancers',
    detail: 'Merge client packets, stamp page numbers and watermarks, and shrink large contracts for email.',
  },
];

const PDFKIT_FREE_FEATURES = [
  {
    name: 'Open',
    description: 'Open local PDF documents directly from disk with instant startup and zero cloud sync.',
  },
  {
    name: 'View',
    description: 'Crisp native macOS page rendering with smooth zoom and fit-to-width reading controls.',
  },
  {
    name: 'Search Text',
    description: 'Find words and phrases rapidly across multi-page documents strictly on your device.',
  },
  {
    name: 'Rotate',
    description: 'Rotate individual pages or full documents in 90° increments to fix scanned layouts.',
  },
  {
    name: 'Extract',
    description: 'Pull specific pages or page ranges out of large PDFs without altering the original file.',
  },
  {
    name: 'Export Selected Pages',
    description: 'Save only the pages you selected into a clean, standalone PDF document.',
  },
  {
    name: 'Document Info',
    description: 'Inspect page count, PDF version, page dimensions, title, author, and metadata locally.',
  },
  {
    name: 'Page Navigation',
    description: 'Jump directly to any page via thumbnails, page-number shortcuts, or keyboard navigation.',
  },
] as const;

const PDFKIT_PRO_FEATURES = [
  {
    name: 'Merge',
    description: 'Combine multiple PDF documents into a single cleanly ordered file.',
  },
  {
    name: 'Split',
    description: 'Split a PDF into separate documents by custom page ranges or fixed page intervals.',
  },
  {
    name: 'Reorder',
    description: 'Rearrange page sequences visually before saving an updated document.',
  },
  {
    name: 'Delete',
    description: 'Remove blank, duplicate, or confidential pages permanently from exported copies.',
  },
  {
    name: 'Compress',
    description: 'Reduce file sizes locally with Balanced, Compact, or Archive presets.',
  },
  {
    name: 'Images-to-PDF',
    description: 'Convert PNG, JPEG, and scanned images into a unified multi-page PDF.',
  },
  {
    name: 'Export Pages as Images',
    description: 'Render selected PDF pages out to crisp PNG or JPEG image files.',
  },
  {
    name: 'Text Annotations',
    description: 'Add clean local text notes and margin callouts directly onto PDF pages.',
  },
  {
    name: 'Highlight Overlays',
    description: 'Emphasize key paragraphs, clauses, and study references with translucent highlights.',
  },
  {
    name: 'Page Numbers',
    description: 'Stamp consistent page numbers with custom placement and numbering formats.',
  },
  {
    name: 'Watermarks',
    description: 'Apply diagonal or centered text watermarks such as DRAFT or CONFIDENTIAL.',
  },
  {
    name: 'Batch Processing',
    description: 'Run compression, watermarking, numbering, or exports across multiple PDFs at once.',
  },
  {
    name: 'Saved Workflows',
    description: 'Save multi-step PDF recipes locally and re-run repeatable document tasks in one click.',
  },
] as const;

export function PdfKitPage(): React.ReactElement {
  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="hero-center">
            <span className="eyebrow">
              <Cpu size={14} aria-hidden="true" />
              Native macOS Desktop App · PDFKit v{siteConfig.pdfkitVersion}
            </span>

            <h1 className="hero-title">
              Everything you need to organize, edit, and manage PDFs in one fast desktop
              application.
            </h1>

            <p className="hero-subtitle">
              Built for students, developers, researchers, office workers, and freelancers who want
              private, offline PDF workflows without browser uploads or recurring subscriptions.
            </p>

            <div className="hero-cta-row">
              <Link to="/download" className="btn btn-primary btn-lg">
                <Download size={18} aria-hidden="true" />
                Download PDFKit for macOS
              </Link>
              <Link to="/pricing" className="btn btn-secondary btn-lg">
                <KeyRound size={16} aria-hidden="true" />
                View Pricing ($0 Free / $14.99 Pro)
              </Link>
            </div>

            <div className="hero-meta-row">
              <span className="hero-meta-item">
                <ShieldCheck size={15} aria-hidden="true" />
                Zero cloud uploads · 100% local
              </span>
              <span className="hero-meta-item">
                <FileText size={15} aria-hidden="true" />
                8 Free core tools · 13 Pro tools
              </span>
              <span className="hero-meta-item">
                <Check size={15} aria-hidden="true" />
                Commercial-safe MIT / Apache-2.0 engine
              </span>
            </div>
          </div>

          <PdfKitPreview />
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-accent">
              <Users size={13} aria-hidden="true" />
              Built for Real Document Work
            </span>
            <h2 className="section-title">Fast, focused PDF tools for everyday workflows.</h2>
            <p className="section-desc">
              Whether you are preparing a thesis packet, shrinking an invoice PDF, or merging
              technical docs, PDFKit keeps your files on your Mac and out of third-party web tools.
            </p>
          </div>

          <div className="grid-2">
            {AUDIENCES.map((item) => (
              <article key={item.group} className="card">
                <h3 className="card-title">{item.group}</h3>
                <p className="card-text">{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-success">PDFKit Free · $0 Forever</span>
            <h2 className="section-title">8 Free Core PDF Features Included Out of the Box</h2>
            <p className="section-desc">
              Use PDFKit Free offline indefinitely with no login wall, no watermarks on free
              exports, and no file-size paywalls for core reading and extraction.
            </p>
          </div>

          <div className="feature-pill-grid" data-testid="pdfkit-free-features">
            {PDFKIT_FREE_FEATURES.map((feature, index) => (
              <article key={feature.name} className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    {index + 1}. {feature.name}
                  </h3>
                  <span className="badge badge-success">Free</span>
                </div>
                <p className="card-text">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-accent">
              <Sparkles size={13} aria-hidden="true" />
              PDFKit Pro · $14.99 One-Time
            </span>
            <h2 className="section-title">13 Pro Features for Editing, Compression &amp; Automation</h2>
            <p className="section-desc">
              Unlock all 13 advanced PDF manipulation, annotation, and batch automation tools with a
              single one-time license via Polar—no monthly subscription.
            </p>
          </div>

          <div className="feature-pill-grid" data-testid="pdfkit-pro-features">
            {PDFKIT_PRO_FEATURES.map((feature, index) => (
              <article key={feature.name} className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    {index + 1}. {feature.name}
                  </h3>
                  <span className="badge badge-accent">Pro</span>
                </div>
                <p className="card-text">{feature.description}</p>
              </article>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
            <Link to="/pricing" className="btn btn-primary">
              Compare Free &amp; Pro ($14.99 one-time)
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/download" className="btn btn-secondary">
              <Download size={16} aria-hidden="true" />
              Download PDFKit for macOS
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="callout callout-success">
            <Lock
              size={24}
              style={{ color: 'var(--accent-secondary)', flexShrink: 0, marginTop: 2 }}
              aria-hidden="true"
            />
            <div>
              <h2 className="callout-title">
                Local-First Privacy &amp; Commercial-Safe Architecture
              </h2>
              <p className="callout-body">
                Every PDF you open, search, rotate, merge, compress, annotate, or watermark stays
                strictly on your Mac with <strong>zero cloud uploads</strong>. PDFKit respects
                document security and <strong>never bypasses PDF encryption or password protection
                without authorization</strong>. Built on a commercial-safe{' '}
                <strong>MIT / Apache-2.0</strong> PDF engine stack so individuals and teams can use
                it confidently offline.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 14 }}>
                <Link to="/privacy" className="inline-link">
                  Read Privacy Policy
                </Link>
                <Link to="/features" className="inline-link">
                  Compare all JSONDesk &amp; PDFKit features
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
