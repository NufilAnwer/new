import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createPdfKitEntitlementServiceFromEnv,
  type PdfKitEntitlementService,
  type PdfKitFeatureKey,
  type PdfKitLicenseSnapshot,
} from '@jsondesk/licensing';
import {
  createSamplePdf,
  inspectPdf,
  type PdfDocumentMetadata,
  type SavedWorkflowDefinition,
} from '@jsondesk/pdf-core';
import {
  base64ToUint8Array,
  deleteWorkflow,
  getPdfKitAppInfo,
  isTauriRuntime,
  listRecentDocs,
  listWorkflows,
  openPdfFilesDialog,
  readBinaryFile,
  recordRecentDoc,
  removeRecentDoc,
  saveBinaryFileDialog,
  saveWorkflow,
  type PdfKitAppInfo,
  type RecentDocRecord,
} from '../services/tauriBridge.ts';

export type PdfKitNav =
  | 'library'
  | 'viewer'
  | 'merge'
  | 'split'
  | 'compress'
  | 'images'
  | 'workflows'
  | 'settings'
  | 'upgrade';

export type PdfKitTheme = 'dark' | 'light';

export interface PdfKitPreferences {
  theme: PdfKitTheme;
  defaultZoom: number;
  showThumbnails: boolean;
}

export interface ActivePdfDocument {
  name: string;
  filePath: string | null;
  bytes: Uint8Array;
  metadata: PdfDocumentMetadata;
  revision: number;
}

export interface PdfKitToast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const PREFS_STORAGE_KEY = 'pdfkit.preferences.v1';

const DEFAULT_PREFERENCES: PdfKitPreferences = {
  theme: 'dark',
  defaultZoom: 1.15,
  showThumbnails: true,
};

function loadStoredPreferences(): PdfKitPreferences {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_PREFERENCES;
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<PdfKitPreferences>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      defaultZoom:
        typeof parsed.defaultZoom === 'number' && parsed.defaultZoom >= 0.5 && parsed.defaultZoom <= 2.5
          ? parsed.defaultZoom
          : DEFAULT_PREFERENCES.defaultZoom,
      showThumbnails:
        typeof parsed.showThumbnails === 'boolean'
          ? parsed.showThumbnails
          : DEFAULT_PREFERENCES.showThumbnails,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export interface PdfKitContextValue {
  nav: PdfKitNav;
  setNav: (nav: PdfKitNav) => void;
  activeDoc: ActivePdfDocument | null;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  selectedPages: number[];
  setSelectedPages: (pages: number[]) => void;
  togglePageSelection: (page: number) => void;
  clearSelectedPages: () => void;
  showThumbnails: boolean;
  setShowThumbnails: (show: boolean) => void;
  isProcessing: boolean;
  progressPercent: number;
  progressLabel: string;
  errorBanner: string | null;
  clearErrorBanner: () => void;
  setErrorBanner: (msg: string | null) => void;
  recentDocs: RecentDocRecord[];
  workflows: SavedWorkflowDefinition[];
  preferences: PdfKitPreferences;
  updatePreferences: (patch: Partial<PdfKitPreferences>) => void;
  entitlementService: PdfKitEntitlementService;
  license: PdfKitLicenseSnapshot;
  canUse: (feature: PdfKitFeatureKey) => boolean;
  toast: PdfKitToast | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  appInfo: PdfKitAppInfo;
  openPdfBytes: (
    name: string,
    bytes: Uint8Array,
    filePath?: string | null,
    switchToViewer?: boolean,
  ) => Promise<boolean>;
  updateActivePdfBytes: (bytes: Uint8Array, nextName?: string) => Promise<boolean>;
  openLocalPdfDialog: () => Promise<void>;
  loadSampleDocument: (switchToViewer?: boolean) => Promise<void>;
  reopenRecentDoc: (doc: RecentDocRecord) => Promise<void>;
  deleteRecentDoc: (id: string) => Promise<void>;
  exportCurrentPdf: () => Promise<void>;
  saveWorkflowDefinition: (workflow: SavedWorkflowDefinition) => Promise<SavedWorkflowDefinition>;
  deleteWorkflowDefinition: (id: string) => Promise<void>;
  runTask: <T>(
    label: string,
    fn: (onProgress: (percent: number, label?: string) => void) => Promise<T>,
  ) => Promise<T | null>;
}

const PdfKitContext = createContext<PdfKitContextValue | null>(null);

export interface PdfKitProviderProps {
  children: React.ReactNode;
  entitlementService?: PdfKitEntitlementService;
  initialNav?: PdfKitNav;
}

export const PdfKitProvider: React.FC<PdfKitProviderProps> = ({
  children,
  entitlementService: injectedService,
  initialNav = 'viewer',
}) => {
  const entitlementService = useMemo(
    () =>
      injectedService ??
      createPdfKitEntitlementServiceFromEnv(
        (import.meta.env ?? {}) as Record<string, string | undefined>,
      ),
    [injectedService],
  );

  const [nav, setNav] = useState<PdfKitNav>(initialNav);
  const [preferences, setPreferences] = useState<PdfKitPreferences>(loadStoredPreferences);
  const [activeDoc, setActiveDoc] = useState<ActivePdfDocument | null>(null);
  const [currentPage, setCurrentPageState] = useState<number>(1);
  const [zoom, setZoomState] = useState<number>(() => loadStoredPreferences().defaultZoom);
  const [selectedPages, setSelectedPagesState] = useState<number[]>([]);
  const [showThumbnails, setShowThumbnails] = useState<boolean>(
    () => loadStoredPreferences().showThumbnails,
  );
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [recentDocs, setRecentDocs] = useState<RecentDocRecord[]>([]);
  const [workflows, setWorkflows] = useState<SavedWorkflowDefinition[]>([]);
  const [license, setLicense] = useState<PdfKitLicenseSnapshot>(() =>
    entitlementService.getSnapshot(),
  );
  const [toast, setToast] = useState<PdfKitToast | null>(null);
  const [appInfo, setAppInfo] = useState<PdfKitAppInfo>({
    name: 'PDFKit',
    version: '1.0.0',
    vendor: 'Nufil Labs',
    platform: 'desktop',
    arch: 'local',
  });

  const toastTimerRef = useRef<number | null>(null);
  const revisionRef = useRef<number>(0);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const next: PdfKitToast = { id: Date.now(), message, tone };
      setToast(next);
      toastTimerRef.current = window.setTimeout(() => {
        setToast((curr) => (curr && curr.id === next.id ? null : curr));
      }, 3600);
    },
    [],
  );

  const clearErrorBanner = useCallback(() => setErrorBanner(null), []);

  useEffect(() => {
    const unsub = entitlementService.subscribe((snap) => setLicense(snap));
    setLicense(entitlementService.getSnapshot());
    if (entitlementService.getSnapshot().record) {
      void entitlementService.validateStoredLicense();
    }
    return unsub;
  }, [entitlementService]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = preferences.theme;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
      }
    } catch {
      // Ignore storage failures
    }
  }, [preferences]);

  const updatePreferences = useCallback((patch: Partial<PdfKitPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (typeof patch.defaultZoom === 'number') {
        setZoomState(patch.defaultZoom);
      }
      if (typeof patch.showThumbnails === 'boolean') {
        setShowThumbnails(patch.showThumbnails);
      }
      return next;
    });
  }, []);

  const canUse = useCallback(
    (feature: PdfKitFeatureKey): boolean => Boolean(license.entitlements[feature]),
    [license],
  );

  const setCurrentPage = useCallback(
    (page: number) => {
      setCurrentPageState(() => {
        const maxPage = activeDoc?.metadata.pageCount ?? 1;
        return Math.max(1, Math.min(page, maxPage));
      });
    },
    [activeDoc],
  );

  const setZoom = useCallback((nextZoom: number) => {
    const clamped = Math.round(Math.max(0.5, Math.min(3.0, nextZoom)) * 100) / 100;
    setZoomState(clamped);
  }, []);

  const setSelectedPages = useCallback((pages: number[]) => {
    const uniqueSorted = Array.from(new Set(pages)).sort((a, b) => a - b);
    setSelectedPagesState(uniqueSorted);
  }, []);

  const togglePageSelection = useCallback((page: number) => {
    setSelectedPagesState((prev) => {
      if (prev.includes(page)) {
        return prev.filter((p) => p !== page);
      }
      return [...prev, page].sort((a, b) => a - b);
    });
  }, []);

  const clearSelectedPages = useCallback(() => {
    setSelectedPagesState([]);
  }, []);

  const runTask = useCallback(
    async <T,>(
      label: string,
      fn: (onProgress: (percent: number, text?: string) => void) => Promise<T>,
    ): Promise<T | null> => {
      setIsProcessing(true);
      setProgressPercent(8);
      setProgressLabel(label);
      setErrorBanner(null);
      try {
        const result = await fn((pct, stepLabel) => {
          setProgressPercent(Math.max(0, Math.min(100, pct)));
          if (stepLabel) setProgressLabel(stepLabel);
        });
        setProgressPercent(100);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'PDF operation failed.';
        setErrorBanner(msg);
        showToast(msg, 'error');
        return null;
      } finally {
        setIsProcessing(false);
        setProgressLabel('');
        setProgressPercent(0);
      }
    },
    [showToast],
  );

  const openPdfBytes = useCallback(
    async (
      name: string,
      bytes: Uint8Array,
      filePath: string | null = null,
      switchToViewer = true,
    ): Promise<boolean> => {
      setErrorBanner(null);
      try {
        const safeBytes = bytes.slice();
        const metadata = await inspectPdf(safeBytes);
        revisionRef.current += 1;
        setActiveDoc({
          name,
          filePath,
          bytes: safeBytes,
          metadata,
          revision: revisionRef.current,
        });
        setCurrentPageState(1);
        setSelectedPagesState([]);
        if (switchToViewer) {
          setNav('viewer');
        }
        try {
          await recordRecentDoc({
            name,
            filePath,
            pageCount: metadata.pageCount,
            byteSize: metadata.byteSize,
          });
          const updatedRecents = await listRecentDocs();
          setRecentDocs(updatedRecents);
        } catch {
          // Non-fatal persistence warning
        }
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to open PDF document.';
        setErrorBanner(msg);
        showToast(msg, 'error');
        return false;
      }
    },
    [showToast],
  );

  const updateActivePdfBytes = useCallback(
    async (bytes: Uint8Array, nextName?: string): Promise<boolean> => {
      try {
        const safeBytes = bytes.slice();
        const metadata = await inspectPdf(safeBytes);
        revisionRef.current += 1;
        setActiveDoc((prev) => {
          const name = nextName ?? prev?.name ?? 'Updated.pdf';
          return {
            name,
            filePath: prev?.filePath ?? null,
            bytes: safeBytes,
            metadata,
            revision: revisionRef.current,
          };
        });
        setCurrentPageState((prev) => Math.max(1, Math.min(prev, metadata.pageCount)));
        setSelectedPagesState((prev) => prev.filter((p) => p <= metadata.pageCount));
        setErrorBanner(null);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to apply PDF update.';
        setErrorBanner(msg);
        showToast(msg, 'error');
        return false;
      }
    },
    [showToast],
  );

  const openLocalPdfDialog = useCallback(async () => {
    try {
      const files = await openPdfFilesDialog(false);
      if (files.length === 0) return;
      const first = files[0];
      const ok = await openPdfBytes(first.name, first.bytes, first.filePath, true);
      if (ok) {
        showToast(`Opened ${first.name}`, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to open local PDF file.';
      setErrorBanner(msg);
      showToast(msg, 'error');
    }
  }, [openPdfBytes, showToast]);

  const loadSampleDocument = useCallback(
    async (switchToViewer = true) => {
      try {
        const sampleBytes = await createSamplePdf({
          title: 'PDFKit Sample Document',
          author: 'Nufil Labs',
          pageCount: 3,
        });
        const ok = await openPdfBytes('PDFKit-Sample.pdf', sampleBytes, null, switchToViewer);
        if (ok && switchToViewer) {
          showToast('Loaded local sample PDF (3 pages)', 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to generate sample PDF.';
        setErrorBanner(msg);
      }
    },
    [openPdfBytes, showToast],
  );

  const reopenRecentDoc = useCallback(
    async (doc: RecentDocRecord) => {
      if (doc.filePath && isTauriRuntime()) {
        try {
          const res = await readBinaryFile(doc.filePath);
          const bytes = base64ToUint8Array(res.bytesBase64);
          const ok = await openPdfBytes(res.fileName, bytes, res.path, true);
          if (ok) showToast(`Reopened ${res.fileName}`, 'success');
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to reopen file from disk.';
          setErrorBanner(msg);
          showToast(msg, 'error');
          return;
        }
      }
      if (doc.name === 'PDFKit-Sample.pdf') {
        await loadSampleDocument(true);
        return;
      }
      showToast(
        'Browser security prevents silent disk reopening. Choose the file via Open Local PDF.',
        'info',
      );
      await openLocalPdfDialog();
    },
    [loadSampleDocument, openLocalPdfDialog, openPdfBytes, showToast],
  );

  const deleteRecentDoc = useCallback(
    async (id: string) => {
      await removeRecentDoc(id);
      const updated = await listRecentDocs();
      setRecentDocs(updated);
      showToast('Removed from recent documents', 'info');
    },
    [showToast],
  );

  const exportCurrentPdf = useCallback(async () => {
    if (!activeDoc) {
      showToast('Open a PDF first before exporting.', 'info');
      return;
    }
    try {
      const result = await saveBinaryFileDialog(activeDoc.name, activeDoc.bytes, {
        name: 'PDF Document',
        extensions: ['pdf'],
        mimeType: 'application/pdf',
      });
      if (result.saved) {
        showToast(`Exported ${result.fileName}`, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to export PDF.';
      setErrorBanner(msg);
      showToast(msg, 'error');
    }
  }, [activeDoc, showToast]);

  const saveWorkflowDefinition = useCallback(
    async (workflow: SavedWorkflowDefinition): Promise<SavedWorkflowDefinition> => {
      const saved = await saveWorkflow(workflow);
      const updated = await listWorkflows();
      setWorkflows(updated);
      showToast(`Saved workflow "${saved.name}"`, 'success');
      return saved;
    },
    [showToast],
  );

  const deleteWorkflowDefinition = useCallback(
    async (id: string) => {
      await deleteWorkflow(id);
      const updated = await listWorkflows();
      setWorkflows(updated);
      showToast('Workflow deleted', 'info');
    },
    [showToast],
  );

  // Initial bootstrap: load app info, recent docs, workflows, and default sample PDF
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [info, recents, savedWfs] = await Promise.all([
          getPdfKitAppInfo(),
          listRecentDocs(),
          listWorkflows(),
        ]);
        if (!active) return;
        setAppInfo(info);
        setRecentDocs(recents);
        setWorkflows(savedWfs);
      } catch {
        // Safe defaults already populated
      }

      try {
        const sampleBytes = await createSamplePdf({
          title: 'PDFKit Sample Document',
          author: 'Nufil Labs',
          pageCount: 3,
        });
        if (!active) return;
        const metadata = await inspectPdf(sampleBytes);
        if (!active) return;
        revisionRef.current += 1;
        setActiveDoc((curr) =>
          curr ?? {
            name: 'PDFKit-Sample.pdf',
            filePath: null,
            bytes: sampleBytes,
            metadata,
            revision: revisionRef.current,
          },
        );
      } catch {
        // Ignore if sample failed
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+O, Ctrl/Cmd+S, ArrowLeft/Right, Ctrl/Cmd+= / -
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        void openLocalPdfDialog();
        return;
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void exportCurrentPdf();
        return;
      }
      if (mod && (event.key === '=' || event.key === '+')) {
        event.preventDefault();
        setZoomState((z) => Math.round(Math.min(3.0, z + 0.15) * 100) / 100);
        return;
      }
      if (mod && event.key === '-') {
        event.preventDefault();
        setZoomState((z) => Math.round(Math.max(0.5, z - 0.15) * 100) / 100);
        return;
      }

      if (!isEditing && activeDoc) {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          setCurrentPageState((p) => Math.min(activeDoc.metadata.pageCount, p + 1));
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          setCurrentPageState((p) => Math.max(1, p - 1));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDoc, exportCurrentPdf, openLocalPdfDialog]);

  const value: PdfKitContextValue = {
    nav,
    setNav,
    activeDoc,
    currentPage,
    setCurrentPage,
    zoom,
    setZoom,
    selectedPages,
    setSelectedPages,
    togglePageSelection,
    clearSelectedPages,
    showThumbnails,
    setShowThumbnails,
    isProcessing,
    progressPercent,
    progressLabel,
    errorBanner,
    clearErrorBanner,
    setErrorBanner,
    recentDocs,
    workflows,
    preferences,
    updatePreferences,
    entitlementService,
    license,
    canUse,
    toast,
    showToast,
    appInfo,
    openPdfBytes,
    updateActivePdfBytes,
    openLocalPdfDialog,
    loadSampleDocument,
    reopenRecentDoc,
    deleteRecentDoc,
    exportCurrentPdf,
    saveWorkflowDefinition,
    deleteWorkflowDefinition,
    runTask,
  };

  return <PdfKitContext.Provider value={value}>{children}</PdfKitContext.Provider>;
};

export function usePdfKit(): PdfKitContextValue {
  const ctx = useContext(PdfKitContext);
  if (!ctx) {
    throw new Error('usePdfKit must be used inside a PdfKitProvider.');
  }
  return ctx;
}
