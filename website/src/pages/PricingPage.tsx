import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  KeyRound,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link } from '../router/RouterContext';
import { siteConfig, type SiteConfig } from '../config/siteConfig';

export interface PricingPageProps {
  readonly config?: SiteConfig;
}

const LICENSE_FAQS = [
  {
    q: 'How do I activate JSONDesk Pro after purchase?',
    a: 'Polar emails your unique license key immediately after checkout. Open JSONDesk on macOS, go to Settings → License, paste your key, and click Activate.',
  },
  {
    q: 'Is this a recurring subscription?',
    a: 'No. JSONDesk Pro is priced as a $9.99 one-time purchase (proposed launch price) with no recurring monthly or annual subscription fees.',
  },
  {
    q: 'Can I move my license to a new Mac?',
    a: 'Yes. You can deactivate your license inside JSONDesk Settings → License on your old Mac and reactivate it on your replacement Mac.',
  },
  {
    q: 'Who processes the payment?',
    a: 'Polar (polar.sh) acts as Merchant of Record, handling secure payment processing, VAT/sales tax compliance, invoices, and refunds.',
  },
];

export function PricingPage({ config = siteConfig }: PricingPageProps): React.ReactElement {
  const [showPendingModal, setShowPendingModal] = useState(false);

  const handleProPurchaseClick = () => {
    if (config.isCheckoutConfigured) {
      window.open(config.checkoutUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setShowPendingModal(true);
  };

  return (
    <>
      <section className="page-header">
        <div className="container">
          <span className="eyebrow">Transparent Pricing</span>
          <h1 className="page-title">Free forever for core JSON work. One-time Pro when you want more.</h1>
          <p className="page-lead">
            No subscriptions, no account creation required, and no per-seat surprises. Start with
            JSONDesk Free offline and unlock Pro whenever it makes sense for your workflow.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'stretch' }}>
            <article className="card-elevated" style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="card-title" style={{ fontSize: '1.35rem', margin: 0 }}>
                  JSONDesk Free
                </h2>
                <span className="badge badge-success">Offline Forever</span>
              </div>

              <div className="price-figure">
                <span className="price-amount">$0</span>
                <span className="price-term">forever · no account needed</span>
              </div>

              <p className="card-text" style={{ marginBottom: 22 }}>
                Everything you need to format, validate, and inspect JSON files locally on macOS.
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
                Download Free
              </Link>
            </article>

            <article
              className="card-elevated card-highlight"
              style={{ display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="card-title" style={{ fontSize: '1.35rem', margin: 0 }}>
                  JSONDesk Pro
                </h2>
                <span className="badge badge-accent">Proposed Launch Price</span>
              </div>

              <div className="price-figure">
                <span className="price-amount">$9.99</span>
                <span className="price-term">one-time purchase · Polar checkout</span>
              </div>

              <p className="card-text" style={{ marginBottom: 22 }}>
                Unlock advanced comparison and workspace workflows with a single one-time license
                key—no recurring billing.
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
                onClick={handleProPurchaseClick}
              >
                <KeyRound size={17} aria-hidden="true" />
                {config.isCheckoutConfigured
                  ? 'Buy Pro via Polar ($9.99)'
                  : 'Buy Pro ($9.99 one-time)'}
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
                  Live Polar checkout URL is pending final storefront activation.
                </p>
              )}
            </article>
          </div>

          <div className="callout callout-info" style={{ marginTop: 28 }}>
            <ShieldCheck
              size={22}
              style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: 2 }}
              aria-hidden="true"
            />
            <div>
              <h3 className="callout-title">Fair 14-day refund policy</h3>
              <p className="callout-body">
                If JSONDesk Pro does not fit your macOS workflow, request a refund within 14 days
                of purchase and we will process it promptly via Polar.{' '}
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
              Straightforward answers about Polar checkout, offline usage, and device activation.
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

      {showPendingModal && (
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
              <span className="badge badge-warning">Checkout Status</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPendingModal(false)}
                aria-label="Close checkout status dialog"
              >
                <X size={16} />
              </button>
            </div>

            <h2 id="polar-pending-title" className="card-title" style={{ fontSize: '1.3rem', marginTop: 14 }}>
              Polar Checkout Setup Pending
            </h2>

            <p className="card-text" style={{ marginBottom: 14 }}>
              Live Polar checkout is not connected on this deployment yet (
              <code>VITE_WEBSITE_CHECKOUT_URL</code> is not configured). We never simulate or fake a
              payment flow.
            </p>

            <p className="card-text" style={{ marginBottom: 22 }}>
              In the meantime, you can download and use <strong>JSONDesk Free</strong> offline
              today, or email Nufil Labs to be notified as soon as live Polar Pro checkout goes
              online.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a
                href={`mailto:${config.contactEmail}?subject=${encodeURIComponent('JSONDesk Pro Launch Notification')}`}
                className="btn btn-primary"
              >
                <Mail size={15} aria-hidden="true" />
                Email {config.contactEmail}
              </a>
              <Link
                to="/download"
                className="btn btn-secondary"
                onClick={() => setShowPendingModal(false)}
              >
                <Download size={15} aria-hidden="true" />
                Download Free Edition
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowPendingModal(false)}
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
