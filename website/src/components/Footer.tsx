import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link } from '../router/RouterContext';
import { siteConfig } from '../config/siteConfig';
import { BrandMark } from './BrandMark';

export function Footer(): React.ReactElement {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-link" aria-label="JSONDesk by Nufil Labs — Home">
              <BrandMark size={30} />
              <span className="brand-text">
                <span className="brand-product">JSONDesk</span>
                <span className="brand-studio">by Nufil Labs</span>
              </span>
            </Link>
            <p className="card-text" style={{ marginTop: 14, maxWidth: 300 }}>
              Local-first JSON desktop software for macOS. Your documents stay on your machine—never
              uploaded to a server.
            </p>
            <p
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 12,
                fontSize: '0.82rem',
                color: 'var(--accent-secondary)',
              }}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              Zero cloud uploads · Offline by design
            </p>
          </div>

          <div>
            <h2 className="footer-heading">Product</h2>
            <ul className="footer-links">
              <li>
                <Link to="/product">Overview</Link>
              </li>
              <li>
                <Link to="/features">Features</Link>
              </li>
              <li>
                <Link to="/pricing">Pricing</Link>
              </li>
              <li>
                <Link to="/download">Download</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">Support</h2>
            <ul className="footer-links">
              <li>
                <Link to="/faq">FAQ</Link>
              </li>
              <li>
                <Link to="/contact">Contact</Link>
              </li>
              <li>
                <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">Legal</h2>
            <ul className="footer-links">
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms of Service</Link>
              </li>
              <li>
                <Link to="/refund">Refund Policy</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved.
          </span>
          <span>
            JSONDesk v{siteConfig.appVersion} · macOS Apple Silicon &amp; Intel · Hosted on
            Cloudflare Pages
          </span>
        </div>
      </div>
    </footer>
  );
}
