import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Download,
  FolderOpen,
  GitCompare,
  Lock,
  Network,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react';
import { Link } from '../router/RouterContext';

interface FeatureDetail {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly badge: string;
  readonly title: string;
  readonly summary: string;
  readonly capabilities: readonly string[];
}

const FEATURES: readonly FeatureDetail[] = [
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

export function FeaturesPage(): React.ReactElement {
  return (
    <>
      <section className="page-header">
        <div className="container">
          <span className="eyebrow">Capabilities</span>
          <h1 className="page-title">Focused tools for every stage of JSON work.</h1>
          <p className="page-lead">
            Explore how JSONDesk handles editing, validation, tree exploration, structural
            comparison, workspaces, settings, and local-first privacy.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {FEATURES.map((feature) => {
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
                Ready to try JSONDesk locally on your Mac?
              </h2>
              <p className="card-text">
                Download the Free edition today or compare Free vs Pro licensing.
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
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
