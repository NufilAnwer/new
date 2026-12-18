import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownAZ,
  CheckCircle2,
  Clipboard,
  ClipboardPaste,
  Download,
  FileCode2,
  FolderOpen,
  Minimize2,
  Redo2,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  formatByteSize,
  formatJson,
  jsonToTypeScript,
  minifyJson,
  sortJsonKeys,
} from '@jsondesk/json-core';
import { useApp } from '../state/AppContext';
import { saveJsonFileAsDialog } from '../services/tauriBridge';
import {
  CodeMirrorJsonEditor,
  type CodeMirrorEditorHandle,
} from './CodeMirrorJsonEditor';

export function EditorView() {
  const {
    editorText,
    setEditorText,
    validation,
    fileName,
    isDirty,
    preferences,
    loadFileContent,
    openLocalFile,
    saveCurrentFile,
    saveFileAs,
    exportJson,
    canUse,
    setNav,
    showToast,
    workspaceWarning,
    clearWorkspaceWarning,
  } = useApp();

  const editorRef = useRef<CodeMirrorEditorHandle | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [tsModalOutput, setTsModalOutput] = useState<string | null>(null);

  const handleFormat = useCallback(() => {
    const res = formatJson(editorText, preferences.indent);
    if (!res.ok) {
      showToast(
        `Format failed${res.error.line ? ` (line ${res.error.line}, col ${res.error.column ?? 1})` : ''}: ${res.error.message}`,
        'error',
      );
      return;
    }
    setEditorText(res.output);
    showToast('Formatted JSON', 'success');
  }, [editorText, preferences.indent, setEditorText, showToast]);

  const handleMinify = useCallback(() => {
    const res = minifyJson(editorText);
    if (!res.ok) {
      showToast(`Minify failed: ${res.error.message}`, 'error');
      return;
    }
    setEditorText(res.output);
    showToast('Minified JSON', 'success');
  }, [editorText, setEditorText, showToast]);

  const handleSortKeys = useCallback(() => {
    if (!canUse('devUtilities')) {
      showToast('Sorting keys is a Pro developer utility.', 'info');
      setNav('upgrade');
      return;
    }
    const res = sortJsonKeys(editorText, preferences.indent);
    if (!res.ok) {
      showToast(`Sort keys failed: ${res.error.message}`, 'error');
      return;
    }
    setEditorText(res.output);
    showToast('Sorted object keys alphabetically', 'success');
  }, [canUse, editorText, preferences.indent, setEditorText, setNav, showToast]);

  const handleGenerateTs = useCallback(() => {
    if (!canUse('devUtilities')) {
      showToast('TypeScript type generation is a Pro developer utility.', 'info');
      setNav('upgrade');
      return;
    }
    const baseName = fileName.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_$]/g, '') || 'RootDocument';
    const rootName = baseName[0].toUpperCase() + baseName.slice(1);
    const res = jsonToTypeScript(editorText, rootName);
    if (!res.ok) {
      showToast(`Cannot generate types: ${res.error.message}`, 'error');
      return;
    }
    setTsModalOutput(res.output);
  }, [canUse, editorText, fileName, setNav, showToast]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(editorText);
      showToast('Copied JSON to clipboard', 'success');
    } catch {
      showToast('Clipboard access unavailable in this environment.', 'error');
    }
  }, [editorText, showToast]);

  const handlePaste = useCallback(async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        showToast('Clipboard is empty.', 'info');
        return;
      }
      setEditorText(clip);
      showToast('Pasted clipboard content into editor', 'success');
    } catch {
      showToast('Use Ctrl/Cmd+V directly inside the editor to paste.', 'info');
    }
  }, [setEditorText, showToast]);

  const handleClear = useCallback(() => {
    setEditorText('');
    showToast('Editor cleared', 'info');
  }, [setEditorText, showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'o') {
        e.preventDefault();
        void openLocalFile();
      } else if (key === 's' && e.shiftKey) {
        e.preventDefault();
        void saveFileAs();
      } else if (key === 's') {
        e.preventDefault();
        void saveCurrentFile();
      } else if (key === 'f' && e.shiftKey) {
        e.preventDefault();
        handleFormat();
      } else if (key === 'm' && e.shiftKey) {
        e.preventDefault();
        handleMinify();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFormat, handleMinify, openLocalFile, saveCurrentFile, saveFileAs]);

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      loadFileContent(text, file.name, null);
      showToast(`Loaded dropped file ${file.name}`, 'success');
    } catch {
      showToast('Unable to read dropped file.', 'error');
    }
  };

  const bytes = validation.status === 'valid' ? validation.stats.bytes : validation.bytes;
  const lines = validation.status === 'valid' ? validation.stats.lines : validation.lines;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <header className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Editor</h1>
          <span className="file-chip" title={fileName}>
            {fileName}
            {isDirty ? ' *' : ''}
          </span>
        </div>

        <div className="toolbar" role="toolbar" aria-label="Editor actions">
          <button type="button" className="btn btn-primary" onClick={handleFormat} title="Format JSON (Ctrl/Cmd+Shift+F)">
            <Sparkles size={14} /> Format
          </button>
          <button type="button" className="btn" onClick={handleMinify} title="Minify JSON (Ctrl/Cmd+Shift+M)">
            <Minimize2 size={14} /> Minify
          </button>

          <span className="toolbar-divider" aria-hidden="true" />

          <button type="button" className="btn" onClick={() => editorRef.current?.undo()} title="Undo (Ctrl/Cmd+Z)">
            <Undo2 size={14} /> Undo
          </button>
          <button type="button" className="btn" onClick={() => editorRef.current?.redo()} title="Redo (Ctrl/Cmd+Shift+Z)">
            <Redo2 size={14} /> Redo
          </button>
          <button type="button" className="btn" onClick={() => void handleCopy()} title="Copy all JSON">
            <Clipboard size={14} /> Copy
          </button>
          <button type="button" className="btn" onClick={() => void handlePaste()} title="Paste from clipboard">
            <ClipboardPaste size={14} /> Paste
          </button>
          <button type="button" className="btn btn-danger" onClick={handleClear} title="Clear editor">
            <Trash2 size={14} /> Clear
          </button>

          <span className="toolbar-divider" aria-hidden="true" />

          <button type="button" className="btn" onClick={() => void openLocalFile()} title="Open local JSON file (Ctrl/Cmd+O)">
            <FolderOpen size={14} /> Open
          </button>
          <button type="button" className="btn" onClick={() => void saveCurrentFile()} title="Save file (Ctrl/Cmd+S)">
            <Save size={14} /> Save
          </button>
          <button type="button" className="btn" onClick={() => void saveFileAs()} title="Save As (Ctrl/Cmd+Shift+S)">
            Save As
          </button>
          <button type="button" className="btn" onClick={() => void exportJson('minified')} title="Export minified .json">
            <Download size={14} /> Export Min
          </button>

          <span className="toolbar-divider" aria-hidden="true" />

          <button
            type="button"
            className="btn"
            onClick={handleSortKeys}
            title="Pro: Recursively sort object keys"
          >
            <ArrowDownAZ size={14} /> Sort Keys
            {!canUse('devUtilities') && <span className="badge badge-pro">Pro</span>}
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleGenerateTs}
            title="Pro: Generate TypeScript interfaces"
          >
            <FileCode2 size={14} /> To TS
            {!canUse('devUtilities') && <span className="badge badge-pro">Pro</span>}
          </button>
        </div>
      </header>

      {workspaceWarning && (
        <div className="warning-banner" role="alert">
          <span>{workspaceWarning}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearWorkspaceWarning}>
            <X size={14} /> Dismiss
          </button>
        </div>
      )}

      {validation.status === 'invalid' && (
        <div className="error-banner" role="alert" data-testid="validation-error-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={15} />
            <span>
              <strong>Invalid JSON</strong>
              {validation.error.line !== null &&
                ` at Line ${validation.error.line}, Column ${validation.error.column ?? 1}`}
              : {validation.error.message}
            </span>
          </div>
          <span style={{ fontSize: 11.5, opacity: 0.85 }}>Your input is preserved safely</span>
        </div>
      )}

      <div
        className={`editor-stage ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => void handleDrop(e)}
      >
        <CodeMirrorJsonEditor
          ref={editorRef}
          value={editorText}
          onChange={setEditorText}
          theme={preferences.theme}
          fontSize={preferences.fontSize}
          indent={preferences.indent}
          wordWrap={preferences.wordWrap}
        />
      </div>

      <footer className="status-bar" aria-label="Document status">
        <div className="status-group">
          {validation.status === 'valid' && (
            <span className="badge badge-success" data-testid="validation-status">
              <CheckCircle2 size={12} /> Valid JSON ({validation.stats.rootType})
            </span>
          )}
          {validation.status === 'empty' && (
            <span className="badge badge-neutral" data-testid="validation-status">
              Empty Document
            </span>
          )}
          {validation.status === 'invalid' && (
            <span className="badge badge-danger" data-testid="validation-status">
              <AlertTriangle size={12} /> Syntax Error
              {validation.error.line ? ` (Ln ${validation.error.line}, Col ${validation.error.column ?? 1})` : ''}
            </span>
          )}
          <span>Size: {formatByteSize(bytes)}</span>
          <span>Lines: {lines}</span>
          {validation.status === 'valid' && (
            <>
              <span>Nodes: {validation.stats.nodeCount}</span>
              <span>Depth: {validation.stats.maxDepth}</span>
            </>
          )}
        </div>
        <div className="status-group">
          <span>Indent: {preferences.indent === '\t' ? 'Tab' : `${preferences.indent} spaces`}</span>
          <span>Shortcuts: Ctrl/Cmd+O · S · Shift+F · Shift+M</span>
        </div>
      </footer>

      {tsModalOutput !== null && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Generated TypeScript types">
          <div className="modal-card">
            <div className="modal-header">
              <strong>Generated TypeScript Interfaces</strong>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    void navigator.clipboard?.writeText(tsModalOutput);
                    showToast('Copied TypeScript types', 'success');
                  }}
                >
                  <Clipboard size={13} /> Copy
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const tsName = `${fileName.replace(/\.[^.]+$/, '') || 'types'}.ts`;
                    void saveJsonFileAsDialog(tsName, tsModalOutput, 'text/typescript');
                  }}
                >
                  <Download size={13} /> Export .ts
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setTsModalOutput(null)}>
                  <X size={13} /> Close
                </button>
              </div>
            </div>
            <div className="modal-body">
              <pre className="mono" style={{ margin: 0, fontSize: 12.5, whiteSpace: 'pre-wrap' }}>
                {tsModalOutput}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
