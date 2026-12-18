import React from 'react';
import { Mail, ShieldCheck } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { Link } from '../router/RouterContext';

export function RefundPage(): React.ReactElement {
  return (
    <>
      <section className="page-header">
        <div className="container-narrow">
          <span className="eyebrow">Legal · Refunds</span>
          <h1 className="page-title">Refund Policy</h1>
          <p className="page-lead">
            Effective Date: December 19, 2026 · Fair 14-day refund guarantee processed through Polar
            Merchant of Record.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-narrow prose">
          <div className="callout callout-success">
            <ShieldCheck
              size={22}
              style={{ color: 'var(--accent-secondary)', flexShrink: 0, marginTop: 2 }}
              aria-hidden="true"
            />
            <div>
              <h2 className="callout-title" style={{ marginBottom: 4 }}>
                14-Day Fair Refund Window
              </h2>
              <p className="callout-body">
                If JSONDesk Pro does not meet your needs, contact us within 14 calendar days of
                your purchase date for a full refund—no hoops or cancellation mazes.
              </p>
            </div>
          </div>

          <section>
            <h2>1. Eligibility</h2>
            <p>
              All JSONDesk Pro one-time purchases are eligible for a full refund within 14 calendar
              days of the original transaction date. Because JSONDesk Free lets you evaluate the
              desktop app offline before purchasing, we also encourage testing compatibility on
              your Mac first.
            </p>
          </section>

          <section>
            <h2>2. How Refunds Are Processed</h2>
            <p>
              Payments and refunds are handled by <strong>Polar</strong> (<code>polar.sh</code>),
              acting as Merchant of Record. Once approved, your refund is issued back to the
              original payment method through Polar. Depending on your card issuer or bank, funds
              typically appear within 5–10 business days. Your refunded Pro license key will be
              revoked upon completion, while JSONDesk Free remains usable offline.
            </p>
          </section>

          <section>
            <h2>3. How to Request a Refund</h2>
            <ul>
              <li>
                Send an email to{' '}
                <a href={`mailto:${siteConfig.contactEmail}`} className="inline-link">
                  {siteConfig.contactEmail}
                </a>{' '}
                with the subject line <code>JSONDesk Pro Refund Request</code>.
              </li>
              <li>Include the email address used during Polar checkout and your Polar order ID.</li>
              <li>
                Optional: share a quick note on what did not work for you so we can improve
                JSONDesk.
              </li>
            </ul>
          </section>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
            <a
              href={`mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent('JSONDesk Pro Refund Request')}`}
              className="btn btn-primary"
            >
              <Mail size={16} aria-hidden="true" />
              Request Refund via Email
            </a>
            <Link to="/contact" className="btn btn-secondary">
              Open Contact Page
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
