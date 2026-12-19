import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  MOCK_TEST_KEYS,
  PDFKIT_FEATURE_LABELS,
  PDFKIT_FREE_FEATURES,
  PDFKIT_PRO_FEATURES,
} from '@jsondesk/licensing';
import { openExternalUrl } from '../services/tauriBridge.ts';
import { usePdfKit } from '../state/PdfKitContext.tsx';

export const UpgradeView: React.FC = () => {
  const { entitlementService, license, showToast } = usePdfKit();
  const [keyInput, setKeyInput] = useState<string>('');
  const [deviceLabel, setDeviceLabel] = useState<string>('PDFKit Desktop');
  const [busy, setBusy] = useState<boolean>(false);

  const handleActivate = async (rawKey?: string) => {
    const key = (rawKey ?? keyInput).trim();
    if (!key) {
      showToast('Enter your PDFKit Pro license key.', 'error');
      return;
    }
    setBusy(true);
    try {
      const snap = await entitlementService.activateLicense(key, deviceLabel.trim() || 'PDFKit Desktop');
      if (snap.isPro) {
        setKeyInput('');
        showToast('PDFKit Pro activated! All 13 Pro tools are now unlocked.', 'success');
      } else {
        showToast(snap.lastError ?? 'License activation did not succeed.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleValidate = async () => {
    setBusy(true);
    try {
      const snap = await entitlementService.validateStoredLicense();
      if (snap.isPro) {
        showToast('License validated and active.', 'success');
      } else {
        showToast(snap.lastError ?? 'Stored license is no longer active.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      await entitlementService.deactivateLicense();
      showToast('License deactivated on this device.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleClearLocal = () => {
    entitlementService.clearLocalLicense();
    showToast('Cleared local license state.', 'info');
  };

  return (
    <div className="workspace-scroll" data-testid="upgrade-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <Sparkles size={22} />
            PDFKit Pro
            <span className={`badge ${license.isPro ? 'badge-success' : 'badge-pro'}`}>
              {license.isPro ? 'ACTIVE' : '$14.99 ONE-TIME'}
            </span>
          </h1>
          <p className="workspace-subtitle">
            Pay once via Polar ($14.99). Own every local Pro PDF tool with zero subscriptions and
            zero cloud uploads.
          </p>
        </div>
      </div>

      <div className="stack-md">
        {/* Purchase / Checkout Card */}
        <div className="grid-2">
          <div className="card stack-md">
            <h2 className="card-title">
              One-Time License ($14.99)
              <span className="badge badge-pro">No Subscription</span>
            </h2>
            <p className="muted-text" style={{ margin: 0 }}>
              Unlock Merge, Split, Reorder, Delete, Compress, Images to PDF, Page-to-Image Export,
              Annotations, Highlights, Page Numbers, Watermarks, Batch Processing, and Saved Workflows.
            </p>

            {license.isLivePaymentConfigured && license.checkoutUrl ? (
              <div>
                <button
                  type="button"
                  className="btn btn-pro"
                  onClick={() => void openExternalUrl(license.checkoutUrl!)}
                >
                  <ExternalLink size={15} />
                  Purchase PDFKit Pro ($14.99) via Polar
                </button>
              </div>
            ) : (
              <div className="notice-box" data-testid="checkout-pending-notice">
                <div className="row-wrap" style={{ fontWeight: 600, marginBottom: 4 }}>
                  <ShieldAlert size={15} />
                  Live Polar Checkout Pending Setup
                </div>
                <div>
                  Live Polar payment checkout is not configured in this build&apos;s environment yet
                  (<span className="mono">VITE_PDFKIT_LICENSE_PROVIDER=polar</span> +{' '}
                  <span className="mono">VITE_PDFKIT_POLAR_CHECKOUT_URL</span>). You can still test
                  the full activation flow below using the mock license adapter.
                </div>
              </div>
            )}
          </div>

          {/* License Activation Card */}
          <div className="card stack-md">
            <h2 className="card-title">
              <span className="row-wrap">
                <KeyRound size={15} />
                License Activation
              </span>
              <span className={`badge ${license.isPro ? 'badge-success' : 'badge-free'}`}>
                {license.licenseStatus}
              </span>
            </h2>

            {license.record ? (
              <div className="stack-sm">
                <div className="meta-table">
                  <div className="meta-row">
                    <span className="meta-key">Key</span>
                    <span className="meta-val mono">{license.record.displayKey}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Device Label</span>
                    <span className="meta-val">{license.record.label}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-key">Validated At</span>
                    <span className="meta-val">
                      {license.lastCheckedAt
                        ? new Date(license.lastCheckedAt).toLocaleString()
                        : 'Pending'}
                    </span>
                  </div>
                </div>
                <div className="row-wrap" style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy}
                    onClick={() => void handleValidate()}
                  >
                    <RefreshCw size={13} />
                    Re-validate
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busy}
                    onClick={() => void handleDeactivate()}
                  >
                    Deactivate Device
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={handleClearLocal}
                  >
                    <Trash2 size={13} />
                    Clear Local
                  </button>
                </div>
              </div>
            ) : (
              <form
                className="stack-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleActivate();
                }}
              >
                <div className="field">
                  <label className="field-label" htmlFor="license-key-input">
                    License Key
                  </label>
                  <input
                    id="license-key-input"
                    type="text"
                    className="input mono"
                    placeholder="Enter your Polar license key"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="device-label-input">
                    Device Label
                  </label>
                  <input
                    id="device-label-input"
                    type="text"
                    className="input"
                    value={deviceLabel}
                    onChange={(e) => setDeviceLabel(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy || !keyInput.trim()}
                  data-testid="activate-license-btn"
                >
                  Activate License Key
                </button>
              </form>
            )}

            {license.lastError && (
              <div className="muted-text" style={{ color: 'var(--danger)' }}>
                {license.lastError}
              </div>
            )}

            {license.provider === 'mock' && !license.isPro && (
              <div
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <span className="field-label">Mock License Test Helper</span>
                <div className="row-wrap">
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busy}
                    onClick={() => void handleActivate(MOCK_TEST_KEYS.VALID)}
                    data-testid="mock-activate-valid-btn"
                  >
                    Use Valid Test Key
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => setKeyInput(MOCK_TEST_KEYS.VALID)}
                  >
                    Fill Key Input
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Feature Comparison Matrix (8 Free vs 13 Pro from PDFKIT_FEATURE_LABELS) */}
        <div className="grid-2">
          <div className="card">
            <h2 className="card-title">
              Free Forever ({PDFKIT_FREE_FEATURES.length} Features)
              <span className="badge badge-free">FREE</span>
            </h2>
            <div className="item-list">
              {PDFKIT_FREE_FEATURES.map((key) => {
                const info = PDFKIT_FEATURE_LABELS[key];
                return (
                  <div key={key} className="item-row">
                    <div className="item-row-info">
                      <div className="item-row-title row-wrap">
                        <Check size={14} style={{ color: 'var(--success)' }} />
                        {info.name}
                      </div>
                      <div className="item-row-sub">{info.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">
              PDFKit Pro ({PDFKIT_PRO_FEATURES.length} Features)
              <span className="badge badge-pro">$14.99 ONE-TIME</span>
            </h2>
            <div className="item-list">
              {PDFKIT_PRO_FEATURES.map((key) => {
                const info = PDFKIT_FEATURE_LABELS[key];
                return (
                  <div key={key} className="item-row">
                    <div className="item-row-info">
                      <div className="item-row-title row-wrap">
                        <Sparkles
                          size={14}
                          style={{ color: license.isPro ? 'var(--success)' : 'var(--pro-text)' }}
                        />
                        {info.name}
                      </div>
                      <div className="item-row-sub">{info.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
