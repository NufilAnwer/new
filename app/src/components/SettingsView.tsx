import { Moon, ShieldCheck, Sun } from 'lucide-react';
import type { IndentOption } from '@jsondesk/json-core';
import { useApp } from '../state/AppContext';

export function SettingsView() {
  const { preferences, updatePreferences, license, runtimeInfo, setNav, showToast } = useApp();

  const handleIndentChange = (raw: string) => {
    const indent: IndentOption = raw === '4' ? 4 : raw === '\t' ? '\t' : 2;
    updatePreferences({ indent });
    showToast('Updated indentation preference', 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <header className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Settings</h1>
        </div>
      </header>

      <div className="view-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 840 }}>
        {/* Appearance */}
        <section className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: 14 }}>Appearance</h2>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 600 }}>Theme Mode</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Switch between Dark and Light surfaces for the app shell and JSON syntax theme.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className={`btn ${preferences.theme === 'dark' ? 'btn-primary' : ''}`}
                onClick={() => updatePreferences({ theme: 'dark' })}
              >
                <Moon size={14} /> Dark Mode
              </button>
              <button
                type="button"
                className={`btn ${preferences.theme === 'light' ? 'btn-primary' : ''}`}
                onClick={() => updatePreferences({ theme: 'light' })}
              >
                <Sun size={14} /> Light Mode
              </button>
            </div>
          </div>
        </section>

        {/* Editor Preferences */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 14 }}>Editor Preferences</h2>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 600 }}>Indentation</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Used when formatting JSON and inserting tabs in the editor.
              </div>
            </div>
            <select
              className="select"
              aria-label="Indentation preference"
              value={String(preferences.indent)}
              onChange={(e) => handleIndentChange(e.target.value)}
            >
              <option value="2">2 Spaces</option>
              <option value="4">4 Spaces</option>
              <option value={'\t'}>Tab</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 600 }}>Editor Font Size ({preferences.fontSize}px)</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Adjust monospace code readability from 11px to 20px.
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="range"
                min={11}
                max={20}
                value={preferences.fontSize}
                onChange={(e) => updatePreferences({ fontSize: Number(e.target.value) })}
                aria-label="Editor font size"
              />
              <span className="mono" style={{ width: 38, textAlign: 'right' }}>
                {preferences.fontSize}px
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 600 }}>Word Wrap</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Wrap long minified lines inside the editor viewport.
              </div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={preferences.wordWrap}
                onChange={(e) => updatePreferences({ wordWrap: e.target.checked })}
              />
              <span>{preferences.wordWrap ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>
        </section>

        {/* License Information */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 style={{ margin: '0 0 6px', fontSize: 14 }}>License Information</h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span className={`badge ${license.isPro ? 'badge-pro' : 'badge-neutral'}`}>
                  Tier: {license.isPro ? 'JSONDesk Pro' : 'JSONDesk Free'}
                </span>
                <span className="badge badge-neutral">Status: {license.licenseStatus}</span>
                <span className="badge badge-neutral">Activation: {license.activationStatus}</span>
                <span className="badge badge-neutral">Provider: {license.provider}</span>
              </div>
              {license.record && (
                <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Key: {license.record.displayKey}
                  {license.lastCheckedAt ? ` · Last checked ${new Date(license.lastCheckedAt).toLocaleString()}` : ''}
                </div>
              )}
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setNav('upgrade')}>
              Manage License
            </button>
          </div>
        </section>

        {/* About */}
        <section className="card">
          <h2 style={{ margin: '0 0 10px', fontSize: 14 }}>About JSONDesk</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Product</div>
              <div style={{ fontWeight: 600 }}>{runtimeInfo.name}</div>
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Version</div>
              <div className="mono" style={{ fontWeight: 600 }}>v{runtimeInfo.version}</div>
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Publisher</div>
              <div style={{ fontWeight: 600 }}>{runtimeInfo.vendor}</div>
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Runtime</div>
              <div className="mono">{runtimeInfo.runtime} ({runtimeInfo.platform})</div>
            </div>
          </div>
          <div
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--text-secondary)',
              fontSize: 12,
            }}
          >
            <ShieldCheck size={15} color="var(--success)" />
            <span>
              Offline-first architecture: JSONDesk never uploads your JSON documents or sends document
              contents to analytics.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
