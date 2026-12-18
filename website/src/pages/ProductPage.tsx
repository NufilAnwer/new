import React from 'react';
import {
  ArrowRight,
  Cpu,
  Download,
  FolderKanban,
  HardDrive,
  Layers,
  Shield,
  WifiOff,
} from 'lucide-react';
import { Link } from '../router/RouterContext';

const ARCHITECTURE_PILLARS = [
  {
    icon: WifiOff,
    title: 'Offline-First Core',
    description:
      'Every JSON parser, formatter, tree builder, and structural diff algorithm runs locally inside the desktop application. Airplane mode works identically to gigabit fiber.',
  },
  {
    icon: Cpu,
    title: 'Native macOS Speed with Tauri 2',
    description:
      'Built on a lightweight Tauri 2 + Rust desktop runtime with native macOS WebKit rendering instead of bundling a heavy duplicate Chromium browser.',
  },
  {
    icon: Shield,
    title: 'Zero Cloud Uploads',
    description:
      'Sensitive production payloads, JWT configs, API keys in staging dumps, and internal schemas remain strictly on your local machine.',
  },
  {
    icon: HardDrive,
    title: 'Local Persistence Only',
    description:
      'Workspaces, editor preferences, indentation defaults, and theme selections are stored locally—no account sign-up or cloud sync server required.',
  },
];

export function ProductPage(): React.ReactElement {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <span className="eyebrow">Product Overview</span>
          <h1 className="page-title">Built for engineers who treat JSON as a first-class artifact.</h1>
          <p className="page-lead">
            JSONDesk replaces scattered online JSON formatters, ad-heavy diff websites, and
            one-off terminal scripts with one calm, local-first macOS desktop application.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Local-first architecture by default</h2>
            <p className="section-desc">
              We designed JSONDesk around a strict boundary: document processing happens locally in
              TypeScript and Rust on your Mac, completely separated from optional license
              verification.
            </p>
          </div>

          <div className="grid-2">
            {ARCHITECTURE_PILLARS.map((item) => {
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
        </div>
      </section>

      <section className="section section-border">
        <div className="container">
          <div className="section-header">
            <span className="badge badge-accent">Free &amp; Pro Workflow</span>
            <h2 className="section-title">Start free immediately. Unlock Pro when your workflow grows.</h2>
            <p className="section-desc">
              Both editions share the exact same lightweight macOS installer. You never need to
              reinstall to upgrade.
            </p>
          </div>

          <div className="grid-2">
            <article className="card-elevated">
              <div className="card-icon">
                <Layers size={20} aria-hidden="true" />
              </div>
              <h3 className="card-title">Daily JSONDesk Free Workflow</h3>
              <p className="card-text" style={{ marginBottom: 16 }}>
                Ideal for everyday formatting, syntax checking, clipboard inspection, and exploring
                nested payloads offline.
              </p>
              <ul className="check-list">
                <li>Open local `.json` files or paste directly from clipboard</li>
                <li>Pretty-print (2/4 spaces or tabs), minify, and sort object keys</li>
                <li>Spot exact RFC 8259 line and column errors instantly</li>
                <li>Navigate nested objects in the Tree Viewer and copy JSONPath</li>
              </ul>
            </article>

            <article className="card-elevated card-highlight">
              <div className="card-icon">
                <FolderKanban size={20} aria-hidden="true" />
              </div>
              <h3 className="card-title">Extended JSONDesk Pro Workflow</h3>
              <p className="card-text" style={{ marginBottom: 16 }}>
                Designed for developers regularly comparing API versions, maintaining multiple
                configs, and organizing local workspaces.
              </p>
              <ul className="check-list">
                <li>Unlimited side-by-side structural JSON comparison</li>
                <li>Save and switch across multiple named local workspaces</li>
                <li>Reusable formatting &amp; comparison presets for team conventions</li>
                <li>One-time $9.99 license key activated directly inside Settings</li>
              </ul>
            </article>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 32 }}>
            <Link to="/features" className="btn btn-primary">
              Deep dive into features
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/download" className="btn btn-secondary">
              <Download size={16} aria-hidden="true" />
              Download for macOS
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
