import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Crown,
  FileInput,
  Sparkles,
} from 'lucide-react';
import {
  compareJson,
  formatJson,
  validateJson,
  type DiffKind,
  type JsonValue,
} from '@jsondesk/json-core';
import { useApp } from '../state/AppContext';

type FilterKind = 'all' | DiffKind;

function renderCompactValue(val: JsonValue | undefined): string {
  if (val === undefined) return '—';
  const str = JSON.stringify(val);
  return str.length > 90 ? `${str.slice(0, 87)}...` : str;
}

export function CompareView() {
  const {
    editorText,
    compareLeft,
    setCompareLeft,
    compareRight,
    setCompareRight,
    preferences,
    canUse,
    setNav,
    showToast,
  } = useApp();

  const [filter, setFilter] = useState<FilterKind>('all');

  const leftVal = useMemo(() => validateJson(compareLeft), [compareLeft]);
  const rightVal = useMemo(() => validateJson(compareRight), [compareRight]);

  const diffResult = useMemo(() => {
    if (leftVal.status !== 'valid' || rightVal.status !== 'valid') return null;
    return compareJson(leftVal.value, rightVal.value);
  }, [leftVal, rightVal]);

  if (!canUse('compare')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <header className="view-header">
          <div className="view-title-group">
            <h1 className="view-title">Structural JSON Compare</h1>
            <span className="badge badge-pro">Pro Feature</span>
          </div>
        </header>
        <div className="view-scroll">
          <div className="card pro-gate">
            <Crown size={28} color="var(--pro)" />
            <h2>Compare two JSON documents structurally</h2>
            <p>
              Inspect added properties, removed keys, modified values, nested object changes, and
              array diffs side by side — completely offline.
            </p>
            <button type="button" className="btn btn-pro" onClick={() => setNav('upgrade')}>
              <Crown size={14} /> Upgrade to JSONDesk Pro ($9.99 one-time)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleFormatBoth = () => {
    const fLeft = formatJson(compareLeft, preferences.indent);
    const fRight = formatJson(compareRight, preferences.indent);
    if (fLeft.ok) setCompareLeft(fLeft.output);
    if (fRight.ok) setCompareRight(fRight.output);
    if (!fLeft.ok || !fRight.ok) {
      showToast('One or both documents contain syntax errors.', 'error');
    } else {
      showToast('Formatted both documents', 'success');
    }
  };

  const handleSwap = () => {
    const tmp = compareLeft;
    setCompareLeft(compareRight);
    setCompareRight(tmp);
    showToast('Swapped left and right documents', 'info');
  };

  const filteredEntries =
    diffResult?.entries.filter((e) => (filter === 'all' ? true : e.kind === filter)) ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <header className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Compare</h1>
          {diffResult && (
            <span className={`badge ${diffResult.summary.identical ? 'badge-success' : 'badge-warning'}`}>
              {diffResult.summary.identical
                ? 'Documents Identical'
                : `${diffResult.summary.totalChanges} structural ${diffResult.summary.totalChanges === 1 ? 'change' : 'changes'}`}
            </span>
          )}
        </div>

        <div className="toolbar">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setCompareLeft(editorText);
              showToast('Loaded active editor document into Left pane', 'success');
            }}
          >
            <FileInput size={14} /> Load Editor → Left
          </button>
          <button type="button" className="btn" onClick={handleSwap}>
            <ArrowLeftRight size={14} /> Swap
          </button>
          <button type="button" className="btn btn-primary" onClick={handleFormatBoth}>
            <Sparkles size={14} /> Format Both
          </button>
        </div>
      </header>

      <div className="compare-layout">
        <div className="compare-editors">
          <div className="compare-pane">
            <div className="compare-pane-bar">
              <span>Left (Baseline)</span>
              <span className={`badge ${leftVal.status === 'valid' ? 'badge-success' : 'badge-danger'}`}>
                {leftVal.status === 'valid'
                  ? 'Valid'
                  : leftVal.status === 'empty'
                    ? 'Empty'
                    : `Error Ln ${leftVal.error.line ?? '?'}`}
              </span>
            </div>
            <textarea
              className="compare-textarea mono"
              value={compareLeft}
              onChange={(e) => setCompareLeft(e.target.value)}
              spellCheck={false}
              aria-label="Left JSON document"
            />
          </div>

          <div className="compare-pane">
            <div className="compare-pane-bar">
              <span>Right (Target)</span>
              <span className={`badge ${rightVal.status === 'valid' ? 'badge-success' : 'badge-danger'}`}>
                {rightVal.status === 'valid'
                  ? 'Valid'
                  : rightVal.status === 'empty'
                    ? 'Empty'
                    : `Error Ln ${rightVal.error.line ?? '?'}`}
              </span>
            </div>
            <textarea
              className="compare-textarea mono"
              value={compareRight}
              onChange={(e) => setCompareRight(e.target.value)}
              spellCheck={false}
              aria-label="Right JSON document"
            />
          </div>
        </div>

        <div className="diff-results" data-testid="compare-results">
          {diffResult ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-success">+{diffResult.summary.added} Added</span>
                  <span className="badge badge-danger">-{diffResult.summary.removed} Removed</span>
                  <span className="badge badge-warning">~{diffResult.summary.modified} Modified</span>
                  <span className="badge badge-pro">⇄{diffResult.summary.typeChanged} Type Changed</span>
                  <span className="badge badge-neutral">={diffResult.summary.unchanged} Unchanged</span>
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                  {(['all', 'added', 'removed', 'modified', 'type_changed'] as FilterKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`btn btn-sm ${filter === k ? 'btn-primary' : ''}`}
                      onClick={() => setFilter(k)}
                    >
                      {k === 'all' ? 'All' : k.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {diffResult.summary.identical ? (
                <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={18} color="var(--success)" />
                  <span>No structural differences found. Both JSON documents are deeply equal.</span>
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="card">No differences match the selected filter.</div>
              ) : (
                filteredEntries.map((entry) => (
                  <div key={entry.id} className={`diff-item ${entry.kind}`}>
                    <div>
                      <span
                        className={`badge ${
                          entry.kind === 'added'
                            ? 'badge-success'
                            : entry.kind === 'removed'
                              ? 'badge-danger'
                              : entry.kind === 'modified'
                                ? 'badge-warning'
                                : 'badge-pro'
                        }`}
                      >
                        {entry.kind === 'added'
                          ? '+ ADDED'
                          : entry.kind === 'removed'
                            ? '- REMOVED'
                            : entry.kind === 'modified'
                              ? '~ MODIFIED'
                              : '⇄ TYPE'}
                      </span>
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="mono" style={{ fontWeight: 600, color: 'var(--json-key)' }}>
                        {entry.path}
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 2 }}>
                        {entry.summary}
                      </div>
                      <div
                        className="mono"
                        style={{
                          display: 'flex',
                          gap: 14,
                          flexWrap: 'wrap',
                          fontSize: 11.5,
                          marginTop: 4,
                          color: 'var(--text-muted)',
                        }}
                      >
                        {entry.leftValue !== undefined && (
                          <span>Left: {renderCompactValue(entry.leftValue)}</span>
                        )}
                        {entry.rightValue !== undefined && (
                          <span>Right: {renderCompactValue(entry.rightValue)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          ) : (
            <div className="card">
              Fix syntax errors in both Left and Right JSON panes to compute structural differences.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
