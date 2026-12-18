import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  formatJson,
  minifyJson,
  validateJson,
  type IndentOption,
  type ValidationResult,
} from '@jsondesk/json-core';
import {
  createEntitlementServiceFromEnv,
  type EntitlementService,
  type FeatureKey,
  type LicenseSnapshot,
} from '@jsondesk/licensing';
import {
  deleteWorkspaceRecord,
  getAppRuntimeInfo,
  listWorkspaces,
  openJsonFileDialog,
  reopenWorkspaceRecord,
  saveJsonFileAsDialog,
  saveJsonFileToPath,
  saveWorkspaceRecord,
  type AppRuntimeInfo,
  type WorkspaceRecord,
} from '../services/tauriBridge';

export type NavSection =
  | 'editor'
  | 'tree'
  | 'compare'
  | 'workspaces'
  | 'settings'
  | 'upgrade';

export type ThemeMode = 'dark' | 'light';

export interface EditorPreferences {
  theme: ThemeMode;
  indent: IndentOption;
  fontSize: number;
  wordWrap: boolean;
}

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

const PREFS_STORAGE_KEY = 'jsondesk.preferences.v1';

const DEFAULT_PREFERENCES: EditorPreferences = {
  theme: 'dark',
  indent: 2,
  fontSize: 13,
  wordWrap: false,
};

export const INITIAL_SAMPLE_JSON = `{
  "product": "JSONDesk",
  "vendor": "Nufil Labs",
  "offlineFirst": true,
  "version": "1.0.0",
  "features": {
    "free": [
      "Syntax-highlighted Editor",
      "Real-time Validator",
      "Formatter & Minifier",
      "Tree Viewer",
      "Local File Import & Export"
    ],
    "pro": [
      "Structural JSON Compare",
      "Tree Search & Property Paths",
      "Saved Workspaces",
      "Key Sorting & TypeScript Export"
    ]
  },
  "metrics": {
    "uploadsToCloud": 0,
    "telemetryTrackers": 0
  }
}`;

export const INITIAL_COMPARE_RIGHT_JSON = `{
  "product": "JSONDesk",
  "vendor": "Nufil Labs",
  "offlineFirst": true,
  "version": "1.1.0",
  "features": {
    "free": [
      "Syntax-highlighted Editor",
      "Real-time Validator",
      "Formatter & Minifier",
      "Tree Viewer",
      "Local File Import & Export"
    ],
    "pro": [
      "Structural JSON Compare",
      "Tree Search & Property Paths",
      "Saved Workspaces",
      "Key Sorting & TypeScript Export",
      "Schema Validation (Planned)"
    ]
  },
  "metrics": {
    "uploadsToCloud": 0
  },
  "releaseChannel": "desktop"
}`;

function loadPreferences(): EditorPreferences {
  try {
    const raw = globalThis.localStorage?.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<EditorPreferences>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      indent: parsed.indent === 4 || parsed.indent === '\t' ? parsed.indent : 2,
      fontSize:
        typeof parsed.fontSize === 'number' && parsed.fontSize >= 11 && parsed.fontSize <= 22
          ? parsed.fontSize
          : 13,
      wordWrap: Boolean(parsed.wordWrap),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export interface AppContextValue {
  nav: NavSection;
  setNav: (nav: NavSection) => void;
  preferences: EditorPreferences;
  updatePreferences: (patch: Partial<EditorPreferences>) => void;
  editorText: string;
  setEditorText: (value: string) => void;
  validation: ValidationResult;
  filePath: string | null;
  fileName: string;
  isDirty: boolean;
  loadFileContent: (content: string, name: string, path?: string | null) => void;
  openLocalFile: () => Promise<void>;
  saveCurrentFile: () => Promise<void>;
  saveFileAs: () => Promise<void>;
  exportJson: (mode: 'formatted' | 'minified') => Promise<void>;
  compareLeft: string;
  setCompareLeft: (value: string) => void;
  compareRight: string;
  setCompareRight: (value: string) => void;
  workspaces: WorkspaceRecord[];
  activeWorkspaceId: string | null;
  workspaceWarning: string | null;
  clearWorkspaceWarning: () => void;
  refreshWorkspaces: () => Promise<void>;
  saveCurrentAsWorkspace: (name: string, updateExistingId?: string | null) => Promise<WorkspaceRecord | null>;
  openWorkspace: (id: string) => Promise<void>;
  removeWorkspace: (id: string) => Promise<void>;
  entitlementService: EntitlementService;
  license: LicenseSnapshot;
  canUse: (feature: FeatureKey) => boolean;
  runtimeInfo: AppRuntimeInfo;
  toast: ToastMessage | null;
  showToast: (text: string, kind?: ToastMessage['kind']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

interface AppProviderProps {
  children: React.ReactNode;
  entitlementServiceOverride?: EntitlementService;
}

export function AppProvider({ children, entitlementServiceOverride }: AppProviderProps) {
  const entitlementService = useMemo(() => {
    if (entitlementServiceOverride) return entitlementServiceOverride;
    const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
    return createEntitlementServiceFromEnv(env);
  }, [entitlementServiceOverride]);

  const [nav, setNav] = useState<NavSection>('editor');
  const [preferences, setPreferences] = useState<EditorPreferences>(loadPreferences);
  const [editorText, setEditorTextState] = useState<string>(INITIAL_SAMPLE_JSON);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('welcome.json');
  const [isDirty, setIsDirty] = useState<boolean>(false);

  const [compareLeft, setCompareLeft] = useState<string>(INITIAL_SAMPLE_JSON);
  const [compareRight, setCompareRight] = useState<string>(INITIAL_COMPARE_RIGHT_JSON);

  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [workspaceWarning, setWorkspaceWarning] = useState<string | null>(null);

  const [license, setLicense] = useState<LicenseSnapshot>(() =>
    entitlementService.getSnapshot(),
  );
  const [runtimeInfo, setRuntimeInfo] = useState<AppRuntimeInfo>({
    name: 'JSONDesk',
    version: '1.0.0',
    vendor: 'Nufil Labs',
    platform: 'desktop',
    arch: 'unknown',
    runtime: 'web-preview',
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const validation = useMemo(() => validateJson(editorText), [editorText]);

  const showToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    setToast({ id: Date.now(), text, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', preferences.theme);
    try {
      globalThis.localStorage?.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // ignore storage quota failures
    }
  }, [preferences]);

  useEffect(() => {
    return entitlementService.subscribe(setLicense);
  }, [entitlementService]);

  useEffect(() => {
    void getAppRuntimeInfo().then(setRuntimeInfo);
  }, []);

  const refreshWorkspaces = useCallback(async () => {
    try {
      const list = await listWorkspaces();
      setWorkspaces(list);
    } catch (err) {
      setWorkspaceWarning(err instanceof Error ? err.message : 'Unable to load workspaces.');
      setWorkspaces([]);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspaces();
  }, [refreshWorkspaces]);

  const updatePreferences = useCallback((patch: Partial<EditorPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const setEditorText = useCallback((value: string) => {
    setEditorTextState(value);
    setIsDirty(true);
  }, []);

  const loadFileContent = useCallback(
    (content: string, name: string, path: string | null = null) => {
      setEditorTextState(content);
      setFileName(name);
      setFilePath(path);
      setIsDirty(false);
    },
    [],
  );

  const openLocalFile = useCallback(async () => {
    try {
      const result = await openJsonFileDialog();
      if (!result) return;
      loadFileContent(result.content, result.fileName, result.path);
      showToast(`Opened ${result.fileName}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to open file.', 'error');
    }
  }, [loadFileContent, showToast]);

  const saveFileAs = useCallback(async () => {
    try {
      const saved = await saveJsonFileAsDialog(fileName || 'document.json', editorText);
      if (!saved) return;
      setFilePath(saved.path);
      setFileName(saved.fileName);
      setIsDirty(false);
      showToast(`Saved ${saved.fileName}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save file.', 'error');
    }
  }, [editorText, fileName, showToast]);

  const saveCurrentFile = useCallback(async () => {
    if (filePath) {
      try {
        const saved = await saveJsonFileToPath(filePath, editorText);
        setFileName(saved.fileName);
        setIsDirty(false);
        showToast(`Saved ${saved.fileName}`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save file.', 'error');
      }
      return;
    }
    await saveFileAs();
  }, [editorText, filePath, saveFileAs, showToast]);

  const exportJson = useCallback(
    async (mode: 'formatted' | 'minified') => {
      const transformed =
        mode === 'formatted'
          ? formatJson(editorText, preferences.indent)
          : minifyJson(editorText);

      if (!transformed.ok) {
        showToast(`Cannot export invalid JSON: ${transformed.error.message}`, 'error');
        return;
      }

      const base = (fileName || 'document.json').replace(/\.json$/i, '');
      const exportName = mode === 'minified' ? `${base}.min.json` : `${base}.formatted.json`;
      try {
        const saved = await saveJsonFileAsDialog(exportName, transformed.output);
        if (saved) {
          showToast(`Exported ${saved.fileName}`, 'success');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
      }
    },
    [editorText, fileName, preferences.indent, showToast],
  );

  const saveCurrentAsWorkspace = useCallback(
    async (name: string, updateExistingId?: string | null): Promise<WorkspaceRecord | null> => {
      try {
        const record = await saveWorkspaceRecord({
          id: updateExistingId ?? undefined,
          name,
          filePath,
          contentSnapshot: editorText,
          compareRightSnapshot: compareRight,
        });
        setActiveWorkspaceId(record.id);
        await refreshWorkspaces();
        showToast(`Workspace "${record.name}" saved`, 'success');
        return record;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save workspace.', 'error');
        return null;
      }
    },
    [compareRight, editorText, filePath, refreshWorkspaces, showToast],
  );

  const openWorkspace = useCallback(
    async (id: string) => {
      try {
        const result = await reopenWorkspaceRecord(id);
        setEditorTextState(result.resolvedContent);
        setFilePath(result.workspace.filePath);
        setFileName(`${result.workspace.name}.json`);
        setIsDirty(false);
        setActiveWorkspaceId(result.workspace.id);
        if (result.workspace.compareRightSnapshot !== null) {
          setCompareLeft(result.resolvedContent);
          setCompareRight(result.workspace.compareRightSnapshot);
        }
        setWorkspaceWarning(result.warning);
        await refreshWorkspaces();
        setNav('editor');
        showToast(
          result.recoveredFromSnapshot
            ? `Opened "${result.workspace.name}" from saved snapshot`
            : `Opened workspace "${result.workspace.name}"`,
          result.recoveredFromSnapshot ? 'info' : 'success',
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to open workspace.', 'error');
      }
    },
    [refreshWorkspaces, showToast],
  );

  const removeWorkspace = useCallback(
    async (id: string) => {
      try {
        await deleteWorkspaceRecord(id);
        if (activeWorkspaceId === id) {
          setActiveWorkspaceId(null);
        }
        await refreshWorkspaces();
        showToast('Workspace removed', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete workspace.', 'error');
      }
    },
    [activeWorkspaceId, refreshWorkspaces, showToast],
  );

  const canUse = useCallback(
    (feature: FeatureKey) => Boolean(license.entitlements[feature]),
    [license.entitlements],
  );

  const clearWorkspaceWarning = useCallback(() => setWorkspaceWarning(null), []);

  const value: AppContextValue = {
    nav,
    setNav,
    preferences,
    updatePreferences,
    editorText,
    setEditorText,
    validation,
    filePath,
    fileName,
    isDirty,
    loadFileContent,
    openLocalFile,
    saveCurrentFile,
    saveFileAs,
    exportJson,
    compareLeft,
    setCompareLeft,
    compareRight,
    setCompareRight,
    workspaces,
    activeWorkspaceId,
    workspaceWarning,
    clearWorkspaceWarning,
    refreshWorkspaces,
    saveCurrentAsWorkspace,
    openWorkspace,
    removeWorkspace,
    entitlementService,
    license,
    canUse,
    runtimeInfo,
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
