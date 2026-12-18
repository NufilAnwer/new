import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  GitCompare,
  Network,
  Sparkles,
} from 'lucide-react';

type PreviewTab = 'editor' | 'tree' | 'compare';

const SAMPLE_OBJECT = {
  workspace: 'api-release-check',
  environment: 'production',
  service: {
    name: 'billing-gateway',
    version: '2.4.0',
    timeoutMs: 3500,
    retries: 3,
  },
  features: {
    strictValidation: true,
    localOnlyProcessing: true,
  },
  regions: ['us-east-1', 'eu-central-1'],
};

const COMPARE_LEFT = [
  { line: 1, text: '"service": {', kind: 'neutral' as const },
  { line: 2, text: '  "version": "2.3.1",', kind: 'changed' as const },
  { line: 3, text: '  "timeoutMs": 5000,', kind: 'changed' as const },
  { line: 4, text: '  "legacyFallback": true', kind: 'removed' as const },
  { line: 5, text: '}', kind: 'neutral' as const },
];

const COMPARE_RIGHT = [
  { line: 1, text: '"service": {', kind: 'neutral' as const },
  { line: 2, text: '  "version": "2.4.0",', kind: 'changed' as const },
  { line: 3, text: '  "timeoutMs": 3500,', kind: 'changed' as const },
  { line: 4, text: '  "retries": 3', kind: 'added' as const },
  { line: 5, text: '}', kind: 'neutral' as const },
];

export function ProductPreview(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<PreviewTab>('editor');
  const [minified, setMinified] = useState(false);
  const [sortKeys, setSortKeys] = useState(false);
  const [serviceExpanded, setServiceExpanded] = useState(true);
  const [featuresExpanded, setFeaturesExpanded] = useState(true);
  const [treeFilter, setTreeFilter] = useState('');

  const formattedCode = useMemo(() => {
    const source = sortKeys
      ? {
          environment: SAMPLE_OBJECT.environment,
          features: SAMPLE_OBJECT.features,
          regions: SAMPLE_OBJECT.regions,
          service: SAMPLE_OBJECT.service,
          workspace: SAMPLE_OBJECT.workspace,
        }
      : SAMPLE_OBJECT;
    return minified ? JSON.stringify(source) : JSON.stringify(source, null, 2);
  }, [minified, sortKeys]);

  const normalizedFilter = treeFilter.trim().toLowerCase();
  const matchesFilter = (text: string): boolean =>
    normalizedFilter.length === 0 || text.toLowerCase().includes(normalizedFilter);

  return (
    <div className="preview-shell" aria-label="Interactive JSONDesk workspace preview">
      <div className="preview-titlebar">
        <div className="window-dots" aria-hidden="true">
          <span className="window-dot window-dot-red" />
          <span className="window-dot window-dot-yellow" />
          <span className="window-dot window-dot-green" />
        </div>

        <div className="preview-tabs" role="tablist" aria-label="JSONDesk workspace views">
          <button
            type="button"
            role="tab"
            id="preview-tab-editor"
            aria-selected={activeTab === 'editor'}
            aria-controls="preview-panel-editor"
            className={`preview-tab${activeTab === 'editor' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('editor')}
          >
            <Code2 size={14} aria-hidden="true" />
            Editor
          </button>
          <button
            type="button"
            role="tab"
            id="preview-tab-tree"
            aria-selected={activeTab === 'tree'}
            aria-controls="preview-panel-tree"
            className={`preview-tab${activeTab === 'tree' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('tree')}
          >
            <Network size={14} aria-hidden="true" />
            Tree
          </button>
          <button
            type="button"
            role="tab"
            id="preview-tab-compare"
            aria-selected={activeTab === 'compare'}
            aria-controls="preview-panel-compare"
            className={`preview-tab${activeTab === 'compare' ? ' preview-tab-active' : ''}`}
            onClick={() => setActiveTab('compare')}
          >
            <GitCompare size={14} aria-hidden="true" />
            Compare
          </button>
        </div>

        <div className="preview-status">
          <CheckCircle2 size={14} aria-hidden="true" />
          Valid JSON · Local
        </div>
      </div>

      <div className="preview-body">
        <aside className="preview-sidebar" aria-label="Local workspace files">
          <div>
            <div className="preview-sidebar-label">Local Workspace</div>
            <div className="preview-file-list" style={{ marginTop: 8 }}>
              <div className="preview-file-item preview-file-item-active">
                <span>release.json</span>
                <span>0.4 KB</span>
              </div>
              <div className="preview-file-item">
                <span>previous.json</span>
                <span>0.4 KB</span>
              </div>
              <div className="preview-file-item">
                <span>schema.json</span>
                <span>1.2 KB</span>
              </div>
            </div>
          </div>

          <div>
            <div className="preview-sidebar-label">Document Stats</div>
            <div
              style={{
                marginTop: 8,
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontFamily: 'var(--font-mono)',
              }}
            >
              <span>Keys: 11</span>
              <span>Max depth: 2</span>
              <span>Mode: Offline</span>
            </div>
          </div>
        </aside>

        {activeTab === 'editor' && (
          <div
            id="preview-panel-editor"
            role="tabpanel"
            aria-labelledby="preview-tab-editor"
            className="preview-pane"
          >
            <div className="preview-toolbar">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${!minified ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setMinified(false)}
                >
                  <Sparkles size={13} aria-hidden="true" />
                  Pretty Print
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${minified ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setMinified(true)}
                >
                  Minify
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${sortKeys ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSortKeys((prev) => !prev)}
                >
                  {sortKeys ? 'Keys Sorted (A–Z)' : 'Sort Keys'}
                </button>
              </div>
              <span className="badge badge-success">RFC 8259 Valid</span>
            </div>
            <pre className="preview-code" data-testid="preview-editor-code">
              {formattedCode}
            </pre>
          </div>
        )}

        {activeTab === 'tree' && (
          <div
            id="preview-panel-tree"
            role="tabpanel"
            aria-labelledby="preview-tab-tree"
            className="preview-pane"
          >
            <div className="preview-toolbar">
              <label htmlFor="preview-tree-filter" className="sr-only">
                Filter tree nodes
              </label>
              <input
                id="preview-tree-filter"
                type="search"
                className="form-input"
                style={{ maxWidth: 260, padding: '6px 10px', fontSize: '0.82rem' }}
                placeholder="Filter keys or values..."
                value={treeFilter}
                onChange={(event) => setTreeFilter(event.target.value)}
              />
              <span className="badge badge-accent">JSONPath: $.service.timeoutMs</span>
            </div>

            <div role="tree" aria-label="JSON tree preview">
              {matchesFilter('workspace api-release-check') && (
                <div className="tree-row" role="treeitem" aria-selected="false">
                  <span className="tree-key">workspace</span>
                  <span className="tree-val-string">&quot;api-release-check&quot;</span>
                  <span className="tree-type">string</span>
                </div>
              )}

              {matchesFilter('service billing-gateway version timeoutMs retries') && (
                <div>
                  <div className="tree-row" role="treeitem" aria-expanded={serviceExpanded} aria-selected="false">
                    <button
                      type="button"
                      className="tree-toggle"
                      onClick={() => setServiceExpanded((prev) => !prev)}
                      aria-label={serviceExpanded ? 'Collapse service object' : 'Expand service object'}
                    >
                      {serviceExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <span className="tree-key">service</span>
                    <span className="tree-type">object (4)</span>
                  </div>
                  {serviceExpanded && (
                    <div style={{ paddingLeft: 24 }}>
                      {matchesFilter('name billing-gateway') && (
                        <div className="tree-row">
                          <span className="tree-key">name</span>
                          <span className="tree-val-string">&quot;billing-gateway&quot;</span>
                          <span className="tree-type">string</span>
                        </div>
                      )}
                      {matchesFilter('version 2.4.0') && (
                        <div className="tree-row">
                          <span className="tree-key">version</span>
                          <span className="tree-val-string">&quot;2.4.0&quot;</span>
                          <span className="tree-type">string</span>
                        </div>
                      )}
                      {matchesFilter('timeoutMs 3500') && (
                        <div className="tree-row">
                          <span className="tree-key">timeoutMs</span>
                          <span className="tree-val-number">3500</span>
                          <span className="tree-type">number</span>
                        </div>
                      )}
                      {matchesFilter('retries 3') && (
                        <div className="tree-row">
                          <span className="tree-key">retries</span>
                          <span className="tree-val-number">3</span>
                          <span className="tree-type">number</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {matchesFilter('features strictValidation localOnlyProcessing') && (
                <div>
                  <div className="tree-row" role="treeitem" aria-expanded={featuresExpanded} aria-selected="false">
                    <button
                      type="button"
                      className="tree-toggle"
                      onClick={() => setFeaturesExpanded((prev) => !prev)}
                      aria-label={featuresExpanded ? 'Collapse features object' : 'Expand features object'}
                    >
                      {featuresExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <span className="tree-key">features</span>
                    <span className="tree-type">object (2)</span>
                  </div>
                  {featuresExpanded && (
                    <div style={{ paddingLeft: 24 }}>
                      {matchesFilter('strictValidation true') && (
                        <div className="tree-row">
                          <span className="tree-key">strictValidation</span>
                          <span className="tree-val-bool">true</span>
                          <span className="tree-type">boolean</span>
                        </div>
                      )}
                      {matchesFilter('localOnlyProcessing true') && (
                        <div className="tree-row">
                          <span className="tree-key">localOnlyProcessing</span>
                          <span className="tree-val-bool">true</span>
                          <span className="tree-type">boolean</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'compare' && (
          <div
            id="preview-panel-compare"
            role="tabpanel"
            aria-labelledby="preview-tab-compare"
            className="preview-pane"
          >
            <div className="preview-toolbar">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-warning">2 changed</span>
                <span className="badge badge-success">1 added</span>
                <span className="badge">1 removed</span>
              </div>
              <span className="badge badge-accent">Structural Diff · Order-aware</span>
            </div>

            <div className="diff-grid">
              <div className="diff-panel">
                <div className="diff-panel-header">
                  <span>Left: previous.json</span>
                  <span>v2.3.1</span>
                </div>
                {COMPARE_LEFT.map((row) => (
                  <div
                    key={row.line}
                    className={`diff-line${
                      row.kind === 'removed'
                        ? ' diff-line-removed'
                        : row.kind === 'changed'
                          ? ' diff-line-changed'
                          : ''
                    }`}
                  >
                    <span style={{ opacity: 0.55 }}>{row.line}</span>
                    <span>{row.text}</span>
                  </div>
                ))}
              </div>

              <div className="diff-panel">
                <div className="diff-panel-header">
                  <span>Right: release.json</span>
                  <span>v2.4.0</span>
                </div>
                {COMPARE_RIGHT.map((row) => (
                  <div
                    key={row.line}
                    className={`diff-line${
                      row.kind === 'added'
                        ? ' diff-line-added'
                        : row.kind === 'changed'
                          ? ' diff-line-changed'
                          : ''
                    }`}
                  >
                    <span style={{ opacity: 0.55 }}>{row.line}</span>
                    <span>{row.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
