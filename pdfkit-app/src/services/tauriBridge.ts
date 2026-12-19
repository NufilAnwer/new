import type { SavedWorkflowDefinition } from '@jsondesk/pdf-core';

export interface PdfKitAppInfo {
  name: string;
  version: string;
  vendor: string;
  platform: string;
  arch: string;
}

export interface BinaryFileReadResult {
  path: string;
  fileName: string;
  bytesBase64: string;
  byteSize: number;
}

export interface BinaryFileWriteResult {
  path: string;
  fileName: string;
  bytesWritten: number;
}

export interface NativePdfInfo {
  pageCount: number;
  byteSize: number;
  isEncrypted: boolean;
  title: string | null;
  author: string | null;
  pdfVersion: string;
}

export interface NativeCompressResult {
  bytesBase64: string;
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
}

export interface RecentDocRecord {
  id: string;
  name: string;
  filePath: string | null;
  pageCount: number;
  byteSize: number;
  openedAtMs: number;
}

export interface RecentDocInput {
  name: string;
  filePath: string | null;
  pageCount: number;
  byteSize: number;
}

export interface OpenedLocalFile {
  name: string;
  filePath: string | null;
  bytes: Uint8Array;
  mimeType: string;
}

const RECENT_DOCS_STORAGE_KEY = 'pdfkit.recent_docs.v1';
const WORKFLOWS_STORAGE_KEY = 'pdfkit.workflows.v1';

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    '__TAURI_INTERNALS__' in window &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function invokeTauri<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export async function getPdfKitAppInfo(): Promise<PdfKitAppInfo> {
  if (isTauriRuntime()) {
    return invokeTauri<PdfKitAppInfo>('get_pdfkit_app_info');
  }
  return {
    name: 'PDFKit',
    version: '1.0.0',
    vendor: 'Nufil Labs',
    platform: typeof navigator !== 'undefined' ? navigator.platform || 'web' : 'web',
    arch: 'browser',
  };
}

export async function readBinaryFile(path: string): Promise<BinaryFileReadResult> {
  if (!isTauriRuntime()) {
    throw new Error('Direct disk path reading is only available in the PDFKit desktop app.');
  }
  return invokeTauri<BinaryFileReadResult>('read_binary_file', { path });
}

export async function writeBinaryFile(
  path: string,
  bytes: Uint8Array,
): Promise<BinaryFileWriteResult> {
  if (!isTauriRuntime()) {
    throw new Error('Direct disk path writing is only available in the PDFKit desktop app.');
  }
  const bytesBase64 = uint8ArrayToBase64(bytes);
  return invokeTauri<BinaryFileWriteResult>('write_binary_file', { path, bytesBase64 });
}

export async function inspectPdfNative(bytes: Uint8Array): Promise<NativePdfInfo | null> {
  if (!isTauriRuntime()) return null;
  const bytesBase64 = uint8ArrayToBase64(bytes);
  return invokeTauri<NativePdfInfo>('inspect_pdf_native', { bytesBase64 });
}

export async function compressPdfNative(bytes: Uint8Array): Promise<NativeCompressResult | null> {
  if (!isTauriRuntime()) return null;
  const bytesBase64 = uint8ArrayToBase64(bytes);
  return invokeTauri<NativeCompressResult>('compress_pdf_native', { bytesBase64 });
}

export async function listRecentDocs(): Promise<RecentDocRecord[]> {
  if (isTauriRuntime()) {
    return invokeTauri<RecentDocRecord[]>('list_recent_docs_cmd');
  }
  const list = safeReadStorage<RecentDocRecord[]>(RECENT_DOCS_STORAGE_KEY, []);
  return [...list].sort((a, b) => b.openedAtMs - a.openedAtMs);
}

export async function recordRecentDoc(input: RecentDocInput): Promise<RecentDocRecord> {
  if (isTauriRuntime()) {
    return invokeTauri<RecentDocRecord>('record_recent_doc_cmd', { input });
  }
  const now = Date.now();
  const list = safeReadStorage<RecentDocRecord[]>(RECENT_DOCS_STORAGE_KEY, []);
  const filtered = list.filter((item) => {
    if (item.filePath && input.filePath) return item.filePath !== input.filePath;
    return item.name !== input.name;
  });
  const record: RecentDocRecord = {
    id: `doc-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: input.name,
    filePath: input.filePath,
    pageCount: input.pageCount,
    byteSize: input.byteSize,
    openedAtMs: now,
  };
  const next = [record, ...filtered].slice(0, 20);
  safeWriteStorage(RECENT_DOCS_STORAGE_KEY, next);
  return record;
}

export async function removeRecentDoc(id: string): Promise<boolean> {
  if (isTauriRuntime()) {
    return invokeTauri<boolean>('remove_recent_doc_cmd', { id });
  }
  const list = safeReadStorage<RecentDocRecord[]>(RECENT_DOCS_STORAGE_KEY, []);
  const next = list.filter((item) => item.id !== id);
  const changed = next.length !== list.length;
  if (changed) safeWriteStorage(RECENT_DOCS_STORAGE_KEY, next);
  return changed;
}

export async function listWorkflows(): Promise<SavedWorkflowDefinition[]> {
  if (isTauriRuntime()) {
    return invokeTauri<SavedWorkflowDefinition[]>('list_workflows_cmd');
  }
  const list = safeReadStorage<SavedWorkflowDefinition[]>(WORKFLOWS_STORAGE_KEY, []);
  return [...list].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export async function saveWorkflow(
  workflow: SavedWorkflowDefinition,
): Promise<SavedWorkflowDefinition> {
  if (isTauriRuntime()) {
    return invokeTauri<SavedWorkflowDefinition>('save_workflow_cmd', { workflow });
  }
  const trimmedName = workflow.name.trim();
  if (!trimmedName) {
    throw new Error('Workflow name cannot be empty.');
  }
  const now = Date.now();
  const list = safeReadStorage<SavedWorkflowDefinition[]>(WORKFLOWS_STORAGE_KEY, []);
  const saved: SavedWorkflowDefinition = {
    ...workflow,
    id: workflow.id.trim() || `wf-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    createdAtMs: workflow.createdAtMs || now,
    updatedAtMs: now,
  };
  const idx = list.findIndex((item) => item.id === saved.id);
  const next = idx >= 0 ? list.map((item, i) => (i === idx ? saved : item)) : [saved, ...list];
  safeWriteStorage(WORKFLOWS_STORAGE_KEY, next);
  return saved;
}

export async function deleteWorkflow(id: string): Promise<boolean> {
  if (isTauriRuntime()) {
    return invokeTauri<boolean>('delete_workflow_cmd', { id });
  }
  const list = safeReadStorage<SavedWorkflowDefinition[]>(WORKFLOWS_STORAGE_KEY, []);
  const next = list.filter((item) => item.id !== id);
  const changed = next.length !== list.length;
  if (changed) safeWriteStorage(WORKFLOWS_STORAGE_KEY, next);
  return changed;
}

function guessMimeType(fileName: string, fallback: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return fallback;
}

function pickFilesViaBrowserInput(accept: string, multiple: boolean): Promise<OpenedLocalFile[]> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve([]);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.style.display = 'none';

    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.addEventListener('change', async () => {
      const files = Array.from(input.files ?? []);
      const results: OpenedLocalFile[] = [];
      for (const file of files) {
        const buffer = await file.arrayBuffer();
        results.push({
          name: file.name,
          filePath: null,
          bytes: new Uint8Array(buffer),
          mimeType: file.type || guessMimeType(file.name, 'application/octet-stream'),
        });
      }
      cleanup();
      resolve(results);
    });

    input.addEventListener('cancel', () => {
      cleanup();
      resolve([]);
    });

    document.body.appendChild(input);
    input.click();
  });
}

export async function openPdfFilesDialog(multiple = false): Promise<OpenedLocalFile[]> {
  if (isTauriRuntime()) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple,
      filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
    });
    if (!selected) return [];
    const paths = Array.isArray(selected) ? selected : [selected];
    const files: OpenedLocalFile[] = [];
    for (const filePath of paths) {
      const result = await readBinaryFile(filePath);
      files.push({
        name: result.fileName,
        filePath: result.path,
        bytes: base64ToUint8Array(result.bytesBase64),
        mimeType: 'application/pdf',
      });
    }
    return files;
  }
  return pickFilesViaBrowserInput('.pdf,application/pdf', multiple);
}

export async function openImageFilesDialog(multiple = true): Promise<OpenedLocalFile[]> {
  if (isTauriRuntime()) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple,
      filters: [{ name: 'Images (PNG, JPEG)', extensions: ['png', 'jpg', 'jpeg'] }],
    });
    if (!selected) return [];
    const paths = Array.isArray(selected) ? selected : [selected];
    const files: OpenedLocalFile[] = [];
    for (const filePath of paths) {
      const result = await readBinaryFile(filePath);
      files.push({
        name: result.fileName,
        filePath: result.path,
        bytes: base64ToUint8Array(result.bytesBase64),
        mimeType: guessMimeType(result.fileName, 'image/png'),
      });
    }
    return files;
  }
  return pickFilesViaBrowserInput('image/png,image/jpeg,.png,.jpg,.jpeg', multiple);
}

export async function saveBinaryFileDialog(
  defaultFileName: string,
  bytes: Uint8Array,
  filter: { name: string; extensions: string[]; mimeType: string } = {
    name: 'PDF Document',
    extensions: ['pdf'],
    mimeType: 'application/pdf',
  },
): Promise<{ saved: boolean; path: string | null; fileName: string }> {
  if (isTauriRuntime()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const targetPath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filter.name, extensions: filter.extensions }],
    });
    if (!targetPath) {
      return { saved: false, path: null, fileName: defaultFileName };
    }
    const written = await writeBinaryFile(targetPath, bytes);
    return { saved: true, path: written.path, fileName: written.fileName };
  }

  // Browser fallback via Blob object URL download
  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: filter.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = defaultFileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { saved: true, path: null, fileName: defaultFileName };
}

export async function openExternalUrl(url: string): Promise<void> {
  if (isTauriRuntime()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
    return;
  }
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
