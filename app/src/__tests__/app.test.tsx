import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  createMemoryStorageAdapter,
  EntitlementService,
  MOCK_TEST_KEYS,
  MockLicenseAdapter,
} from '@jsondesk/licensing';
import { App } from '../App';

function createTestEntitlementService() {
  return new EntitlementService({
    adapter: new MockLicenseAdapter(),
    storage: createMemoryStorageAdapter(),
    checkoutUrl: null,
    isLivePaymentConfigured: false,
  });
}

describe('JSONDesk Desktop App Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Editor view with valid sample JSON and formats/minifies cleanly', () => {
    render(<App entitlementServiceOverride={createTestEntitlementService()} />);

    expect(screen.getByRole('heading', { name: 'Editor' })).toBeInTheDocument();
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Valid JSON');

    fireEvent.click(screen.getByRole('button', { name: /Minify/i }));
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Valid JSON');

    fireEvent.click(screen.getByRole('button', { name: /Format/i }));
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Valid JSON');

    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
    expect(screen.getByTestId('validation-status')).toHaveTextContent('Empty Document');
  });

  it('renders Tree Viewer in Free mode with expand/collapse and gates Pro Compare until activated', async () => {
    render(<App entitlementServiceOverride={createTestEntitlementService()} />);

    // Basic Tree Viewer works in Free mode
    fireEvent.click(screen.getByRole('button', { name: /Tree Viewer/i }));
    expect(screen.getByRole('heading', { name: 'Tree Viewer' })).toBeInTheDocument();
    expect(screen.getByRole('tree')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Expand All/i }));
    fireEvent.click(screen.getByRole('button', { name: /Collapse All/i }));

    // Compare is gated in Free mode
    fireEvent.click(screen.getByRole('button', { name: /Compare/i }));
    expect(screen.getByText(/Upgrade to JSONDesk Pro/i)).toBeInTheDocument();

    // Activate Pro via Upgrade view
    fireEvent.click(screen.getByRole('button', { name: /Upgrade to Pro/i }));
    const keyInput = screen.getByLabelText('License key');
    fireEvent.change(keyInput, { target: { value: MOCK_TEST_KEYS.VALID } });
    fireEvent.click(screen.getByRole('button', { name: /Activate Key/i }));

    await waitFor(() => {
      expect(screen.getByText('Pro Active')).toBeInTheDocument();
    });

    // Now Compare works and displays structural differences
    fireEvent.click(screen.getByRole('button', { name: /Compare/i }));
    expect(screen.getByTestId('compare-results')).toBeInTheDocument();
    expect(screen.getByText(/\+2 Added/i)).toBeInTheDocument();
  });

  it('saves, lists, and reopens Workspaces when Pro is active and switches Dark/Light theme in Settings', async () => {
    const service = createTestEntitlementService();
    await service.activateLicense(MOCK_TEST_KEYS.VALID, 'Test Mac');

    render(<App entitlementServiceOverride={service} />);

    // Settings theme toggle
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    fireEvent.click(screen.getByRole('button', { name: /Light Mode/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: /Dark Mode/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    // Workspaces save & reopen
    fireEvent.click(screen.getByRole('button', { name: /Workspaces/i }));
    const nameInput = screen.getByLabelText('New workspace name');
    fireEvent.change(nameInput, { target: { value: 'Billing Config' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Workspace/i }));

    await waitFor(() => {
      expect(screen.getByText('Billing Config')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reopen/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Editor' })).toBeInTheDocument();
    });
  });
});
