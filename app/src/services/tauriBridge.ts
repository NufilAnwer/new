export interface AppRuntimeInfo {
  name: string;
  version: string;
  vendor: string;
  platform: string;
  arch: string;
  runtime: 'tauri' | 'web-preview';
}

export interface OpenedFileResult {
  path: string | null;
  fileName: string;
  content: string;
}

export interface SavedFileResult {
  path: string | null;
  fileName: string;
  bytesWritten: number;
}

export interface WorkspaceRecord {
  id: string;
  name: string;
  filePath: string | null;
  contentSnapshot: string;
  compareRightSnapshot: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface WorkspaceSaveInput {
  id?: string | null;
  name: string;
  filePath: string | null;
  contentSnapshot: string;
  compareRightSnapshot?: string | null;
}

export interface WorkspaceReopenResult {
  workspace: WorkspaceRecord;
  resolvedContent: string;
  linkedFileFound: boolean;
  recoveredFromSnapshot: boolean;
  warning: string | null;
}

const WEB_WORKSPACES_STORAGE_KEY = 'jsondesk.workspaces.v1';

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

export async function getAppRuntimeInfo(): Promise<AppRuntimeInfo> {
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const info = await invoke<Omit<AppRuntimeInfo, 'runtime'>>('get_app_info');
      return { ...info, runtime: 'tauri' };
    } catch {
      // Fallback below
    }
  }
  return {
    name: 'JSONDesk',
    version: '1.0.0',
    vendor: 'Nufil Labs',
    platform: typeof navigator !== 'undefined' ? navigator.platform || 'browser' : 'node',
    arch: 'unknown',
    runtime: 'web-preview',
  };
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (isTauriRuntime()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
    return;
  }
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function openJsonFileDialog(): Promise<OpenedFileResult | null> {
  if (isTauriRuntime()) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const { invoke } = await import('@tauri-apps/api/core');
    const selected = await open({
      multiple: false,
      title: 'Open JSON File',
      filters: [{ name: 'JSON Files', extensions: ['json', 'geojson', 'webmanifest', 'txt'] }],
    });
    if (!selected || Array.isArray(selected)) return null;
    const res = await invoke<{ path: string; fileName: string; content: string }>(
      'read_json_file',
      { path: selected },
    );
    return {
      path: res.path,
      fileName: res.fileName,
      content: res.content,
    };
  }

  // Browser / preview fallback using native file picker
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,.txt';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const content = await file.text();
      resolve({ path: null, fileName: file.name, content });
    };
    input.click();
  });
}

export async function saveJsonFileToPath(
  path: string,
  content: string,
): Promise<SavedFileResult> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    const res = await invoke<{ path: string; fileName: string; bytesWritten: number }>(
      'write_json_file',
      { path, content },
    );
    return res;
  }
  triggerBrowserDownload(path || 'document.json', content, 'application/json');
  return {
    path,
    fileName: path || 'document.json',
    bytesWritten: new TextEncoder().encode(content).length,
  };
}

export async function saveJsonFileAsDialog(
  suggestedName: string,
  content: string,
  mimeType = 'application/json',
): Promise<SavedFileResult | null> {
  if (isTauriRuntime()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const { invoke } = await import('@tauri-apps/api/core');
    const isTs = suggestedName.endsWith('.ts');
    const targetPath = await save({
      title: 'Save File',
      defaultPath: suggestedName,
      filters: isTs
        ? [{ name: 'TypeScript', extensions: ['ts'] }]
        : [{ name: 'JSON Files', extensions: ['json'] }],
    });
    if (!targetPath) return null;
    return invoke<{ path: string; fileName: string; bytesWritten: number }>(
      'write_json_file',
      { path: targetPath, content },
    );
  }

  triggerBrowserDownload(suggestedName, content, mimeType);
  return {
    path: null,
    fileName: suggestedName,
    bytesWritten: new TextEncoder().encode(content).length,
  };
}

function triggerBrowserDownload(fileName: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

// --- Workspace Persistence (Tauri Rust backend with Web localStorage fallback) ---

function readWebWorkspaces(): WorkspaceRecord[] {
  try {
    const raw = globalThis.localStorage?.getItem(WEB_WORKSPACES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Workspace registry is not an array');
    }
    return (parsed as WorkspaceRecord[]).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    throw new Error(
      'Local workspace storage appears invalid or corrupted. You can reset or save a new workspace safely.',
    );
  }
}

function writeWebWorkspaces(records: WorkspaceRecord[]): void {
  globalThis.localStorage?.setItem(WEB_WORKSPACES_STORAGE_KEY, JSON.stringify(records));
}

export async function listWorkspaces(): Promise<WorkspaceRecord[]> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke<WorkspaceRecord[]>('list_workspaces_cmd');
  }
  return readWebWorkspaces();
}

export async function saveWorkspaceRecord(
  input: WorkspaceSaveInput,
): Promise<WorkspaceRecord> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke<WorkspaceRecord>('save_workspace_cmd', { input });
  }

  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Workspace name cannot be empty.');

  let list: WorkspaceRecord[] = [];
  try {
    list = readWebWorkspaces();
  } catch {
    list = [];
  }

  const now = Date.now();
  const id = input.id?.trim() || `ws-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const existingIdx = list.findIndex((item) => item.id === id);

  let record: WorkspaceRecord;
  if (existingIdx >= 0) {
    record = {
      ...list[existingIdx],
      name: cleanName,
      filePath: input.filePath?.trim() || null,
      contentSnapshot: input.contentSnapshot,
      compareRightSnapshot: input.compareRightSnapshot ?? null,
      updatedAtMs: now,
    };
    list[existingIdx] = record;
  } else {
    record = {
      id,
      name: cleanName,
      filePath: input.filePath?.trim() || null,
      contentSnapshot: input.contentSnapshot,
      compareRightSnapshot: input.compareRightSnapshot ?? null,
      createdAtMs: now,
      updatedAtMs: now,
    };
    list.unshift(record);
  }

  list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  writeWebWorkspaces(list);
  return record;
}

export async function reopenWorkspaceRecord(id: string): Promise<WorkspaceReopenResult> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke<WorkspaceReopenResult>('reopen_workspace_cmd', { id });
  }

  const list = readWebWorkspaces();
  const idx = list.findIndex((item) => item.id === id);
  if (idx < 0) {
    throw new Error(`Workspace '${id}' was not found.`);
  }

  const updated: WorkspaceRecord = {
    ...list[idx],
    updatedAtMs: Date.now(),
  };
  list[idx] = updated;
  list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  writeWebWorkspaces(list);

  if (updated.filePath) {
    // In browser preview, linked local disk paths cannot be directly read silently;
    // transparently recover the saved snapshot and notify the user.
    return {
      workspace: updated,
      resolvedContent: updated.contentSnapshot,
      linkedFileFound: false,
      recoveredFromSnapshot: true,
      warning: `Linked file "${updated.filePath}" is unavailable in this environment. Recovered your saved workspace snapshot.`,
    };
  }

  return {
    workspace: updated,
    resolvedContent: updated.contentSnapshot,
    linkedFileFound: false,
    recoveredFromSnapshot: false,
    warning: null,
  };
}

export async function deleteWorkspaceRecord(id: string): Promise<boolean> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke<boolean>('delete_workspace_cmd', { id });
  }

  const list = readWebWorkspaces();
  const filtered = list.filter((item) => item.id !== id);
  writeWebWorkspaces(filtered);
  return filtered.length < list.length;
}
