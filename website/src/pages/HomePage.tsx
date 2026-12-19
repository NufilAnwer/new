import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Code2,
  Cpu,
  Download,
  FileText,
  GitCompare,
  Lock,
  Network,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Link } from '../router/RouterContext';
import { PdfKitPreview } from '../components/PdfKitPreview';
import { ProductPreview } from '../components/ProductPreview';
import { siteConfig } from '../config/siteConfig';

type HeroAppTab = 'jsondesk' | 'pdfkit';

const PILLARS = [
  {
    icon: Code2,
    title: 'Format & Validate Instantly',
    description:
      'Pretty-print, minify, sort keys alphabetically, and surface exact line-and-column RFC 8259 diagnostics as you work.',
  },
  {
    icon: Network,
    title: 'Interactive Tree Inspection',
    description:
      'Expand, collapse, search nested keys and values, inspect node types, and copy canonical JSONPath expressions in one click.',
  },
  {
    icon: GitCompare,
    title: 'Structural JSON Compare',
    description:
      'Compare two JSON documents semantically—highlight added, removed, and modified paths without getting tripped up by whitespace.',
  },
  {
    icon: Lock,
    title: '100% Local-First Privacy',
    description:
      'Every paste, file open, tree search, diff, and PDF edit runs locally on your Mac. No accounts, no uploads, and no document telemetry.',
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Pretty-print, minify & key sorting (JSONDesk)',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Strict JSON validation & Interactive Tree Viewer (JSONDesk)',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Structural side-by-side JSON Compare & saved workspaces (JSONDesk)',
    free: 'Preview / Single',
    pro: '$9.99 one-time',
  },
  {
    feature: 'Open, View, Search, Rotate, Extract & Export Selected Pages (PDFKit)',
    free: 'Included (8 tools)',
    pro: 'Included',
  },
  {
    feature: 'Merge, Split, Compress, Annotate, Watermark & Batch PDFs (PDFKit)',
    free: 'Upgrade optional',
    pro: '$14.99 one-time',
  },
  {
    feature: 'Offline-first local processing with zero cloud uploads',
    free: 'Included',
    pro: 'Included',
  },
];

export function HomePage(): React.ReactElement {
  const [selectedApp, setSelectedApp] = useState<HeroAppTab>('jsondesk');

  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="hero-center">
            <div style={{ marginBottom: 20 }}>
              <div
                className="app-switcher"
                role="tablist"
                aria-label="Nufil Labs desktop applications"
              >
                <button
                  type="button"
                  role="tab"
                  id="hero-app-tab-jsondesk"
                  aria-selected={selectedApp === 'jsondesk'}
                  aria-controls="hero-app-panel-jsondesk"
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
                  id="hero-app-tab-pdfkit"
                  aria-selected={selectedApp === 'pdfkit'}
                  aria-controls="hero-app-panel-pdfkit"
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

            {selectedApp === 'jsondesk' ? (
              <div
                id="hero-app-panel-jsondesk"
                role="tabpanel"
                aria-labelledby="hero-app-tab-jsondesk"
              >
                <span className="eyebrow">
                  <Cpu size={14} aria-hidden="true" />
                  Native macOS Desktop App · JSONDesk v{siteConfig.appVersion}
                </span>

                <h1 className="hero-title">Your JSON workflow, beautifully simplified.</h1>

                <p className="hero-subtitle">
                  Format, validate, inspect, and compare JSON files in one fast, local-first desktop
                  application.
                </p>

                <div className="hero-cta-row">
                  <Link to="/download" className="btn btn-primary btn-lg">
                    <Download size={18} aria-hidden="true" />
                    Download for macOS
                  </Link>
                  <Link to="/pricing" className="btn btn-secondary btn-lg">
                    View Pricing
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>

                <div className="hero-meta-row">
                  <span className="hero-meta-item">
                    <ShieldCheck size={15} aria-hidden="true" />
                    Works 100% offline
                  </span>
                  <span className="hero-meta-item">
                    <Zap size={15} aria-hidden="true" />
                    Built with Tauri 2 for Apple Silicon &amp; Intel
                  </span>
                  <span className="hero-meta-item">
                    <Check size={15} aria-hidden="true" />
                    Free forever · Optional $9.99 one-time Pro
                  </span>
                </div>
              </div>
            ) : (
              <div
                id="hero-app-panel-pdfkit"
                role="tabpanel"
                aria-labelledby="hero-app-tab-pdfkit"
              >
                <span className="eyebrow">
                  <Cpu size={14} aria-hidden="true" />
                  Native macOS Desktop App · PDFKit v{siteConfig.pdfkitVersion}
                </span>

                <h1 className="hero-title">
                  Everything you need to organize, edit, and manage PDFs in one fast desktop
                  application.
                </h1>

                <p className="hero-subtitle">
                  Built for students, developers, researchers, office workers, and freelancers who
                  want private, offline PDF viewing, merging, splitting, compression, annotations,
                  and batch workflows without cloud uploads.
                </p>

                <div className="hero-cta-row">
                  <Link to="/pdfkit" className="btn btn-primary btn-lg">
                    Explore PDFKit
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link to="/download" className="btn btn-secondary btn-lg">
                    <Download size={18} aria-hidden="true" />
                    Download for macOS
                  </Link>
                  <Link to="/pricing" className="btn btn-ghost btn-lg">
                    View Pricing ($14.99 Pro)
                  </Link>
                </div>

                <div className="hero-meta-row">
                  <span className="hero-meta-item">
                    <ShieldCheck size={15} aria-hidden="true" />
                    Zero cloud uploads · MIT / Apache-2.0 engine
                  </span>
                  <span className="hero-meta-item">
                    <FileText size={15} aria-hidden="true" />
                    8 Free core tools · 13 Pro tools
                  </span>
                  <span className="hero-meta-item">
                    <Check size={15} aria-hidden="true" />
                    Free forever · Optional $14.99 one-time Pro
                  </span>
                </div>
              </div>
            )}
          </div>

          {selectedApp === 'jsondesk' ? <ProductPreview /> : <PdfKitPreview />}
        </div>
      </section>

      <section className="section section-border" data-testid="two-apps-section">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-accent">Two Nufil Labs Desktop Apps</span>
            <h2 className="section-title">Two focused macOS apps. One local-first philosophy.</h2>
            <p className="section-desc">
              Both JSONDesk and PDFKit run natively on Apple Silicon and Intel Macs with zero cloud
              uploads, generous free editions, and honest one-time Pro licenses via Polar.
            </p>
          </div>

          <div className="grid-2" style={{ alignItems: 'stretch' }}>
            <article className="card-elevated" style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}>
                    <Code2 size={20} aria-hidden="true" />
                  </div>
                  <h3 className="card-title" style={{ margin: 0, fontSize: '1.3rem' }}>
                    JSONDesk
                  </h3>
                </div>
                <span className="badge badge-accent">Free $0 / Pro $9.99 one-time</span>
              </div>

              <p className="card-text" style={{ marginBottom: 18 }}>
                Format, validate, inspect, and structurally compare JSON payloads offline—built for
                developers who refuse to paste sensitive data into browser tabs.
              </p>

              <ul className="check-list" style={{ marginBottom: 24, flex: 1 }}>
                <li>
                  <Check size={16} className="check-icon" aria-hidden="true" />
                  Pretty-print, minify, recursive key sort &amp; RFC 8259 diagnostics
                </li>
                <li>
                  <Check size={16} className="check-icon" aria-hidden="true" />
                  Interactive Tree Viewer with search and one-click JSONPath copy
                </li>
                <li>
                  <Check size={16} className="check-icon" aria-hidden="true" />
                  Pro: Unlimited structural side-by-side JSON Compare &amp; saved workspaces
                </li>
              </ul>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to="/product" className="btn btn-primary">
                  Explore JSONDesk
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link to="/download" className="btn btn-secondary">
                  <Download size={15} aria-hidden="true" />
                  Download
                </Link>
              </div>
            </article>

            <article
              className="card-elevated card-highlight"
              style={{ display: 'flex', flexDirection: 'column' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}>
                    <FileText size={20} aria-hidden="true" />
                  </div>
                  <h3 className="card-title" style={{ margin: 0, fontSize: '1.3rem' }}>
                    PDFKit
                  </h3>
                </div>
                <span className="badge badge-accent">Free $0 / Pro $14.99 one-time</span>
              </div>

              <p className="card-text" style={{ marginBottom: 18 }}>
                Organize, view, search, merge, split, compress, annotate, watermark, and batch
                process PDFs locally on macOS—ideal for students, developers, researchers, office
                workers, and freelancers.
              </p>

              <ul className="check-list" style={{ marginBottom: 24, flex: 1 }}>
                <li>
                  <Check size={16} className="check-icon" aria-hidden="true" />
                  8 Free tools: Open, View, Search, Rotate, Extract, Export Selected, Info &amp;
                  Navigation
                </li>
                <li>
                  <Check size={16} className="check-icon" aria-hidden="true" />
                  13 Pro tools: Merge, Split, Reorder, Delete, Compress, Images-to-PDF, Annotations,
                  Watermarks &amp; Batch
                </li>
                <li>
                  <Check size={16} className="check-icon" aria-hidden="true" />
                  Commercial-safe MIT / Apache-2.0 engine · Never uploads files
                </li>
              </ul>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to="/pdfkit" className="btn btn-primary">
                  Explore PDFKit
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link to="/download" className="btn btn-secondary">
                  <Download size={15} aria-hidden="true" />
                  Download
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-accent">Designed for Daily Local Work</span>
            <h2 className="section-title">Everything you need for JSON, without a browser tab.</h2>
            <p className="section-desc">
              Stop pasting API responses, configs, or confidential documents into unknown web tools.
              Nufil Labs builds fast, focused native desktop workspaces.
            </p>
          </div>

          <div className="grid-2">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="card">
                  <div className="card-icon">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <h3 className="card-title">{item.title}</h3>
                  <p className="card-text">{item.description}</p>
                </article>
              );
            })}
          </div>

          <div style={{ marginTop: 28 }}>
            <Link to="/features" className="btn btn-secondary">
              Explore all features for both apps
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge">Simple Licensing</span>
            <h2 className="section-title">Free forever. Upgrade once if you want Pro.</h2>
            <p className="section-desc">
              No recurring SaaS subscription, no login wall, and no cloud lock-in. Use JSONDesk
              Free or PDFKit Free offline indefinitely, or unlock Pro workflows with a single
              one-time Polar purchase.
            </p>
          </div>

          <div className="comparison-table-wrap">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th scope="col">Capability</th>
                  <th scope="col">Free ($0)</th>
                  <th scope="col">Pro (One-time)</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td>{row.feature}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{row.free}</td>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 24 }}>
            <Link to="/pricing" className="btn btn-primary">
              Compare Free &amp; Pro
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/download" className="btn btn-secondary">
              <Download size={16} aria-hidden="true" />
              Download Free Editions
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="callout callout-success">
            <ShieldCheck
              size={24}
              style={{ color: 'var(--accent-secondary)', flexShrink: 0, marginTop: 2 }}
              aria-hidden="true"
            />
            <div>
              <h2 className="callout-title">
                Privacy Guarantee: Your JSON and PDF files never leave your Mac.
              </h2>
              <p className="callout-body">
                Both JSONDesk Free and PDFKit Free require zero network connections. Every file you
                open, paste, validate, inspect, compare, merge, compress, or annotate stays strictly
                inside local memory and local disk. If you activate a Pro license key, only your
                license key and a non-sensitive device label are verified with Polar—never your
                files or clipboard.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 14 }}>
                <Link to="/privacy" className="inline-link">
                  Read Privacy Policy
                </Link>
                <Link to="/product" className="inline-link">
                  See JSONDesk architecture
                </Link>
                <Link to="/pdfkit" className="inline-link">
                  Explore PDFKit
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
