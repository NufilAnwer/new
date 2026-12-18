import React, { useMemo, useState } from 'react';
import { Check, Copy, Mail, Send } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';

type ReportType = 'bug' | 'feature' | 'license';

async function copyString(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

export function ContactPage(): React.ReactElement {
  const [emailCopied, setEmailCopied] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);
  const [reportType, setReportType] = useState<ReportType>('bug');
  const [summary, setSummary] = useState('');
  const [macArch, setMacArch] = useState('Apple Silicon (M1/M2/M3/M4)');
  const [macosVersion, setMacosVersion] = useState('macOS 15');
  const [details, setDetails] = useState('');

  const subjectLine = useMemo(() => {
    const prefix =
      reportType === 'bug'
        ? '[Bug Report]'
        : reportType === 'feature'
          ? '[Feature Request]'
          : '[License / Billing]';
    const cleanSummary = summary.trim() || 'JSONDesk Inquiry';
    return `${prefix} ${cleanSummary}`;
  }, [reportType, summary]);

  const formattedBody = useMemo(() => {
    const categoryLabel =
      reportType === 'bug'
        ? 'Bug Report'
        : reportType === 'feature'
          ? 'Feature Request'
          : 'License / Refund Help';

    return [
      `Category: ${categoryLabel}`,
      `JSONDesk Version: v${siteConfig.appVersion} (${siteConfig.releaseChannel})`,
      `Mac Architecture: ${macArch}`,
      `macOS Version: ${macosVersion.trim() || 'Not specified'}`,
      '',
      'Summary:',
      summary.trim() || '(Add a short summary)',
      '',
      'Details / Steps to Reproduce:',
      details.trim() || '(Describe expected vs actual behavior, or include your Polar order ID for license help)',
    ].join('\n');
  }, [reportType, macArch, macosVersion, summary, details]);

  const mailtoHref = useMemo(() => {
    return `mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent(subjectLine)}&body=${encodeURIComponent(formattedBody)}`;
  }, [subjectLine, formattedBody]);

  const handleCopyEmail = async () => {
    await copyString(siteConfig.contactEmail);
    setEmailCopied(true);
    window.setTimeout(() => setEmailCopied(false), 2200);
  };

  const handleCopyReport = async () => {
    await copyString(`To: ${siteConfig.contactEmail}\nSubject: ${subjectLine}\n\n${formattedBody}`);
    setReportCopied(true);
    window.setTimeout(() => setReportCopied(false), 2200);
  };

  return (
    <>
      <section className="page-header">
        <div className="container">
          <span className="eyebrow">Contact Nufil Labs</span>
          <h1 className="page-title">Direct email support, no ticket black holes.</h1>
          <p className="page-lead">
            Because this website is a static Cloudflare Pages deployment without hidden form
            trackers, you can email us directly or generate a ready-to-send report below.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <article className="card-elevated">
                <div className="card-icon">
                  <Mail size={20} aria-hidden="true" />
                </div>
                <h2 className="card-title">Direct Support Email</h2>
                <p className="card-text" style={{ marginBottom: 16 }}>
                  Reach us for technical questions, macOS installation help, Polar Pro license
                  assistance, or 14-day refund requests.
                </p>

                <div className="mono-box" style={{ marginBottom: 14 }}>
                  <span>{siteConfig.contactEmail}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleCopyEmail()}
                  >
                    {emailCopied ? (
                      <>
                        <Check size={14} aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={14} aria-hidden="true" />
                        Copy Email
                      </>
                    )}
                  </button>
                </div>

                <a href={`mailto:${siteConfig.contactEmail}`} className="btn btn-primary btn-full">
                  <Send size={15} aria-hidden="true" />
                  Open Mail App
                </a>
              </article>

              <article className="card">
                <h3 className="card-title">Privacy Reminder for Bug Reports</h3>
                <p className="card-text">
                  Please redact secrets, tokens, or personal data from any sample JSON snippet
                  before emailing it to support. Never send production credentials.
                </p>
              </article>
            </div>

            <article className="card-elevated">
              <h2 className="card-title" style={{ fontSize: '1.25rem', marginBottom: 6 }}>
                Bug Report &amp; Feature Request Builder
              </h2>
              <p className="card-text" style={{ marginBottom: 18 }}>
                Fill in the fields below to format a clean message you can open directly in your
                email client or copy to your clipboard.
              </p>

              <div className="form-grid">
                <div>
                  <label htmlFor="report-type" className="form-label">
                    Topic
                  </label>
                  <select
                    id="report-type"
                    className="form-select"
                    value={reportType}
                    onChange={(event) => setReportType(event.target.value as ReportType)}
                  >
                    <option value="bug">Bug Report</option>
                    <option value="feature">Feature Request</option>
                    <option value="license">License / Refund Help</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="report-summary" className="form-label">
                    Short Summary
                  </label>
                  <input
                    id="report-summary"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Tree viewer search shortcut on macOS 15"
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                  />
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div>
                    <label htmlFor="report-arch" className="form-label">
                      Mac Architecture
                    </label>
                    <select
                      id="report-arch"
                      className="form-select"
                      value={macArch}
                      onChange={(event) => setMacArch(event.target.value)}
                    >
                      <option value="Apple Silicon (M1/M2/M3/M4)">Apple Silicon (M1/M2/M3/M4)</option>
                      <option value="Intel (x86_64)">Intel (x86_64)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="report-macos" className="form-label">
                      macOS Version
                    </label>
                    <input
                      id="report-macos"
                      type="text"
                      className="form-input"
                      value={macosVersion}
                      onChange={(event) => setMacosVersion(event.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="report-details" className="form-label">
                    Details
                  </label>
                  <textarea
                    id="report-details"
                    className="form-textarea"
                    placeholder="Include steps to reproduce, expected behavior, or feature context..."
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                  />
                </div>

                <div>
                  <span className="form-label">Generated Report Preview</span>
                  <pre
                    className="mono-box"
                    style={{
                      display: 'block',
                      whiteSpace: 'pre-wrap',
                      margin: 0,
                      maxHeight: 200,
                      overflowY: 'auto',
                    }}
                    data-testid="generated-report-preview"
                  >
                    {`Subject: ${subjectLine}\n\n${formattedBody}`}
                  </pre>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <a href={mailtoHref} className="btn btn-primary">
                    <Mail size={15} aria-hidden="true" />
                    Open in Email Client
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void handleCopyReport()}
                  >
                    {reportCopied ? (
                      <>
                        <Check size={15} aria-hidden="true" />
                        Report Copied
                      </>
                    ) : (
                      <>
                        <Copy size={15} aria-hidden="true" />
                        Copy Formatted Report
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
