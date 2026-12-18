import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { createSiteConfig } from '../config/siteConfig';

describe('JSONDesk / Nufil Labs marketing website', () => {
  it('renders verbatim hero copy and interactive Editor/Tree/Compare workspace preview on Home', () => {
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

    // Switch preview tabs: Editor -> Tree -> Compare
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
  });

  it('navigates across all 10 required pages and updates document.title', () => {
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
        path: '/features',
        headingPattern: /Focused tools for every stage of JSON work\./i,
        titleSubstring: 'Features',
      },
      {
        path: '/pricing',
        headingPattern: /Free forever for core JSON work\./i,
        titleSubstring: 'Pricing',
      },
      {
        path: '/download',
        headingPattern: /Download JSONDesk for macOS/i,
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
      expect(screen.getByRole('heading', { level: 1, name: route.headingPattern })).toBeInTheDocument();
      expect(document.title).toContain(route.titleSubstring);
      unmount();
    }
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

  it('displays Download page links, real SHA-256 checksums, and honest unsigned-preview notice', () => {
    const defaultConfig = createSiteConfig({});
    render(<App initialPath="/download" config={defaultConfig} />);

    const notice = screen.getByTestId('unsigned-preview-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveTextContent(/not signed with an Apple Developer ID certificate or notarized/i);

    expect(screen.getByTestId('checksum-arm64')).toHaveTextContent(
      'bbc63d099b67e47b60e7d82211e8eff50f989445b933fc4bcc9727975971a3fa'
    );
    expect(screen.getByTestId('checksum-x64')).toHaveTextContent(
      '1634c8f7a3e3a8a12b0fe0baeb4618ed6bcbc5798f7c518bb61d76625d7128b3'
    );

    const arm64DownloadLink = screen.getByRole('link', { name: /Download macOS Apple Silicon/i });
    expect(arm64DownloadLink).toHaveAttribute('href', '/downloads/JSONDesk_1.0.0_aarch64.dmg');

    const x64DownloadLink = screen.getByRole('link', { name: /Download macOS Intel/i });
    expect(x64DownloadLink).toHaveAttribute('href', '/downloads/JSONDesk_1.0.0_x64.dmg');
  });

  it('displays Pricing Free ($0) and Pro ($9.99) and honest Polar pending notice when checkoutUrl is empty', () => {
    const defaultConfig = createSiteConfig({ VITE_WEBSITE_CHECKOUT_URL: '' });
    render(<App initialPath="/pricing" config={defaultConfig} />);

    expect(screen.getByText('$0')).toBeInTheDocument();
    expect(screen.getByText('$9.99')).toBeInTheDocument();
    expect(screen.getAllByText(/Proposed Launch Price/i).length).toBeGreaterThan(0);

    const buyButton = screen.getByRole('button', { name: /Buy Pro \(\$9\.99 one-time\)/i });
    fireEvent.click(buyButton);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Polar Checkout Setup Pending/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/never simulate or fake a payment flow/i)).toBeInTheDocument();
  });

  it('builds a formatted bug report preview on the Contact page', () => {
    render(<App initialPath="/contact" />);

    const summaryInput = screen.getByLabelText(/Short Summary/i);
    fireEvent.change(summaryInput, { target: { value: 'Minify button whitespace check' } });

    const preview = screen.getByTestId('generated-report-preview');
    expect(preview).toHaveTextContent('[Bug Report] Minify button whitespace check');
    expect(preview).toHaveTextContent('JSONDesk Version: v1.0.0');
  });

  it('contains zero fabricated testimonials, customer quotes, or fake user statistics', () => {
    const { container } = render(<App initialPath="/" />);
    const fullText = container.textContent ?? '';

    expect(fullText).not.toMatch(/trusted by \d+/i);
    expect(fullText).not.toMatch(/\d+\+ developers/i);
    expect(fullText).not.toMatch(/5-star|4\.9\/5/i);
    expect(fullText).not.toMatch(/testimonials/i);
    expect(fullText).not.toMatch(/product of the day/i);
  });
});
