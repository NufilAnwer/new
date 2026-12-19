import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { createSiteConfig } from '../config/siteConfig';

describe('Nufil Labs marketing website (JSONDesk & PDFKit)', () => {
  it('renders verbatim JSONDesk hero copy, interactive Editor/Tree/Compare preview, and Two-App Switcher on Home', () => {
    render(<App initialPath="/" />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Your JSON workflow, beautifully simplified.',
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        'Format, validate, inspect, and compare JSON files in one fast, local-first desktop application.'
      )
    ).toBeInTheDocument();

    // Switch JSONDesk preview tabs: Editor -> Tree -> Compare
    const editorTab = screen.getByRole('tab', { name: /Editor/i });
    const treeTab = screen.getByRole('tab', { name: /Tree/i });
    const compareTab = screen.getByRole('tab', { name: /Compare/i });

    expect(editorTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('preview-editor-code')).toBeInTheDocument();

    fireEvent.click(treeTab);
    expect(treeTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tree', { name: /JSON tree preview/i })).toBeInTheDocument();

    fireEvent.click(compareTab);
    expect(compareTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Left: previous\.json/i)).toBeInTheDocument();
    expect(screen.getByText(/Right: release\.json/i)).toBeInTheDocument();

    // Verify Two Nufil Labs Desktop Apps side-by-side section
    const twoAppsSection = screen.getByTestId('two-apps-section');
    expect(within(twoAppsSection).getByText(/Free \$0 \/ Pro \$9\.99 one-time/i)).toBeInTheDocument();
    expect(within(twoAppsSection).getByText(/Free \$0 \/ Pro \$14\.99 one-time/i)).toBeInTheDocument();

    // Switch hero app tab to PDFKit
    const pdfKitHeroTab = screen.getByRole('tab', { name: /PDFKit/i });
    fireEvent.click(pdfKitHeroTab);
    expect(pdfKitHeroTab).toHaveAttribute('aria-selected', 'true');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Everything you need to organize, edit, and manage PDFs in one fast desktop application.',
      })
    ).toBeInTheDocument();

    // Interact with PDFKit preview tabs inside Home hero
    expect(screen.getByTestId('pdfkit-preview-viewer')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Merge & Split/i }));
    expect(screen.getByTestId('pdfkit-preview-merge')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Compress/i }));
    expect(screen.getByTestId('pdfkit-preview-compress')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Watermark & Page Numbers/i }));
    expect(screen.getByTestId('pdfkit-preview-watermark')).toBeInTheDocument();
  });

  it('navigates across all 11 routes including /pdfkit and updates document.title', () => {
    const routes: ReadonlyArray<{ path: string; headingPattern: RegExp; titleSubstring: string }> = [
      {
        path: '/',
        headingPattern: /Your JSON workflow, beautifully simplified\./i,
        titleSubstring: 'JSONDesk by Nufil Labs',
      },
      {
        path: '/product',
        headingPattern: /Built for engineers who treat JSON as a first-class artifact\./i,
        titleSubstring: 'Product Overview',
      },
      {
        path: '/pdfkit',
        headingPattern:
          /Everything you need to organize, edit, and manage PDFs in one fast desktop application\./i,
        titleSubstring: 'PDFKit — Nufil Labs',
      },
      {
        path: '/features',
        headingPattern: /Focused tools for every stage of JSON work\./i,
        titleSubstring: 'Features',
      },
      {
        path: '/pricing',
        headingPattern: /Free forever for core work\./i,
        titleSubstring: 'Pricing',
      },
      {
        path: '/download',
        headingPattern: /Download Nufil Labs Apps for macOS/i,
        titleSubstring: 'Download for macOS',
      },
      {
        path: '/faq',
        headingPattern: /Honest answers about JSONDesk\./i,
        titleSubstring: 'FAQ',
      },
      {
        path: '/contact',
        headingPattern: /Direct email support, no ticket black holes\./i,
        titleSubstring: 'Contact',
      },
      {
        path: '/privacy',
        headingPattern: /^Privacy Policy$/i,
        titleSubstring: 'Privacy Policy',
      },
      {
        path: '/terms',
        headingPattern: /^Terms of Service$/i,
        titleSubstring: 'Terms of Service',
      },
      {
        path: '/refund',
        headingPattern: /^Refund Policy$/i,
        titleSubstring: 'Refund Policy',
      },
    ];

    for (const route of routes) {
      const { unmount } = render(<App initialPath={route.path} />);
      expect(
        screen.getByRole('heading', { level: 1, name: route.headingPattern })
      ).toBeInTheDocument();
      expect(document.title).toContain(route.titleSubstring);
      unmount();
    }
  });

  it('renders dedicated /pdfkit product page with 8 Free features, 13 Pro features, and privacy guarantee', () => {
    render(<App initialPath="/pdfkit" />);

    expect(document.title).toBe('PDFKit — Nufil Labs');

    const freeGrid = screen.getByTestId('pdfkit-free-features');
    expect(within(freeGrid).getAllByRole('article')).toHaveLength(8);
    expect(within(freeGrid).getByText(/Export Selected Pages/i)).toBeInTheDocument();
    expect(within(freeGrid).getByText(/Document Info/i)).toBeInTheDocument();

    const proGrid = screen.getByTestId('pdfkit-pro-features');
    expect(within(proGrid).getAllByRole('article')).toHaveLength(13);
    expect(within(proGrid).getByText(/Images-to-PDF/i)).toBeInTheDocument();
    expect(within(proGrid).getByText(/Saved Workflows/i)).toBeInTheDocument();

    expect(
      screen.getByText(/never bypasses PDF encryption or password protection without authorization/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/MIT \/ Apache-2\.0/i).length).toBeGreaterThan(0);
  });

  it('supports switching between JSONDesk and PDFKit on the Features page', () => {
    render(<App initialPath="/features" />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Focused tools for every stage of JSON work\./i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Strict RFC 8259 Validator/i)).toBeInTheDocument();

    const pdfKitTab = screen.getByRole('tab', { name: /PDFKit/i });
    fireEvent.click(pdfKitTab);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Complete local-first PDF tools for every workflow\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Batch Processing & Saved Workflows/i)).toBeInTheDocument();
  });

  it('toggles between Dark mode (default) and Light mode and persists preference in localStorage', () => {
    render(<App initialPath="/" />);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const toggleBtn = screen.getByRole('button', { name: /Switch to light theme/i });
    fireEvent.click(toggleBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem('jsondesk-website-theme')).toBe('light');

    const toggleBackBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    fireEvent.click(toggleBackBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('jsondesk-website-theme')).toBe('dark');
  });

  it('supports interactive accessible FAQ accordion toggling', () => {
    render(<App initialPath="/faq" />);

    const polarTrigger = screen.getByRole('button', {
      name: /Is JSONDesk Pro a subscription or a one-time purchase\?/i,
    });
    expect(polarTrigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(polarTrigger);
    expect(polarTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/acting as Merchant of Record/i)).toBeInTheDocument();

    fireEvent.click(polarTrigger);
    expect(polarTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('displays Download center with JSONDesk and PDFKit installers, SHA-256 checksums, and honest unsigned-preview notice', () => {
    const defaultConfig = createSiteConfig({});
    render(<App initialPath="/download" config={defaultConfig} />);

    const notice = screen.getByTestId('unsigned-preview-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveTextContent(
      /not signed with an Apple Developer ID certificate or notarized/i
    );

    // JSONDesk downloads & verified SHA-256 checksums
    expect(screen.getByTestId('checksum-arm64')).toHaveTextContent(
      'ffe02da99b4750e4a6f19a054500246cb3d2694cc8774cf982dc5ba0df3aeb13'
    );
    expect(screen.getByTestId('checksum-x64')).toHaveTextContent(
      'a860007a9a641f3a7ceac1eec7ce2acaa1ec825248c15f00f1ec9d66815a34a2'
    );

    const jsonDeskSection = screen.getByTestId('download-jsondesk');
    expect(
      within(jsonDeskSection).getByRole('link', { name: /Download JSONDesk — macOS Apple Silicon/i })
    ).toHaveAttribute('href', '/downloads/JSONDesk_1.0.0_aarch64.dmg');
    expect(
      within(jsonDeskSection).getByRole('link', { name: /Download JSONDesk — macOS Intel/i })
    ).toHaveAttribute('href', '/downloads/JSONDesk_1.0.0_x64.dmg');

    // PDFKit downloads & verified SHA-256 checksums
    expect(screen.getByTestId('pdfkit-checksum-arm64')).toHaveTextContent(
      '22134cbe37de944f6240bd740967aa593dae9107b5c8db32a0603b73881d875f'
    );
    expect(screen.getByTestId('pdfkit-checksum-x64')).toHaveTextContent(
      '62d06962f91ba8261743fa01325200ec22c656661a89381631c4069caa03f07a'
    );

    const pdfKitSection = screen.getByTestId('download-pdfkit');
    expect(
      within(pdfKitSection).getByRole('link', { name: /Download PDFKit — macOS Apple Silicon/i })
    ).toHaveAttribute('href', '/downloads/pdfkit/PDFKit_1.0.0_aarch64.dmg');
    expect(
      within(pdfKitSection).getByRole('link', { name: /Download PDFKit — macOS Intel/i })
    ).toHaveAttribute('href', '/downloads/pdfkit/PDFKit_1.0.0_x64.dmg');

    // Filter tabs work cleanly
    fireEvent.click(screen.getByRole('tab', { name: /^PDFKit$/i }));
    expect(screen.queryByTestId('download-jsondesk')).not.toBeInTheDocument();
    expect(screen.getByTestId('download-pdfkit')).toBeInTheDocument();
  });

  it('displays two-app Pricing ($9.99 JSONDesk Pro & $14.99 PDFKit Pro) and honest Polar pending modals when checkout URLs are empty', () => {
    const defaultConfig = createSiteConfig({
      VITE_WEBSITE_CHECKOUT_URL: '',
      VITE_PDFKIT_CHECKOUT_URL: '',
    });
    render(<App initialPath="/pricing" config={defaultConfig} />);

    expect(screen.getAllByText('$0')).toHaveLength(2);
    expect(screen.getByText('$9.99')).toBeInTheDocument();
    expect(screen.getByText('$14.99')).toBeInTheDocument();
    expect(screen.getAllByText(/Proposed Launch Price/i).length).toBeGreaterThanOrEqual(2);

    // JSONDesk Pro pending modal
    fireEvent.click(screen.getByRole('button', { name: /Buy JSONDesk Pro \(\$9\.99 one-time\)/i }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Polar Checkout Setup Pending/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/VITE_WEBSITE_CHECKOUT_URL/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/never simulate or fake a payment flow/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /^Close$/i }));

    // PDFKit Pro pending modal
    fireEvent.click(screen.getByRole('button', { name: /Buy PDFKit Pro \(\$14\.99 one-time\)/i }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Polar Checkout Setup Pending/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/VITE_PDFKIT_CHECKOUT_URL/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/never simulate or fake a payment flow/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /^Close$/i }));

    // Filter to PDFKit only
    fireEvent.click(screen.getByRole('tab', { name: /PDFKit \(\$14\.99\)/i }));
    expect(screen.queryByTestId('pricing-jsondesk')).not.toBeInTheDocument();
    expect(screen.getByTestId('pricing-pdfkit')).toBeInTheDocument();
  });

  it('builds a formatted bug report preview on the Contact page', () => {
    render(<App initialPath="/contact" />);

    const summaryInput = screen.getByLabelText(/Short Summary/i);
    fireEvent.change(summaryInput, { target: { value: 'Minify button whitespace check' } });

    const preview = screen.getByTestId('generated-report-preview');
    expect(preview).toHaveTextContent('[Bug Report] Minify button whitespace check');
    expect(preview).toHaveTextContent('JSONDesk Version: v1.0.0');
  });

  it('exposes complete backwards-compatible JSONDesk & PDFKit fields from createSiteConfig', () => {
    const config = createSiteConfig({
      VITE_PDFKIT_VERSION: '1.2.0',
      VITE_PDFKIT_RELEASE_CHANNEL: 'signed-notarized',
      VITE_PDFKIT_CHECKOUT_URL: 'https://buy.polar.sh/pdfkit-pro',
    });

    expect(config.appVersion).toBe('1.0.0');
    expect(config.downloads[0].url).toBe('/downloads/JSONDesk_1.0.0_aarch64.dmg');
    expect(config.pdfkitVersion).toBe('1.2.0');
    expect(config.isPdfKitUnsignedPreview).toBe(false);
    expect(config.isPdfKitCheckoutConfigured).toBe(true);
    expect(config.pdfkitDownloads[0].url).toBe('/downloads/pdfkit/PDFKit_1.0.0_aarch64.dmg');
    expect(config.pdfkitDownloads[1].url).toBe('/downloads/pdfkit/PDFKit_1.0.0_x64.dmg');
  });

  it('contains zero fabricated testimonials, customer quotes, or fake user statistics on Home and PDFKit pages', () => {
    for (const path of ['/', '/pdfkit']) {
      const { container, unmount } = render(<App initialPath={path} />);
      const fullText = container.textContent ?? '';

      expect(fullText).not.toMatch(/trusted by \d+/i);
      expect(fullText).not.toMatch(/\d+\+ developers/i);
      expect(fullText).not.toMatch(/5-star|4\.9\/5/i);
      expect(fullText).not.toMatch(/testimonials/i);
      expect(fullText).not.toMatch(/product of the day/i);
      unmount();
    }
  });
});
