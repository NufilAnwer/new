import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Layers,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link } from '../router/RouterContext';
import { siteConfig, type SiteConfig } from '../config/siteConfig';

export interface PricingPageProps {
  readonly config?: SiteConfig;
}

type PricingFilter = 'both' | 'jsondesk' | 'pdfkit';
type PendingAppModal = 'jsondesk' | 'pdfkit' | null;

const LICENSE_FAQS = [
  {
    q: 'How do I activate JSONDesk Pro or PDFKit Pro after purchase?',
    a: 'Polar emails your unique license key immediately after checkout. Open the app on macOS, go to Settings → License, paste your key, and click Activate.',
  },
  {
    q: 'Is either Pro license a recurring subscription?',
    a: 'No. JSONDesk Pro ($9.99 one-time) and PDFKit Pro ($14.99 one-time) are both one-time purchases (proposed launch prices) with zero monthly or annual subscription fees.',
  },
  {
    q: 'Can I move my license to a new Mac?',
    a: 'Yes. You can deactivate your license inside Settings → License on your old Mac and reactivate it on your replacement Mac.',
  },
  {
    q: 'Who processes the payment?',
    a: 'Polar (polar.sh) acts as Merchant of Record, handling secure payment processing, VAT/sales tax compliance, invoices, and 14-day refunds.',
  },
];

export function PricingPage({ config = siteConfig }: PricingPageProps): React.ReactElement {
  const [selectedView, setSelectedView] = useState<PricingFilter>('both');
  const [pendingModalApp, setPendingModalApp] = useState<PendingAppModal>(null);

  const handleJsonDeskPurchase = () => {
    if (config.isCheckoutConfigured) {
      window.open(config.checkoutUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setPendingModalApp('jsondesk');
  };

  const handlePdfKitPurchase = () => {
    if (config.isPdfKitCheckoutConfigured) {
      window.open(config.pdfkitCheckoutUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setPendingModalApp('pdfkit');
  };

  const showJsonDesk = selectedView === 'both' || selectedView === 'jsondesk';
  const showPdfKit = selectedView === 'both' || selectedView === 'pdfkit';

  const pendingAppName = pendingModalApp === 'pdfkit' ? 'PDFKit Pro' : 'JSONDesk Pro';
  const pendingFreeEditionName = pendingModalApp === 'pdfkit' ? 'PDFKit Free' : 'JSONDesk Free';
  const pendingEnvVar =
    pendingModalApp === 'pdfkit' ? 'VITE_PDFKIT_CHECKOUT_URL' : 'VITE_WEBSITE_CHECKOUT_URL';

  return (
    <>
      <section className="page-header">
        <div className="container">
          <span className="eyebrow">Transparent Pricing</span>
          <h1 className="page-title">
            Free forever for core work. One-time Pro when you want more.
          </h1>
          <p className="page-lead">
            No subscriptions, no account creation required, and no per-seat surprises. Start free
            offline with JSONDesk or PDFKit and unlock Pro with a single one-time Polar license.
          </p>

          <div style={{ marginTop: 24 }}>
            <div
              className="app-switcher"
              role="tablist"
              aria-label="Filter pricing by Nufil Labs app"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedView === 'both'}
                className={`app-switcher-btn${
                  selectedView === 'both' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedView('both')}
              >
                <Layers size={15} aria-hidden="true" />
                Both Apps
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedView === 'jsondesk'}
                className={`app-switcher-btn${
                  selectedView === 'jsondesk' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedView('jsondesk')}
              >
                <Code2 size={15} aria-hidden="true" />
                JSONDesk ($9.99)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedView === 'pdfkit'}
                className={`app-switcher-btn${
                  selectedView === 'pdfkit' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedView('pdfkit')}
              >
                <FileText size={15} aria-hidden="true" />
                PDFKit ($14.99)
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
          {showJsonDesk && (
            <div data-testid="pricing-jsondesk">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginBottom: 20,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}>
                    <Code2 size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.45rem', letterSpacing: '-0.02em' }}>
                      JSONDesk
                    </h2>
                    <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      Local-first JSON Editor, Validator, Tree Viewer &amp; Structural Compare
                    </span>
                  </div>
                </div>
                <Link to="/product" className="inline-link" style={{ fontSize: '0.9rem' }}>
                  Explore JSONDesk
                </Link>
              </div>

              <div className="grid-2" style={{ alignItems: 'stretch' }}>
                <article
                  className="card-elevated"
                  style={{ display: 'flex', flexDirection: 'column' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h3 className="card-title" style={{ fontSize: '1.3rem', margin: 0 }}>
                      JSONDesk Free
                    </h3>
                    <span className="badge badge-success">Offline Forever</span>
                  </div>

                  <div className="price-figure">
                    <span className="price-amount">$0</span>
                    <span className="price-term">forever · no account needed</span>
                  </div>

                  <p className="card-text" style={{ marginBottom: 22 }}>
                    Everything you need to format, validate, and inspect JSON files locally on
                    macOS.
                  </p>

                  <ul className="check-list" style={{ marginBottom: 28, flex: 1 }}>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Pretty-print, minify, and deterministic key sorting
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Strict RFC 8259 syntax validation with exact line &amp; column errors
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Interactive Tree Viewer with search and JSONPath copy
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      100% offline execution—zero network requests
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Native macOS Apple Silicon &amp; Intel installers
                    </li>
                  </ul>

                  <Link to="/download" className="btn btn-secondary btn-lg btn-full">
                    <Download size={17} aria-hidden="true" />
                    Download JSONDesk Free
                  </Link>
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
                    }}
                  >
                    <h3 className="card-title" style={{ fontSize: '1.3rem', margin: 0 }}>
                      JSONDesk Pro
                    </h3>
                    <span className="badge badge-accent">Proposed Launch Price</span>
                  </div>

                  <div className="price-figure">
                    <span className="price-amount">$9.99</span>
                    <span className="price-term">one-time purchase · Polar checkout</span>
                  </div>

                  <p className="card-text" style={{ marginBottom: 22 }}>
                    Unlock advanced comparison and workspace workflows with a single one-time
                    license key—no recurring billing.
                  </p>

                  <ul className="check-list" style={{ marginBottom: 28, flex: 1 }}>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Everything in JSONDesk Free
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Unlimited side-by-side Structural JSON Compare
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Unlimited named local workspaces &amp; saved tab sets
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      License key activation &amp; device transfer via Polar
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      14-day fair refund guarantee through Polar Merchant of Record
                    </li>
                  </ul>

                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-full"
                    onClick={handleJsonDeskPurchase}
                  >
                    <KeyRound size={17} aria-hidden="true" />
                    {config.isCheckoutConfigured
                      ? 'Buy JSONDesk Pro via Polar ($9.99)'
                      : 'Buy JSONDesk Pro ($9.99 one-time)'}
                    {config.isCheckoutConfigured && <ExternalLink size={15} aria-hidden="true" />}
                  </button>

                  {!config.isCheckoutConfigured && (
                    <p
                      style={{
                        margin: '12px 0 0',
                        fontSize: '0.82rem',
                        color: 'var(--accent-warning)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <AlertCircle size={14} aria-hidden="true" />
                      Live Polar checkout URL for JSONDesk Pro is pending storefront activation.
                    </p>
                  )}
                </article>
              </div>
            </div>
          )}

          {showPdfKit && (
            <div data-testid="pricing-pdfkit">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginBottom: 20,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}>
                    <FileText size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.45rem', letterSpacing: '-0.02em' }}>
                      PDFKit
                    </h2>
                    <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      Local-first PDF Viewer, Organizer, Editor, Compressor &amp; Batch Studio
                    </span>
                  </div>
                </div>
                <Link to="/pdfkit" className="inline-link" style={{ fontSize: '0.9rem' }}>
                  Explore PDFKit
                </Link>
              </div>

              <div className="grid-2" style={{ alignItems: 'stretch' }}>
                <article
                  className="card-elevated"
                  style={{ display: 'flex', flexDirection: 'column' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h3 className="card-title" style={{ fontSize: '1.3rem', margin: 0 }}>
                      PDFKit Free
                    </h3>
                    <span className="badge badge-success">8 Core Tools Free</span>
                  </div>

                  <div className="price-figure">
                    <span className="price-amount">$0</span>
                    <span className="price-term">forever · no account needed</span>
                  </div>

                  <p className="card-text" style={{ marginBottom: 22 }}>
                    Fast, offline PDF reading, searching, rotating, and page extraction on macOS
                    with zero watermarks or uploads.
                  </p>

                  <ul className="check-list" style={{ marginBottom: 28, flex: 1 }}>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Open, View &amp; smooth Page Navigation
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Full-document Search Text strictly offline
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Rotate pages, Extract pages &amp; Export Selected Pages
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Inspect Document Info &amp; metadata locally
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Commercial-safe MIT / Apache-2.0 engine · Zero cloud uploads
                    </li>
                  </ul>

                  <Link to="/download" className="btn btn-secondary btn-lg btn-full">
                    <Download size={17} aria-hidden="true" />
                    Download PDFKit Free
                  </Link>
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
                    }}
                  >
                    <h3 className="card-title" style={{ fontSize: '1.3rem', margin: 0 }}>
                      PDFKit Pro
                    </h3>
                    <span className="badge badge-accent">Proposed Launch Price</span>
                  </div>

                  <div className="price-figure">
                    <span className="price-amount">$14.99</span>
                    <span className="price-term">one-time purchase · Polar checkout</span>
                  </div>

                  <p className="card-text" style={{ marginBottom: 22 }}>
                    Unlock all 13 advanced PDF organization, compression, annotation, watermarking,
                    and batch workflow features—one-time purchase, zero subscription.
                  </p>

                  <ul className="check-list" style={{ marginBottom: 28, flex: 1 }}>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Everything in PDFKit Free (all 8 core tools)
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Merge, Split, Reorder &amp; Delete pages locally
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Compress PDFs, Images-to-PDF &amp; Export Pages as Images
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Text Annotations, Highlight Overlays, Page Numbers &amp; Watermarks
                    </li>
                    <li>
                      <Check size={16} className="check-icon" aria-hidden="true" />
                      Batch Processing &amp; Saved Workflows + 14-day Polar refund guarantee
                    </li>
                  </ul>

                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-full"
                    onClick={handlePdfKitPurchase}
                  >
                    <KeyRound size={17} aria-hidden="true" />
                    {config.isPdfKitCheckoutConfigured
                      ? 'Buy PDFKit Pro via Polar ($14.99)'
                      : 'Buy PDFKit Pro ($14.99 one-time)'}
                    {config.isPdfKitCheckoutConfigured && (
                      <ExternalLink size={15} aria-hidden="true" />
                    )}
                  </button>

                  {!config.isPdfKitCheckoutConfigured && (
                    <p
                      style={{
                        margin: '12px 0 0',
                        fontSize: '0.82rem',
                        color: 'var(--accent-warning)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <AlertCircle size={14} aria-hidden="true" />
                      Live Polar checkout URL for PDFKit Pro is pending storefront activation.
                    </p>
                  )}
                </article>
              </div>
            </div>
          )}

          <div className="callout callout-info">
            <ShieldCheck
              size={22}
              style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: 2 }}
              aria-hidden="true"
            />
            <div>
              <h3 className="callout-title">Fair 14-day refund policy</h3>
              <p className="callout-body">
                If JSONDesk Pro or PDFKit Pro does not fit your macOS workflow, request a refund
                within 14 days of purchase and we will process it promptly via Polar.{' '}
                <Link to="/refund" className="inline-link">
                  Read Refund Policy
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">License Key Activation FAQ</h2>
            <p className="section-desc">
              Straightforward answers about Polar checkout, offline usage, and device activation for
              JSONDesk and PDFKit.
            </p>
          </div>

          <div className="grid-2">
            {LICENSE_FAQS.map((item) => (
              <article key={item.q} className="card">
                <h3 className="card-title">{item.q}</h3>
                <p className="card-text">{item.a}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {pendingModalApp !== null && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="polar-pending-title"
        >
          <div className="modal-panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <span className="badge badge-warning">Checkout Status · {pendingAppName}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPendingModalApp(null)}
                aria-label="Close checkout status dialog"
              >
                <X size={16} />
              </button>
            </div>

            <h2
              id="polar-pending-title"
              className="card-title"
              style={{ fontSize: '1.3rem', marginTop: 14 }}
            >
              Polar Checkout Setup Pending
            </h2>

            <p className="card-text" style={{ marginBottom: 14 }}>
              Live Polar checkout for <strong>{pendingAppName}</strong> is not connected on this
              deployment yet (<code>{pendingEnvVar}</code> is not configured). We never simulate or
              fake a payment flow.
            </p>

            <p className="card-text" style={{ marginBottom: 22 }}>
              In the meantime, you can download and use <strong>{pendingFreeEditionName}</strong>{' '}
              offline today, or email Nufil Labs to be notified as soon as live Polar Pro checkout
              goes online.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a
                href={`mailto:${config.contactEmail}?subject=${encodeURIComponent(
                  `${pendingAppName} Launch Notification`
                )}`}
                className="btn btn-primary"
              >
                <Mail size={15} aria-hidden="true" />
                Email {config.contactEmail}
              </a>
              <Link
                to="/download"
                className="btn btn-secondary"
                onClick={() => setPendingModalApp(null)}
              >
                <Download size={15} aria-hidden="true" />
                Download Free Edition
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPendingModalApp(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
