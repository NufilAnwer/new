import React from 'react';
import { siteConfig } from '../config/siteConfig';
import { Link } from '../router/RouterContext';

export function TermsPage(): React.ReactElement {
  return (
    <>
      <section className="page-header">
        <div className="container-narrow">
          <span className="eyebrow">Legal · Terms</span>
          <h1 className="page-title">Terms of Service</h1>
          <p className="page-lead">
            Effective Date: December 19, 2026 · {siteConfig.brandName} — JSONDesk
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-narrow prose">
          <section>
            <h2>1. Acceptance of Terms</h2>
            <p>
              By downloading, installing, or using JSONDesk or accessing the {siteConfig.brandName}{' '}
              website, you agree to these Terms of Service. If you do not agree, do not install or
              use the software.
            </p>
          </section>

          <section>
            <h2>2. Software License Grant</h2>
            <p>
              {siteConfig.brandName} grants you a limited, non-exclusive, non-transferable license
              to install and use JSONDesk for personal or commercial software development work:
            </p>
            <ul>
              <li>
                <strong>JSONDesk Free:</strong> Licensed at $0 for ongoing local offline use of
                included Free features.
              </li>
              <li>
                <strong>JSONDesk Pro:</strong> Upon completing a one-time purchase through Polar,
                you receive a license key unlocking Pro features for the active device allocations
                defined by your Polar license benefit. You may deactivate an existing Mac in
                Settings to transfer activation to another Mac you own or control.
              </li>
            </ul>
          </section>

          <section>
            <h2>3. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Resell, sublicense, redistribute, or publicly share your Pro license key.</li>
              <li>Bypass, tamper with, or circumvent license validation mechanisms.</li>
              <li>Misrepresent modified binaries as official {siteConfig.brandName} releases.</li>
            </ul>
          </section>

          <section>
            <h2>4. Payments, Taxes &amp; Refunds</h2>
            <p>
              Paid Pro orders are processed by Polar (<code>polar.sh</code>) as Merchant of Record.
              Refunds are governed by our{' '}
              <Link to="/refund" className="inline-link">
                14-day Refund Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2>5. Warranty Disclaimer &amp; Limitation of Liability</h2>
            <p>
              JSONDesk is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
              warranties of any kind, whether express or implied, including implied warranties of
              merchantability, fitness for a particular purpose, or non-infringement. Always retain
              backups of critical configuration and production data. To the maximum extent permitted
              by applicable law, {siteConfig.brandName} shall not be liable for any indirect,
              incidental, special, or consequential damages arising from use of the software, and
              aggregate liability shall not exceed the amount you paid for JSONDesk Pro in the
              preceding 12 months.
            </p>
          </section>

          <section>
            <h2>6. Contact</h2>
            <p>
              Questions about these terms may be sent to{' '}
              <a href={`mailto:${siteConfig.contactEmail}`} className="inline-link">
                {siteConfig.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </section>
    </>
  );
}
