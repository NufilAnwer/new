import React from 'react';
import { siteConfig } from '../config/siteConfig';
import { Link } from '../router/RouterContext';

export function PrivacyPage(): React.ReactElement {
  return (
    <>
      <section className="page-header">
        <div className="container-narrow">
          <span className="eyebrow">Legal · Privacy</span>
          <h1 className="page-title">Privacy Policy</h1>
          <p className="page-lead">
            Effective Date: December 19, 2026 · Owner: {siteConfig.brandName}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-narrow prose">
          <section>
            <h2>1. Core Principle: Local-First Processing</h2>
            <p>
              JSONDesk is an offline-first desktop application. All JSON files, clipboard pastes,
              tree inspections, structural comparisons, and saved workspaces are processed and
              stored exclusively on your local computer. {siteConfig.brandName} does not transmit,
              inspect, log, or store your JSON documents.
            </p>
          </section>

          <section>
            <h2>2. Information We Do Not Collect</h2>
            <ul>
              <li>Contents of JSON files opened, edited, pasted, formatted, or compared in JSONDesk.</li>
              <li>Local file paths, folder hierarchies, or workspace names.</li>
              <li>Keystrokes, behavioral analytics, advertising identifiers, or document crash dumps.</li>
            </ul>
          </section>

          <section>
            <h2>3. Optional Pro Purchase &amp; License Activation (Polar)</h2>
            <p>
              JSONDesk Free works completely offline and requires no account or network access. If
              you choose to purchase JSONDesk Pro:
            </p>
            <ul>
              <li>
                <strong>Payment Processing:</strong> Checkout, billing, tax collection, and refunds
                are handled by Polar (<code>polar.sh</code>) as Merchant of Record.{' '}
                {siteConfig.brandName} never receives or stores your full payment card details.
              </li>
              <li>
                <strong>License Verification:</strong> When you activate or deactivate a Pro license
                key inside JSONDesk Settings, the app sends only your license key, our public
                organization identifier, and a non-sensitive device label directly to Polar’s
                Customer Portal API (<code>api.polar.sh</code>).
              </li>
              <li>
                <strong>Local Storage:</strong> JSONDesk saves your UI preferences (theme,
                indentation, font size), local workspace metadata, and local activation state on
                your Mac.
              </li>
            </ul>
          </section>

          <section>
            <h2>4. Website &amp; Installer Delivery (Cloudflare Pages &amp; R2)</h2>
            <p>
              This website is a static frontend hosted on Cloudflare Pages, and macOS installer
              downloads are served from Cloudflare R2 object storage. We do not embed third-party
              ad trackers. Standard infrastructure metadata (such as IP address and request
              timestamps) may be processed transiently by Cloudflare for CDN delivery, DDoS
              mitigation, and abuse protection.
            </p>
          </section>

          <section>
            <h2>5. Contact &amp; Data Requests</h2>
            <p>
              If you have questions about this Privacy Policy or wish to make a data request, email{' '}
              <a href={`mailto:${siteConfig.contactEmail}`} className="inline-link">
                {siteConfig.contactEmail}
              </a>{' '}
              or visit our{' '}
              <Link to="/contact" className="inline-link">
                Contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </section>
    </>
  );
}
