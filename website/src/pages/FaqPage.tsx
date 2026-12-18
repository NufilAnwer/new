import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Mail } from 'lucide-react';
import { Link } from '../router/RouterContext';

interface FaqItem {
  readonly id: string;
  readonly category: string;
  readonly question: string;
  readonly answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'offline-privacy',
    category: 'Privacy',
    question: 'Does JSONDesk upload my JSON files or clipboard contents to any server?',
    answer:
      'No. JSONDesk processes every JSON file, clipboard paste, tree inspection, structural diff, and workspace exclusively on your local Mac. Nufil Labs never receives, inspects, or stores your documents.',
  },
  {
    id: 'free-vs-pro',
    category: 'Licensing',
    question: 'What is included in JSONDesk Free vs JSONDesk Pro?',
    answer:
      'JSONDesk Free ($0 forever, completely offline) includes the JSON editor, pretty-print/minify/key sorting, strict RFC 8259 validation with line and column diagnostics, and the interactive Tree Viewer with JSONPath copy. JSONDesk Pro ($9.99 one-time proposed launch price) unlocks unlimited side-by-side Structural JSON Compare and unlimited saved local workspaces.',
  },
  {
    id: 'polar-one-time',
    category: 'Pricing',
    question: 'Is JSONDesk Pro a subscription or a one-time purchase?',
    answer:
      'JSONDesk Pro is a one-time purchase—not a recurring subscription. Payments, invoices, and taxes are handled securely by Polar (polar.sh) acting as Merchant of Record.',
  },
  {
    id: 'macos-architectures',
    category: 'Compatibility',
    question: 'Does JSONDesk support both Apple Silicon and Intel Macs?',
    answer:
      'Yes. We provide separate native macOS installers (.dmg) for Apple Silicon (M1, M2, M3, M4 — aarch64) and Intel Macs (x86_64) running macOS 12 Monterey or newer.',
  },
  {
    id: 'unsigned-preview',
    category: 'Installation',
    question: 'Why does macOS show an unidentified developer warning on preview builds?',
    answer:
      'Preview releases labeled unsigned-preview are not yet signed with an Apple Developer ID certificate or notarized by Apple. We state this transparently on the Download page and publish SHA-256 checksums so you can verify file integrity before choosing to open the app via right-click → Open.',
  },
  {
    id: 'license-activation',
    category: 'Licensing',
    question: 'How do license activation and deactivation work?',
    answer:
      'Open JSONDesk Settings → License and enter your Polar license key. JSONDesk sends only your key, our public organization ID, and a non-sensitive device label to Polar’s Customer Portal API to activate your Mac. You can deactivate your Mac at any time in Settings to transfer your license to another machine.',
  },
  {
    id: 'refund-policy',
    category: 'Refunds',
    question: 'What is your refund policy if JSONDesk Pro is not right for me?',
    answer:
      'We offer a straightforward 14-day refund policy processed through Polar Merchant of Record. Email support@nufillabs.com with your Polar order ID or purchase email within 14 days of purchase and we will process your refund promptly.',
  },
];

export function FaqPage(): React.ReactElement {
  const [openIds, setOpenIds] = useState<readonly string[]>(['offline-privacy']);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const expandAll = () => setOpenIds(FAQ_ITEMS.map((item) => item.id));
  const collapseAll = () => setOpenIds([]);

  return (
    <>
      <section className="page-header">
        <div className="container">
          <span className="eyebrow">Frequently Asked Questions</span>
          <h1 className="page-title">Honest answers about JSONDesk.</h1>
          <p className="page-lead">
            Details on local-first privacy, Free vs Pro capabilities, macOS installers, Polar
            one-time checkout, license activation, and refunds.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-narrow">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 20,
            }}
          >
            <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              {FAQ_ITEMS.length} questions · Click any topic to expand
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll}>
                Expand all
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={collapseAll}>
                Collapse all
              </button>
            </div>
          </div>

          <div className="accordion-list">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openIds.includes(item.id);
              const panelId = `faq-panel-${item.id}`;
              const buttonId = `faq-trigger-${item.id}`;

              return (
                <div key={item.id} className="accordion-item">
                  <h2 style={{ margin: 0 }}>
                    <button
                      id={buttonId}
                      type="button"
                      className="accordion-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                    >
                      <span>{item.question}</span>
                      {isOpen ? (
                        <ChevronUp size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                      )}
                    </button>
                  </h2>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="accordion-panel"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            className="card"
            style={{
              marginTop: 32,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <div>
              <h2 className="card-title">Still have a question?</h2>
              <p className="card-text">
                Reach Nufil Labs directly or generate a structured support email.
              </p>
            </div>
            <Link to="/contact" className="btn btn-primary">
              <Mail size={16} aria-hidden="true" />
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
