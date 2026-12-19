import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createMemoryStorageAdapter,
  MOCK_TEST_KEYS,
  MockLicenseAdapter,
  PdfKitEntitlementService,
} from '@jsondesk/licensing';
import { App } from '../App.tsx';

function createFreshTestService(): PdfKitEntitlementService {
  return new PdfKitEntitlementService({
    adapter: new MockLicenseAdapter(),
    storage: createMemoryStorageAdapter(),
    isLivePaymentConfigured: false,
    checkoutUrl: null,
  });
}

describe('PDFKit Desktop App Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = 'dark';
  });

  it('loads the local sample PDF, displays document info, navigates pages, and rotates pages in Free mode', async () => {
    const service = createFreshTestService();
    render(<App entitlementService={service} initialNav="viewer" />);

    // Wait for automatic sample PDF to load
    await waitFor(() => {
      expect(screen.getByTestId('viewer-page-indicator')).toHaveTextContent('Page 1 of 3');
    });

    // Document info is displayed in the Inspector Info tab
    expect(screen.getByTestId('viewer-info-panel')).toHaveTextContent('PDFKit Sample Document');
    expect(screen.getByTestId('viewer-info-panel')).toHaveTextContent('Nufil Labs');
    expect(screen.getByTestId('current-page-rotation')).toHaveTextContent('0°');

    // Navigate to Page 2
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByTestId('viewer-page-indicator')).toHaveTextContent('Page 2 of 3');

    // Rotate current page by 90° (FREE feature)
    fireEvent.click(screen.getByRole('button', { name: /Rotate 90°/i }));

    await waitFor(() => {
      expect(screen.getByTestId('current-page-rotation')).toHaveTextContent('90°');
    });
  });

  it('gates Merge, Split, Compress, and Workflows in Free mode until license activation', async () => {
    const service = createFreshTestService();
    render(<App entitlementService={service} initialNav="viewer" />);

    await waitFor(() => {
      expect(screen.getByTestId('viewer-page-indicator')).toHaveTextContent('Page 1 of 3');
    });

    // Merge is gated
    fireEvent.click(screen.getByTestId('nav-merge'));
    expect(screen.getByTestId('pro-gate-mergePdfs')).toBeInTheDocument();

    // Split is gated
    fireEvent.click(screen.getByTestId('nav-split'));
    expect(screen.getByTestId('pro-gate-splitPdfs')).toBeInTheDocument();

    // Compress is gated
    fireEvent.click(screen.getByTestId('nav-compress'));
    expect(screen.getByTestId('pro-gate-compressPdfs')).toBeInTheDocument();

    // Workflows is gated
    fireEvent.click(screen.getByTestId('nav-workflows'));
    expect(screen.getByTestId('pro-gate-savedWorkflows')).toBeInTheDocument();
  });

  it('activates PDFKit Pro with MOCK_TEST_KEYS.VALID and unlocks Merge, Split, Compress, and Saved Workflows', async () => {
    const service = createFreshTestService();
    render(<App entitlementService={service} initialNav="upgrade" />);

    // Enter valid mock license key and activate
    const keyInput = screen.getByLabelText('License Key');
    fireEvent.change(keyInput, { target: { value: MOCK_TEST_KEYS.VALID } });
    fireEvent.click(screen.getByTestId('activate-license-btn'));

    await waitFor(() => {
      expect(screen.getByText('ACTIVE')).toBeInTheDocument();
    });

    // Merge unlocked
    fireEvent.click(screen.getByTestId('nav-merge'));
    expect(screen.getByTestId('merge-workspace')).toBeInTheDocument();

    // Split unlocked
    fireEvent.click(screen.getByTestId('nav-split'));
    expect(screen.getByTestId('split-workspace')).toBeInTheDocument();

    // Compress unlocked and runs real compression on sample PDF
    fireEvent.click(screen.getByTestId('nav-compress'));
    expect(screen.getByTestId('compress-workspace')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Compress Active PDF/i })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole('button', { name: /Compress Active PDF/i }));
    await waitFor(() => {
      expect(screen.getByTestId('compression-results')).toBeInTheDocument();
    });

    // Workflows unlocked — save and list a workflow
    fireEvent.click(screen.getByTestId('nav-workflows'));
    expect(screen.getByTestId('workflows-workspace')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Workflow Name'), {
      target: { value: 'Client Release Packet' },
    });
    fireEvent.change(screen.getByLabelText('Description (optional)'), {
      target: { value: 'Confidential watermark + page numbers + compress' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Workflow/i }));

    await waitFor(() => {
      const list = screen.getByTestId('saved-workflows-list');
      expect(list).toHaveTextContent('Client Release Packet');
      expect(list).toHaveTextContent('Confidential watermark + page numbers + compress');
    });
  });

  it('switches between Dark and Light mode in Settings', async () => {
    const service = createFreshTestService();
    render(<App entitlementService={service} initialNav="settings" />);

    expect(screen.getByTestId('settings-workspace')).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(screen.getByTestId('theme-light-btn'));
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('light');
    });

    fireEvent.click(screen.getByTestId('theme-dark-btn'));
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
  });
});
