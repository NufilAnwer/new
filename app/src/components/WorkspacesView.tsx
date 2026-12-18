import React, { useState } from 'react';
import {
  Clock,
  Crown,
  FolderOpen,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../state/AppContext';

export function WorkspacesView() {
  const {
    workspaces,
    activeWorkspaceId,
    fileName,
    filePath,
    canUse,
    setNav,
    saveCurrentAsWorkspace,
    openWorkspace,
    removeWorkspace,
    refreshWorkspaces,
  } = useApp();

  const [newName, setNewName] = useState(() => fileName.replace(/\.json$/i, '') || 'My Workspace');

  if (!canUse('savedWorkspaces')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <header className="view-header">
          <div className="view-title-group">
            <h1 className="view-title">Workspaces</h1>
            <span className="badge badge-pro">Pro Feature</span>
          </div>
        </header>
        <div className="view-scroll">
          <div className="card pro-gate">
            <Crown size={28} color="var(--pro)" />
            <h2>Save and reopen JSON workspaces locally</h2>
            <p>
              Keep named project snapshots, linked local files, and compare pairs ready to reopen
              in one click — with automatic snapshot recovery if a file moves on disk.
            </p>
            <button type="button" className="btn btn-pro" onClick={() => setNav('upgrade')}>
              <Crown size={14} /> Upgrade to JSONDesk Pro ($9.99 one-time)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await saveCurrentAsWorkspace(newName.trim(), null);
    setNewName('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <header className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Workspaces</h1>
          <span className="badge badge-neutral">{workspaces.length} saved locally</span>
        </div>
        <div className="toolbar">
          {activeWorkspace && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void saveCurrentAsWorkspace(activeWorkspace.name, activeWorkspace.id)}
            >
              <Save size={14} /> Update &ldquo;{activeWorkspace.name}&rdquo;
            </button>
          )}
          <button type="button" className="btn" onClick={() => void refreshWorkspaces()}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      <div className="view-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <form className="card" onSubmit={(e) => void handleCreate(e)}>
          <h2 style={{ margin: '0 0 8px', fontSize: 14 }}>Save Current Document as Workspace</h2>
          <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)', fontSize: 12.5 }}>
            Stores your current editor JSON, compare target, and optional local file path safely on
            this machine. If a linked file is later moved or deleted, JSONDesk automatically recovers
            your saved snapshot.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input"
              style={{ flex: '1 1 240px' }}
              placeholder="Workspace name (e.g., Stripe Webhook Payload)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              aria-label="New workspace name"
            />
            <button type="submit" className="btn btn-primary" disabled={!newName.trim()}>
              <Plus size={14} /> Save Workspace
            </button>
          </div>
          {filePath && (
            <div className="mono" style={{ marginTop: 8, fontSize: 11.5, color: 'var(--text-muted)' }}>
              Linked file: {filePath}
            </div>
          )}
        </form>

        <div>
          <h2 style={{ margin: '0 0 10px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Recent Workspaces
          </h2>
          {workspaces.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-secondary)' }}>
              No saved workspaces yet. Save your active JSON document above to build your workspace
              library.
            </div>
          ) : (
            <div className="card-grid">
              {workspaces.map((ws) => {
                const isActive = ws.id === activeWorkspaceId;
                return (
                  <div
                    key={ws.id}
                    className="card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                      borderColor: isActive ? 'var(--accent)' : undefined,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 14 }}>{ws.name}</strong>
                        {isActive && <span className="badge badge-success">Active</span>}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 11.5,
                          color: 'var(--text-muted)',
                          marginTop: 4,
                        }}
                      >
                        <Clock size={12} />
                        <span>Updated {new Date(ws.updatedAtMs).toLocaleString()}</span>
                      </div>
                      {ws.filePath && (
                        <div
                          className="mono"
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            marginTop: 6,
                            wordBreak: 'break-all',
                          }}
                        >
                          {ws.filePath}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => void openWorkspace(ws.id)}
                      >
                        <FolderOpen size={13} /> Reopen
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => void removeWorkspace(ws.id)}
                        aria-label={`Delete workspace ${ws.name}`}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
