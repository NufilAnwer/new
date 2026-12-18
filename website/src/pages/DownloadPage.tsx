import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  Download,
  HardDrive,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { siteConfig, type DownloadArtifact, type SiteConfig } from '../config/siteConfig';
import { Link } from '../router/RouterContext';

export interface DownloadPageProps {
  readonly config?: SiteConfig;
}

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
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, value: string) => {
    await copyTextToClipboard(value);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 2200);
  };

  const renderArtifactCard = (artifact: DownloadArtifact) => {
    const shaCopyId = `sha-${artifact.id}`;
    const cmdCopyId = `cmd-${artifact.id}`;
    const verifyCommand = `shasum -a 256 ~/Downloads/${artifact.filename}`;

    return (
      <article key={artifact.id} className="card-elevated">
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
              <h2 className="card-title" style={{ margin: 0, fontSize: '1.25rem' }}>
                {artifact.label}
              </h2>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {artifact.macModels}
              </span>
            </div>
          </div>
          <span className="badge badge-accent">{artifact.architecture}</span>
        </div>

        <p className="card-text" style={{ marginBottom: 18 }}>
          Installer file: <code>{artifact.filename}</code> · Delivered via Cloudflare R2
        </p>

        <a
          href={artifact.url}
          className="btn btn-primary btn-lg btn-full"
          download={artifact.filename}
        >
          <Download size={17} aria-hidden="true" />
          Download {artifact.label} (.dmg)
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
            <span data-testid={`checksum-${artifact.id}`}>{artifact.sha256}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void handleCopy(shaCopyId, artifact.sha256)}
              aria-label={`Copy SHA-256 checksum for ${artifact.label}`}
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
              aria-label={`Copy Terminal verification command for ${artifact.label}`}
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
            <span className="eyebrow">Version {config.appVersion}</span>
            <span className="badge">Released {config.releaseDate}</span>
            <span
              className={`badge ${
                config.isUnsignedPreview ? 'badge-warning' : 'badge-success'
              }`}
            >
              {config.isUnsignedPreview ? 'Unsigned Preview Build' : 'Signed & Notarized Release'}
            </span>
          </div>

          <h1 className="page-title">Download JSONDesk for macOS</h1>
          <p className="page-lead">
            Choose the native installer for your Mac architecture. Both Apple Silicon and Intel
            installers include the complete Free edition and can be unlocked to Pro anytime with a
            license key.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {config.isUnsignedPreview ? (
            <div
              className="callout callout-warning"
              style={{ marginBottom: 28 }}
              data-testid="unsigned-preview-notice"
            >
              <AlertTriangle
                size={22}
                style={{ color: 'var(--accent-warning)', flexShrink: 0, marginTop: 2 }}
                aria-hidden="true"
              />
              <div>
                <h2 className="callout-title">
                  Honest Signing Notice: This release is an unsigned preview build
                </h2>
                <p className="callout-body">
                  Build channel <code>{config.releaseChannel}</code> is <strong>not</strong> signed
                  with an Apple Developer ID certificate or notarized by Apple yet. When launching
                  JSONDesk for the first time, macOS Gatekeeper may display an unidentified
                  developer warning. To open intentionally after verifying the SHA-256 checksum,
                  right-click <strong>JSONDesk.app</strong> in Applications and select{' '}
                  <strong>Open</strong>, or allow it under{' '}
                  <strong>System Settings → Privacy &amp; Security</strong>.
                </p>
              </div>
            </div>
          ) : (
            <div className="callout callout-success" style={{ marginBottom: 28 }}>
              <ShieldCheck
                size={22}
                style={{ color: 'var(--accent-secondary)', flexShrink: 0, marginTop: 2 }}
                aria-hidden="true"
              />
              <div>
                <h2 className="callout-title">Signed and notarized macOS release</h2>
                <p className="callout-body">
                  This release channel is signed with an Apple Developer ID certificate and
                  notarized for macOS Gatekeeper. You can still verify the SHA-256 checksum below
                  for end-to-end integrity.
                </p>
              </div>
            </div>
          )}

          <div className="grid-2">{config.downloads.map(renderArtifactCard)}</div>

          <div className="grid-2" style={{ marginTop: 28 }}>
            <article className="card">
              <div className="card-icon">
                <HardDrive size={20} aria-hidden="true" />
              </div>
              <h2 className="card-title">System Requirements</h2>
              <ul className="check-list">
                <li>macOS 12 Monterey or newer (Apple Silicon or Intel)</li>
                <li>Approximately 30 MB free disk space</li>
                <li>No internet connection required for JSONDesk Free</li>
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
