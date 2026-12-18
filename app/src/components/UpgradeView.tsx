import React, { useState } from 'react';
import {
  Check,
  Crown,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  Unlink,
} from 'lucide-react';
import { FEATURE_LABELS, FREE_FEATURES, MOCK_TEST_KEYS, PRO_FEATURES } from '@jsondesk/licensing';
import { useApp } from '../state/AppContext';
import { openExternalUrl } from '../services/tauriBridge';

export function UpgradeView() {
  const { entitlementService, license, showToast } = useApp();
  const [keyInput, setKeyInput] = useState('');
  const [deviceLabel, setDeviceLabel] = useState('JSONDesk Desktop');
  const [busy, setBusy] = useState(false);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setBusy(true);
    try {
      const next = await entitlementService.activateLicense(keyInput.trim(), deviceLabel.trim() || 'JSONDesk Desktop');
      if (next.isPro) {
        setKeyInput('');
        showToast('JSONDesk Pro activated on this device!', 'success');
      } else {
        showToast(next.lastError || 'License activation failed.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleValidate = async () => {
    setBusy(true);
    try {
      const next = await entitlementService.validateStoredLicense();
      if (next.networkState === 'offline') {
        showToast(next.lastError || 'Offline: kept existing license status.', 'info');
      } else if (next.isPro) {
        showToast('License verified successfully.', 'success');
      } else {
        showToast(next.lastError || 'License is no longer active.', 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      const next = await entitlementService.deactivateLicense();
      if (!next.isPro) {
        showToast('License deactivated on this device. Free features remain available.', 'info');
      } else if (next.lastError) {
        showToast(next.lastError, 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <header className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Upgrade to Pro</h1>
          <span className={`badge ${license.isPro ? 'badge-pro' : 'badge-neutral'}`}>
            {license.isPro ? 'Pro Unlocked' : 'Free Edition'}
          </span>
        </div>
      </header>

      <div className="view-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 920 }}>
        {/* Status Matrix */}
        <section className="card">
          <h2 style={{ margin: '0 0 10px', fontSize: 14 }}>Entitlement & License Diagnostics</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className={`badge ${license.licenseStatus === 'granted' ? 'badge-success' : 'badge-neutral'}`}>
              License: {license.licenseStatus}
            </span>
            <span className="badge badge-neutral">Activation: {license.activationStatus}</span>
            <span
              className={`badge ${
                license.networkState === 'online'
                  ? 'badge-success'
                  : license.networkState === 'offline' || license.networkState === 'error'
                    ? 'badge-warning'
                    : 'badge-neutral'
              }`}
            >
              Network: {license.networkState}
            </span>
            <span className="badge badge-neutral">
              Provider: {license.provider === 'polar' ? 'Polar Live API' : 'Mock Test Provider'}
            </span>
          </div>
          {license.lastError && (
            <div
              style={{
                marginTop: 10,
                padding: '8px 10px',
                borderRadius: 6,
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontSize: 12.5,
              }}
              role="alert"
            >
              {license.lastError}
            </div>
          )}
        </section>

        {/* Free vs Pro Comparison */}
        <div className="card-grid">
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>JSONDesk Free</h2>
              <strong style={{ fontSize: 20 }}>$0</strong>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
              Always usable offline without an account or internet connection.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
              {FREE_FEATURES.map((key) => (
                <li key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Check size={14} color="var(--success)" />
                  <span>{FEATURE_LABELS[key].name}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card" style={{ borderColor: 'var(--pro)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Crown size={16} color="var(--pro)" /> JSONDesk Pro
              </h2>
              <div>
                <strong style={{ fontSize: 20 }}>$9.99</strong>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}> one-time</span>
              </div>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
              Everything in Free plus structural diffing, tree search, path copying, workspaces, and
              developer utilities.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 14px', display: 'flex', flexDirection: 'column', gap: 7 }}>
              {PRO_FEATURES.map((key) => (
                <li key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Check size={14} color="var(--pro)" />
                  <span>{FEATURE_LABELS[key].name}</span>
                </li>
              ))}
            </ul>

            {license.isLivePaymentConfigured && license.checkoutUrl ? (
              <button
                type="button"
                className="btn btn-pro"
                style={{ width: '100%' }}
                onClick={() => void openExternalUrl(license.checkoutUrl!)}
              >
                <ExternalLink size={14} /> Buy JSONDesk Pro via Polar ($9.99)
              </button>
            ) : (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 7,
                  background: 'var(--warning-soft)',
                  color: 'var(--warning)',
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong>Live Polar checkout pending configuration.</strong> Configure{' '}
                  <code>VITE_POLAR_ORGANIZATION_ID</code> and <code>VITE_POLAR_CHECKOUT_URL</code>{' '}
                  (see <code>docs/POLAR_SETUP.md</code>) before accepting live payments.
                </span>
              </div>
            )}
          </section>
        </div>

        {/* License Activation / Management */}
        <section className="card">
          <h2 style={{ margin: '0 0 10px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 7 }}>
            <KeyRound size={15} /> {license.isPro ? 'Active Pro License' : 'Activate License Key'}
          </h2>

          {license.isPro && license.record ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="mono" style={{ fontSize: 13 }}>
                Key: <strong>{license.record.displayKey}</strong> · Device:{' '}
                <strong>{license.record.label}</strong>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn" onClick={() => void handleValidate()} disabled={busy}>
                  <RefreshCw size={14} /> Re-validate License
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => void handleDeactivate()}
                  disabled={busy}
                >
                  <Unlink size={14} /> Deactivate This Device
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleActivate(e)} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="input mono"
                  style={{ flex: '2 1 260px' }}
                  placeholder="Enter your Polar license key (e.g. JSONDESK-...)"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  aria-label="License key"
                />
                <input
                  type="text"
                  className="input"
                  style={{ flex: '1 1 160px' }}
                  placeholder="Device label"
                  value={deviceLabel}
                  onChange={(e) => setDeviceLabel(e.target.value)}
                  aria-label="Device label"
                />
                <button type="submit" className="btn btn-pro" disabled={busy || !keyInput.trim()}>
                  {busy ? 'Activating...' : 'Activate Key'}
                </button>
              </div>

              {license.provider === 'mock' && (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 7,
                    padding: '9px 12px',
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>
                    Mock Test Provider Active (no live Polar credentials configured)
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setKeyInput(MOCK_TEST_KEYS.VALID)}
                    >
                      Fill Valid Test Key
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setKeyInput(MOCK_TEST_KEYS.LIMIT_REACHED)}
                    >
                      Fill Limit-Reached Key
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setKeyInput(MOCK_TEST_KEYS.REVOKED)}
                    >
                      Fill Revoked Key
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setKeyInput(MOCK_TEST_KEYS.NETWORK_ERROR)}
                    >
                      Fill Network-Error Key
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
