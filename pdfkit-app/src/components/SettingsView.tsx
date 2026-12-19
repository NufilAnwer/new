import React from 'react';
import { Moon, Scale, Settings, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { usePdfKit } from '../state/PdfKitContext.tsx';

export const SettingsView: React.FC = () => {
  const { preferences, updatePreferences, license, appInfo, setNav } = usePdfKit();

  return (
    <div className="workspace-scroll" data-testid="settings-workspace">
      <div className="workspace-header">
        <div>
          <h1 className="workspace-title">
            <Settings size={22} />
            Settings
          </h1>
          <p className="workspace-subtitle">
            Customize appearance, viewer defaults, license management, and open-source attributions.
          </p>
        </div>
      </div>

      <div className="grid-2">
        {/* Appearance & Viewer */}
        <div className="card stack-md">
          <h2 className="card-title">Appearance &amp; Viewer Defaults</h2>

          <div className="field">
            <span className="field-label">Color Theme</span>
            <div className="row-wrap">
              <button
                type="button"
                className={`btn btn-sm ${preferences.theme === 'dark' ? 'btn-primary' : ''}`}
                onClick={() => updatePreferences({ theme: 'dark' })}
                data-testid="theme-dark-btn"
              >
                <Moon size={14} />
                Dark Mode
              </button>
              <button
                type="button"
                className={`btn btn-sm ${preferences.theme === 'light' ? 'btn-primary' : ''}`}
                onClick={() => updatePreferences({ theme: 'light' })}
                data-testid="theme-light-btn"
              >
                <Sun size={14} />
                Light Mode
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="default-zoom-select">
              Default Viewer Zoom
            </label>
            <select
              id="default-zoom-select"
              className="select"
              value={preferences.defaultZoom}
              onChange={(e) => updatePreferences({ defaultZoom: Number(e.target.value) })}
            >
              <option value={0.85}>85%</option>
              <option value={1}>100%</option>
              <option value={1.15}>115% (Recommended)</option>
              <option value={1.35}>135%</option>
              <option value={1.5}>150%</option>
            </select>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={preferences.showThumbnails}
              onChange={(e) => updatePreferences({ showThumbnails: e.target.checked })}
            />
            Show page thumbnail sidebar by default
          </label>
        </div>

        {/* License Status Summary */}
        <div className="card stack-md">
          <h2 className="card-title">
            License Status
            <span className={`badge ${license.isPro ? 'badge-pro' : 'badge-free'}`}>
              {license.isPro ? 'PDFKit Pro' : 'Free Tier'}
            </span>
          </h2>
          <div className="meta-table">
            <div className="meta-row">
              <span className="meta-key">Status</span>
              <span className="meta-val">{license.licenseStatus}</span>
            </div>
            <div className="meta-row">
              <span className="meta-key">Provider</span>
              <span className="meta-val">
                {license.provider === 'polar' ? 'Polar (Live)' : 'Local Test / Mock'}
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-key">License Key</span>
              <span className="meta-val mono">{license.record?.displayKey ?? 'Not activated'}</span>
            </div>
          </div>
          <div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setNav('upgrade')}
            >
              <Sparkles size={14} />
              {license.isPro ? 'Manage License' : 'Upgrade to PDFKit Pro ($14.99)'}
            </button>
          </div>
        </div>

        {/* Privacy Guarantee */}
        <div className="card stack-md">
          <h2 className="card-title">
            Privacy Guarantee
            <ShieldCheck size={16} style={{ color: 'var(--success)' }} />
          </h2>
          <p className="muted-text" style={{ margin: 0 }}>
            PDFKit is built 100% local-first by Nufil Labs. Your PDF documents, extracted pages,
            annotations, and batch workflows never leave your machine. Network requests are only
            made when you explicitly activate or validate a Polar Pro license key.
          </p>
        </div>

        {/* About & Attributions */}
        <div className="card stack-md">
          <h2 className="card-title">
            About PDFKit &amp; Open-Source Attributions
            <Scale size={16} />
          </h2>
          <div className="meta-table">
            <div className="meta-row">
              <span className="meta-key">Application</span>
              <span className="meta-val">
                {appInfo.name} v{appInfo.version}
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-key">Publisher</span>
              <span className="meta-val">{appInfo.vendor}</span>
            </div>
            <div className="meta-row">
              <span className="meta-key">PDF Rendering</span>
              <span className="meta-val">PDF.js (Apache-2.0)</span>
            </div>
            <div className="meta-row">
              <span className="meta-key">PDF Manipulation</span>
              <span className="meta-val">pdf-lib (MIT) &amp; lopdf (MIT)</span>
            </div>
            <div className="meta-row">
              <span className="meta-key">Desktop Shell</span>
              <span className="meta-val">Tauri v2 (Apache-2.0 / MIT)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
