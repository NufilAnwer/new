import React from 'react';
import {
  ArrowRight,
  Check,
  Code2,
  Cpu,
  Download,
  GitCompare,
  Lock,
  Network,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Link } from '../router/RouterContext';
import { ProductPreview } from '../components/ProductPreview';
import { siteConfig } from '../config/siteConfig';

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
      'Every paste, file open, tree search, and diff runs locally on your Mac. No accounts, no uploads, and no document telemetry.',
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Pretty-print, minify & key sorting',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Strict JSON validation with line/column errors',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Interactive tree viewer & JSONPath copy',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Offline-first local file open & save',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Structural side-by-side JSON Compare',
    free: 'Preview',
    pro: 'Unlimited',
  },
  {
    feature: 'Multi-tab saved local workspaces & presets',
    free: 'Single workspace',
    pro: 'Unlimited workspaces',
  },
  {
    feature: 'One-time license key activation (no subscription)',
    free: 'No license needed',
    pro: '$9.99 one-time',
  },
];

export function HomePage(): React.ReactElement {
  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="hero-center">
            <span className="eyebrow">
              <Cpu size={14} aria-hidden="true" />
              Native macOS Desktop App · v{siteConfig.appVersion}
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

          <ProductPreview />
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-accent">Designed for Daily JSON Work</span>
            <h2 className="section-title">Everything you need for JSON, without a browser tab.</h2>
            <p className="section-desc">
              Stop pasting API responses, configs, or customer payloads into unknown web tools.
              JSONDesk brings formatting, validation, tree inspection, and structural diffing into a
              focused native desktop workspace.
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
              Explore all features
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
              Free offline indefinitely or unlock Pro workflows with a single one-time purchase.
            </p>
          </div>

          <div className="comparison-table-wrap">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th scope="col">Capability</th>
                  <th scope="col">Free ($0)</th>
                  <th scope="col">Pro ($9.99 one-time)</th>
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
              Download Free Edition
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
              <h2 className="callout-title">Privacy Guarantee: Your JSON never leaves your Mac.</h2>
              <p className="callout-body">
                JSONDesk Free requires zero network connections. Every file you open, paste,
                validate, inspect, or compare stays strictly inside local memory and local disk. If
                you activate a Pro license key, only your license key and a non-sensitive device
                label are verified with Polar—never your files or clipboard.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 14 }}>
                <Link to="/privacy" className="inline-link">
                  Read Privacy Policy
                </Link>
                <Link to="/product" className="inline-link">
                  See local-first architecture
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
