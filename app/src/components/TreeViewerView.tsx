import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clipboard,
  Crown,
  Link2,
  Search,
  X,
} from 'lucide-react';
import {
  buildJsonTree,
  collectAllExpandableIds,
  searchJsonTree,
  serializeNodeValue,
  type JsonTreeNode,
} from '@jsondesk/json-core';
import { useApp } from '../state/AppContext';

export function TreeViewerView() {
  const { validation, canUse, setNav, showToast } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(['$']));

  const tree = useMemo(() => {
    if (validation.status !== 'valid') return null;
    return buildJsonTree(validation.value);
  }, [validation]);

  const canSearch = canUse('advancedTree');
  const canCopyPath = canUse('propertyPathCopy');

  const searchResult = useMemo(() => {
    if (!tree || !canSearch || !searchQuery.trim()) return null;
    return searchJsonTree(tree, searchQuery);
  }, [tree, canSearch, searchQuery]);

  // Expand root + first level by default when document updates
  useEffect(() => {
    if (!tree) return;
    const initial = new Set<string>(['$']);
    for (const child of tree.children) {
      if (child.children.length > 0) initial.add(child.id);
    }
    setExpandedIds(initial);
  }, [tree]);

  const toggleNode = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    if (!tree) return;
    setExpandedIds(new Set(collectAllExpandableIds(tree)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set(['$']));
  };

  const handleCopyValue = async (node: JsonTreeNode) => {
    try {
      await navigator.clipboard.writeText(serializeNodeValue(node.value));
      showToast(`Copied value for ${node.key}`, 'success');
    } catch {
      showToast('Clipboard unavailable.', 'error');
    }
  };

  const handleCopyPath = async (node: JsonTreeNode) => {
    if (!canCopyPath) {
      showToast('Copying property paths is a Pro feature.', 'info');
      setNav('upgrade');
      return;
    }
    try {
      await navigator.clipboard.writeText(node.path);
      showToast(`Copied path: ${node.path}`, 'success');
    } catch {
      showToast('Clipboard unavailable.', 'error');
    }
  };

  const renderNode = (node: JsonTreeNode) => {
    if (searchResult && !searchResult.visibleIds.has(node.id)) {
      return null;
    }

    const hasChildren = node.children.length > 0;
    const isExpanded = searchResult
      ? searchResult.expandedIds.has(node.id) || expandedIds.has(node.id)
      : expandedIds.has(node.id);
    const isMatched = Boolean(searchResult?.matchedIds.has(node.id));

    return (
      <div key={node.id} role="treeitem" aria-expanded={hasChildren ? isExpanded : undefined}>
        <div
          className={`tree-row ${isMatched ? 'matched' : ''}`}
          style={{ paddingLeft: `${node.depth * 18 + 8}px` }}
          data-testid={`tree-node-${node.id}`}
        >
          <div className="tree-left mono">
            {hasChildren ? (
              <button
                type="button"
                className="tree-toggle"
                onClick={() => toggleNode(node.id)}
                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.key}`}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span style={{ width: 20, display: 'inline-block' }} />
            )}

            {node.index !== null ? (
              <span className="tree-index">[{node.index}]</span>
            ) : (
              <span className="tree-key">{node.key}</span>
            )}

            <span style={{ color: 'var(--text-muted)' }}>:</span>

            {node.type === 'object' || node.type === 'array' ? (
              <span className="tree-val-container">{node.preview}</span>
            ) : (
              <span className={`tree-val-${node.type}`}>{node.preview}</span>
            )}

            <span className="badge badge-neutral" style={{ fontSize: 10 }}>
              {node.type}
            </span>
          </div>

          <div className="tree-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void handleCopyValue(node)}
              title="Copy value"
            >
              <Clipboard size={12} /> Value
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void handleCopyPath(node)}
              title={canCopyPath ? `Copy path (${node.path})` : 'Pro feature: Copy property path'}
            >
              <Link2 size={12} /> Path
              {!canCopyPath && <span className="badge badge-pro">Pro</span>}
            </button>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div role="group">{node.children.map((child) => renderNode(child))}</div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <header className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Tree Viewer</h1>
          {validation.status === 'valid' && (
            <span className="badge badge-neutral">
              {validation.stats.nodeCount} nodes · depth {validation.stats.maxDepth}
            </span>
          )}
        </div>

        <div className="toolbar">
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 9, color: 'var(--text-muted)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: 30, width: 220 }}
              placeholder={canSearch ? 'Search keys, values, paths...' : 'Search tree (Pro)'}
              value={searchQuery}
              disabled={!canSearch}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search JSON tree"
            />
            {searchQuery && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ position: 'absolute', right: 3 }}
                onClick={() => setSearchQuery('')}
                aria-label="Clear tree search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {!canSearch && (
            <button type="button" className="btn btn-pro btn-sm" onClick={() => setNav('upgrade')}>
              <Crown size={13} /> Unlock Search & Paths
            </button>
          )}

          <button type="button" className="btn" onClick={expandAll} disabled={!tree}>
            <ChevronsUpDown size={14} /> Expand All
          </button>
          <button type="button" className="btn" onClick={collapseAll} disabled={!tree}>
            <ChevronsDownUp size={14} /> Collapse All
          </button>
        </div>
      </header>

      {searchResult && (
        <div className="status-bar" style={{ borderTop: 'none', borderBottom: '1px solid var(--border-subtle)' }}>
          <span>
            Tree search: <strong>{searchResult.matchCount}</strong>{' '}
            {searchResult.matchCount === 1 ? 'match' : 'matches'} for &ldquo;{searchQuery}&rdquo;
          </span>
        </div>
      )}

      {!tree ? (
        <div className="view-scroll">
          <div className="card pro-gate">
            <h2>{validation.status === 'empty' ? 'No JSON to inspect yet' : 'Fix JSON syntax to view tree'}</h2>
            <p>
              {validation.status === 'invalid'
                ? `Line ${validation.error.line ?? '?'}, Column ${validation.error.column ?? '?'}: ${validation.error.message}`
                : 'Enter or open a JSON file in the Editor to inspect its hierarchical tree structure.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setNav('editor')}>
              Return to Editor
            </button>
          </div>
        </div>
      ) : (
        <div className="tree-container" role="tree" aria-label="JSON Tree Viewer">
          {renderNode(tree)}
        </div>
      )}
    </div>
  );
}
