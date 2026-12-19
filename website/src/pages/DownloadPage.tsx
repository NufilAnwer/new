import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  FileText,
  HardDrive,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { siteConfig, type DownloadArtifact, type SiteConfig } from '../config/siteConfig';
import { Link } from '../router/RouterContext';

export interface DownloadPageProps {
  readonly config?: SiteConfig;
}

type DownloadFilter = 'all' | 'jsondesk' | 'pdfkit';

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function DownloadPage({ config = siteConfig }: DownloadPageProps): React.ReactElement {
  const [selectedFilter, setSelectedFilter] = useState<DownloadFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, value: string) => {
    await copyTextToClipboard(value);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 2200);
  };

  const showJsonDesk = selectedFilter === 'all' || selectedFilter === 'jsondesk';
  const showPdfKit = selectedFilter === 'all' || selectedFilter === 'pdfkit';

  const hasVisibleUnsignedPreview =
    (showJsonDesk && config.isUnsignedPreview) || (showPdfKit && config.isPdfKitUnsignedPreview);

  const renderArtifactCard = (
    appKey: 'jsondesk' | 'pdfkit',
    appName: string,
    artifact: DownloadArtifact
  ) => {
    const shaCopyId = `${appKey}-sha-${artifact.id}`;
    const cmdCopyId = `${appKey}-cmd-${artifact.id}`;
    const checksumTestId =
      appKey === 'jsondesk' ? `checksum-${artifact.id}` : `pdfkit-checksum-${artifact.id}`;
    const verifyCommand = `shasum -a 256 ~/Downloads/${artifact.filename}`;

    return (
      <article key={`${appKey}-${artifact.id}`} className="card-elevated">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="card-icon" style={{ marginBottom: 0 }}>
              <Cpu size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 className="card-title" style={{ margin: 0, fontSize: '1.2rem' }}>
                {artifact.label}
              </h3>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {artifact.macModels}
              </span>
            </div>
          </div>
          <span className="badge badge-accent">{artifact.architecture}</span>
        </div>

        <p className="card-text" style={{ marginBottom: 18 }}>
          Installer file: <code>{artifact.filename}</code> · Native macOS .dmg
        </p>

        <a
          href={artifact.url}
          className="btn btn-primary btn-lg btn-full"
          download={artifact.filename}
        >
          <Download size={17} aria-hidden="true" />
          Download {appName} — {artifact.label} (.dmg)
        </a>

        <div style={{ marginTop: 18 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6,
            }}
          >
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              SHA-256 Checksum
            </span>
            <span className={`badge ${artifact.checksumReady ? 'badge-success' : 'badge-warning'}`}>
              {artifact.checksumReady ? 'Verified Hash' : 'Pending macOS CI Build'}
            </span>
          </div>

          <div className="mono-box">
            <span data-testid={checksumTestId}>{artifact.sha256}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void handleCopy(shaCopyId, artifact.sha256)}
              aria-label={`Copy SHA-256 checksum for ${appName} ${artifact.label}`}
            >
              {copiedId === shaCopyId ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <span
            style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: 6,
            }}
          >
            Verify locally in Terminal
          </span>
          <div className="mono-box">
            <span>{verifyCommand}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void handleCopy(cmdCopyId, verifyCommand)}
              aria-label={`Copy Terminal verification command for ${appName} ${artifact.label}`}
            >
              {copiedId === cmdCopyId ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Terminal size={14} aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <>
      <section className="page-header">
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span className="eyebrow">Nufil Labs Download Center</span>
            <span className="badge">JSONDesk v{config.appVersion}</span>
            <span className="badge">PDFKit v{config.pdfkitVersion}</span>
            <span
              className={`badge ${hasVisibleUnsignedPreview ? 'badge-warning' : 'badge-success'}`}
            >
              {hasVisibleUnsignedPreview ? 'Unsigned Preview Channel' : 'Signed & Notarized Release'}
            </span>
          </div>

          <h1 className="page-title">Download Nufil Labs Apps for macOS</h1>
          <p className="page-lead">
            Choose the native installer for your Mac architecture. Every Apple Silicon and Intel
            installer includes the complete Free edition and can be unlocked to Pro anytime with a
            Polar license key.
          </p>

          <div style={{ marginTop: 24 }}>
            <div
              className="app-switcher"
              role="tablist"
              aria-label="Filter macOS downloads by app"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedFilter === 'all'}
                className={`app-switcher-btn${
                  selectedFilter === 'all' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedFilter('all')}
              >
                <Layers size={15} aria-hidden="true" />
                All Apps
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedFilter === 'jsondesk'}
                className={`app-switcher-btn${
                  selectedFilter === 'jsondesk' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedFilter('jsondesk')}
              >
                <Code2 size={15} aria-hidden="true" />
                JSONDesk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedFilter === 'pdfkit'}
                className={`app-switcher-btn${
                  selectedFilter === 'pdfkit' ? ' app-switcher-btn-active' : ''
                }`}
                onClick={() => setSelectedFilter('pdfkit')}
              >
                <FileText size={15} aria-hidden="true" />
                PDFKit
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {hasVisibleUnsignedPreview ? (
            <div
              className="callout callout-warning"
              style={{ marginBottom: 32 }}
              data-testid="unsigned-preview-notice"
            >
              <AlertTriangle
                size={22}
                style={{ color: 'var(--accent-warning)', flexShrink: 0, marginTop: 2 }}
                aria-hidden="true"
              />
              <div>
                <h2 className="callout-title">
                  Honest Signing Notice: Unsigned Preview Build Channel
                </h2>
                <p className="callout-body">
                  Build channel <code>unsigned-preview</code> is <strong>not</strong> signed with an
                  Apple Developer ID certificate or notarized by Apple yet. When launching{' '}
                  <strong>JSONDesk.app</strong> or <strong>PDFKit.app</strong> for the first time,
                  macOS Gatekeeper may display an unidentified developer warning. To open
                  intentionally after verifying the SHA-256 checksum, right-click the app in
                  Applications and select <strong>Open</strong>, or allow it under{' '}
                  <strong>System Settings → Privacy &amp; Security</strong>.
                </p>
              </div>
            </div>
          ) : (
            <div className="callout callout-success" style={{ marginBottom: 32 }}>
              <ShieldCheck
                size={22}
                style={{ color: 'var(--accent-secondary)', flexShrink: 0, marginTop: 2 }}
                aria-hidden="true"
              />
              <div>
                <h2 className="callout-title">Signed and notarized macOS release</h2>
                <p className="callout-body">
                  These release channels are signed with an Apple Developer ID certificate and
                  notarized for macOS Gatekeeper. You can still verify the SHA-256 checksums below
                  for end-to-end integrity.
                </p>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>
            {showJsonDesk && (
              <div data-testid="download-jsondesk">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginBottom: 18,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="card-icon" style={{ marginBottom: 0 }}>
                      <Code2 size={20} aria-hidden="true" />
                    </div>
                    <h2 style={{ margin: 0, fontSize: '1.4rem', letterSpacing: '-0.02em' }}>
                      JSONDesk v{config.appVersion}
                    </h2>
                    <span className="badge">Released {config.releaseDate}</span>
                    <span
                      className={`badge ${
                        config.isUnsignedPreview ? 'badge-warning' : 'badge-success'
                      }`}
                    >
                      {config.isUnsignedPreview ? 'Unsigned Preview' : 'Signed & Notarized'}
                    </span>
                  </div>
                  <Link to="/product" className="inline-link" style={{ fontSize: '0.9rem' }}>
                    JSONDesk Overview
                  </Link>
                </div>

                <div className="grid-2">
                  {config.downloads.map((artifact) =>
                    renderArtifactCard('jsondesk', 'JSONDesk', artifact)
                  )}
                </div>
              </div>
            )}

            {showPdfKit && (
              <div data-testid="download-pdfkit">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginBottom: 18,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="card-icon" style={{ marginBottom: 0 }}>
                      <FileText size={20} aria-hidden="true" />
                    </div>
                    <h2 style={{ margin: 0, fontSize: '1.4rem', letterSpacing: '-0.02em' }}>
                      PDFKit v{config.pdfkitVersion}
                    </h2>
                    <span className="badge">Released {config.pdfkitReleaseDate}</span>
                    <span
                      className={`badge ${
                        config.isPdfKitUnsignedPreview ? 'badge-warning' : 'badge-success'
                      }`}
                    >
                      {config.isPdfKitUnsignedPreview ? 'Unsigned Preview' : 'Signed & Notarized'}
                    </span>
                  </div>
                  <Link to="/pdfkit" className="inline-link" style={{ fontSize: '0.9rem' }}>
                    PDFKit Overview
                  </Link>
                </div>

                <div className="grid-2">
                  {config.pdfkitDownloads.map((artifact) =>
                    renderArtifactCard('pdfkit', 'PDFKit', artifact)
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="grid-2" style={{ marginTop: 36 }}>
            <article className="card">
              <div className="card-icon">
                <HardDrive size={20} aria-hidden="true" />
              </div>
              <h2 className="card-title">System Requirements</h2>
              <ul className="check-list">
                <li>macOS 12 Monterey or newer (Apple Silicon or Intel)</li>
                <li>Approximately 30–50 MB free disk space per app</li>
                <li>No internet connection required for JSONDesk Free or PDFKit Free</li>
              </ul>
            </article>

            <article className="card">
              <div className="card-icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <h2 className="card-title">Need help choosing or installing?</h2>
              <p className="card-text" style={{ marginBottom: 14 }}>
                Click the Apple menu () → <strong>About This Mac</strong>. If the Chip line says
                Apple M1/M2/M3/M4, choose <strong>Apple Silicon</strong>; if it lists an Intel
                processor, choose <strong>Intel</strong>.
              </p>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <Link to="/faq" className="inline-link">
                  Read Installation FAQ
                </Link>
                <Link to="/contact" className="inline-link">
                  Contact Support
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
