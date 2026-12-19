import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Download,
  FileImage,
  FileText,
  FolderOpen,
  GitCompare,
  Layers,
  Lock,
  Network,
  Repeat,
  Search,
  SlidersHorizontal,
  Stamp,
  type LucideIcon,
} from 'lucide-react';
import { Link } from '../router/RouterContext';

type FeaturesAppTab = 'jsondesk' | 'pdfkit';

interface FeatureDetail {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly badge: string;
  readonly title: string;
  readonly summary: string;
  readonly capabilities: readonly string[];
}

const JSONDESK_FEATURES: readonly FeatureDetail[] = [
  {
    id: 'editor',
    icon: Code2,
    badge: 'Core Editor',
    title: 'Clean JSON Editor',
    summary:
      'A distraction-free monospace editor tailored specifically for structured JSON documents, clipboard snippets, and API responses.',
    capabilities: [
      'One-click pretty-print with configurable 2-space, 4-space, or tab indentation',
      'Compact minify mode for payloads, headers, and environment variables',
      'Deterministic recursive key sorting (A–Z) for clean Git diffs',
      'Live document statistics: byte size, line count, key count, and maximum depth',
    ],
  },
  {
    id: 'validator',
    icon: CheckCircle2,
    badge: 'Diagnostics',
    title: 'Strict RFC 8259 Validator',
    summary:
      'Catch trailing commas, unescaped strings, duplicate structure issues, and malformed syntax immediately with pinpoint locations.',
    capabilities: [
      'Real-time validation status banner showing valid/invalid state at a glance',
      'Exact line and column coordinates with human-readable error descriptions',
      'Jump straight to syntax error locations inside large payloads',
      'Runs completely locally with zero external API round-trips',
    ],
  },
  {
    id: 'tree-viewer',
    icon: Network,
    badge: 'Inspection',
    title: 'Interactive Tree Viewer',
    summary:
      'Turn deeply nested JSON payloads into an expandable, searchable hierarchy with clear type badges and instant path extraction.',
    capabilities: [
      'Expand all, collapse all, or toggle individual object and array branches',
      'Real-time search filtering across keys and primitive values',
      'Clear color-coded data type indicators (string, number, boolean, null, array, object)',
      'One-click copy for canonical JSONPath expressions and raw node values',
    ],
  },
  {
    id: 'compare',
    icon: GitCompare,
    badge: 'Pro Workflow',
    title: 'Structural JSON Compare',
    summary:
      'Compare two JSON files by meaning rather than noisy text lines. Quickly isolate real payload changes between staging and production.',
    capabilities: [
      'Detects added, removed, and modified keys across nested objects and arrays',
      'Ignores inconsequential whitespace and optional key-ordering noise',
      'Side-by-side summary counters for changed, added, and removed paths',
      'Load left and right panes directly from disk, clipboard, or active tabs',
    ],
  },
  {
    id: 'workspaces',
    icon: FolderOpen,
    badge: 'Organization',
    title: 'Local Workspaces & Multi-Tab State',
    summary:
      'Keep related configuration files, webhook payloads, and test fixtures organized locally without mixing unrelated projects.',
    capabilities: [
      'Switch rapidly between multiple open JSON tabs inside one window',
      'Persist named local workspaces directly on your Mac',
      'Restore recent local files cleanly without uploading metadata anywhere',
      'Keyboard-friendly workflow for fast tab and view switching',
    ],
  },
  {
    id: 'settings',
    icon: SlidersHorizontal,
    badge: 'Customization',
    title: 'Thoughtful Settings & Appearance',
    summary:
      'Tailor JSONDesk to match your terminal and IDE preferences, including theme, typography sizing, and default formatting rules.',
    capabilities: [
      'Dark mode and Light mode support designed for long inspection sessions',
      'Adjustable editor font size, word wrap, and indentation defaults',
      'Built-in License panel for activating or deactivating a Pro key on your Mac',
      'All settings saved locally with instant persistence',
    ],
  },
  {
    id: 'privacy',
    icon: Lock,
    badge: 'Security & Trust',
    title: 'Verifiable Local-First Privacy',
    summary:
      'Privacy is architectural, not just a marketing promise. JSONDesk is engineered so your JSON content never touches a remote server.',
    capabilities: [
      'Zero document uploads, zero keystroke logging, and zero usage telemetry',
      'Free edition operates with zero network requests',
      'Optional Pro activation talks directly to Polar Customer Portal API with only your license key and device label',
      'SHA-256 checksums published alongside every macOS DMG release',
    ],
  },
];

const PDFKIT_FEATURES: readonly FeatureDetail[] = [
  {
    id: 'pdf-viewer',
    icon: Search,
    badge: 'Free Core (4 of 8)',
    title: 'Open, View, Search Text & Page Navigation',
    summary:
      'Fast, distraction-free local PDF reading engineered for research papers, textbooks, manuals, and client contracts.',
    capabilities: [
      'Open local PDF documents directly from disk with zero cloud sync',
      'Smooth native macOS viewing with crisp zoom and fit modes',
      'Fast full-document text search running strictly offline',
      'Thumbnail sidebar and jump-to-page navigation for large documents',
    ],
  },
  {
    id: 'pdf-extract',
    icon: FileText,
    badge: 'Free Core (4 of 8)',
    title: 'Rotate, Extract, Export Selected Pages & Document Info',
    summary:
      'Fix page orientation, pull out only the pages you need, and inspect metadata without paying for a subscription.',
    capabilities: [
      'Rotate single pages or entire documents cleanly in 90° increments',
      'Extract specific page ranges while leaving the original PDF untouched',
      'Export selected pages into a clean standalone PDF with zero watermarks',
      'Inspect Document Info: page count, PDF version, dimensions, and metadata',
    ],
  },
  {
    id: 'pdf-organize',
    icon: Layers,
    badge: 'Pro Workflow',
    title: 'Merge, Split, Reorder & Delete Pages',
    summary:
      'Assemble clean packets and clean up messy scans visually on your Mac in seconds.',
    capabilities: [
      'Merge multiple PDFs into a single ordered document',
      'Split large PDFs by custom page ranges or fixed page intervals',
      'Reorder pages visually before exporting your final document',
      'Delete blank, duplicate, or unwanted pages cleanly',
    ],
  },
  {
    id: 'pdf-compress-images',
    icon: FileImage,
    badge: 'Pro Workflow',
    title: 'Compress, Images-to-PDF & Export Pages as Images',
    summary:
      'Shrink oversized deliverables for email and move effortlessly between image formats and PDF documents.',
    capabilities: [
      'Compress PDFs locally using Balanced, Compact, or Archive High-Res presets',
      'Convert PNG and JPEG images into structured multi-page PDF files (Images-to-PDF)',
      'Export selected PDF pages as crisp PNG or JPEG images',
      'Preserves sharp typography and document structure offline',
    ],
  },
  {
    id: 'pdf-annotate-stamp',
    icon: Stamp,
    badge: 'Pro Workflow',
    title: 'Text Annotations, Highlight Overlays, Page Numbers & Watermarks',
    summary:
      'Mark up papers, review contracts, and finalize distribution copies without ever leaving your desktop.',
    capabilities: [
      'Add clean text annotations directly onto PDF pages',
      'Apply translucent highlight overlays to key clauses and study passages',
      'Stamp customizable page numbers with consistent placement and formatting',
      'Add text watermarks (such as DRAFT or CONFIDENTIAL) with opacity controls',
    ],
  },
  {
    id: 'pdf-batch',
    icon: Repeat,
    badge: 'Pro Workflow',
    title: 'Batch Processing & Saved Workflows',
    summary:
      'Automate repetitive document preparation across folders with reusable local presets.',
    capabilities: [
      'Run compression, watermarking, page numbering, or image export across multiple PDFs at once',
      'Save multi-step PDF recipes as reusable Saved Workflows on your Mac',
      'Consistent deterministic output naming without overwriting source files',
      'One-time $14.99 Pro license via Polar unlocks all 13 Pro PDF tools',
    ],
  },
  {
    id: 'pdf-privacy',
    icon: Lock,
    badge: 'Security & Trust',
    title: 'Local-First Privacy & Commercial-Safe Engine',
    summary:
      'Your contracts, theses, tax forms, and internal manuals stay strictly on your Mac.',
    capabilities: [
      'Zero cloud uploads—every PDF operation executes locally on macOS',
      'Respects document security and never bypasses PDF encryption without authorization',
      'Built on a commercial-safe MIT / Apache-2.0 open-source PDF engine stack',
      'SHA-256 checksums published alongside every macOS DMG release',
    ],
  },
];

export function FeaturesPage(): React.ReactElement {
  const [selectedApp, setSelectedApp] = useState<FeaturesAppTab>('jsondesk');

  const activeFeatures = selectedApp === 'jsondesk' ? JSONDESK_FEATURES : PDFKIT_FEATURES;

  return (
    <>
      <section className="page-header">
        <div className="container">
          <div style={{ marginBottom: 18 }}>
            <div
              className="app-switcher"
              role="tablist"
              aria-label="Select Nufil Labs app features"
            >
              <button
                type="button"
                role="tab"
                id="features-tab-jsondesk"
                aria-selected={selectedApp === 'jsondesk'}
                aria-controls="features-panel"
                className={`app-switcher-btn${
                  selectedApp === 'jsondesk' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedApp('jsondesk')}
              >
                <Code2 size={15} aria-hidden="true" />
                JSONDesk
                <span className="app-switcher-price">$9.99 Pro</span>
              </button>
              <button
                type="button"
                role="tab"
                id="features-tab-pdfkit"
                aria-selected={selectedApp === 'pdfkit'}
                aria-controls="features-panel"
                className={`app-switcher-btn${
                  selectedApp === 'pdfkit' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedApp('pdfkit')}
              >
                <FileText size={15} aria-hidden="true" />
                PDFKit
                <span className="app-switcher-price">$14.99 Pro</span>
              </button>
            </div>
          </div>

          <span className="eyebrow">
            {selectedApp === 'jsondesk' ? 'JSONDesk Capabilities' : 'PDFKit Capabilities'}
          </span>
          <h1 className="page-title">
            {selectedApp === 'jsondesk'
              ? 'Focused tools for every stage of JSON work.'
              : 'Complete local-first PDF tools for every workflow.'}
          </h1>
          <p className="page-lead">
            {selectedApp === 'jsondesk'
              ? 'Explore how JSONDesk handles editing, validation, tree exploration, structural comparison, workspaces, settings, and local-first privacy.'
              : 'Inspect all 8 Free core PDF tools and 13 Pro editing, compression, annotation, watermarking, and batch automation features in PDFKit.'}
          </p>
        </div>
      </section>

      <section className="section">
        <div
          id="features-panel"
          role="tabpanel"
          aria-labelledby={
            selectedApp === 'jsondesk' ? 'features-tab-jsondesk' : 'features-tab-pdfkit'
          }
          className="container"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {activeFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.id} id={feature.id} className="card-elevated">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      marginBottom: 14,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="card-icon" style={{ marginBottom: 0 }}>
                        <Icon size={20} aria-hidden="true" />
                      </div>
                      <h2 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>
                        {feature.title}
                      </h2>
                    </div>
                    <span className="badge badge-accent">{feature.badge}</span>
                  </div>

                  <p className="card-text" style={{ marginBottom: 18, maxWidth: 780 }}>
                    {feature.summary}
                  </p>

                  <ul className="check-list">
                    {feature.capabilities.map((cap) => (
                      <li key={cap}>
                        <CheckCircle2 size={16} className="check-icon" aria-hidden="true" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          <div
            className="card"
            style={{
              marginTop: 40,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 18,
            }}
          >
            <div>
              <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
                {selectedApp === 'jsondesk'
                  ? 'Ready to try JSONDesk locally on your Mac?'
                  : 'Ready to organize and edit PDFs offline with PDFKit?'}
              </h2>
              <p className="card-text">
                Download the Free edition today or compare Free vs one-time Pro licensing.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link to="/download" className="btn btn-primary">
                <Download size={16} aria-hidden="true" />
                Download for macOS
              </Link>
              <Link to="/pricing" className="btn btn-secondary">
                View Pricing
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                to={selectedApp === 'jsondesk' ? '/product' : '/pdfkit'}
                className="btn btn-ghost"
              >
                {selectedApp === 'jsondesk' ? 'JSONDesk Overview' : 'PDFKit Overview'}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
