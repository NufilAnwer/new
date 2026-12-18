import type { EntitlementMap, FeatureKey, LicenseStatus } from './types.js';

export const FREE_FEATURES = [
  'editor',
  'formatter',
  'minifier',
  'validator',
  'basicTree',
  'fileImportExport',
] as const;

export const PRO_FEATURES = [
  'compare',
  'advancedTree',
  'propertyPathCopy',
  'savedWorkspaces',
  'devUtilities',
] as const;

export type FreeFeatureKey = (typeof FREE_FEATURES)[number];
export type ProFeatureKey = (typeof PRO_FEATURES)[number];

export const FEATURE_LABELS: Record<
  FeatureKey,
  { name: string; tier: 'free' | 'pro'; description: string }
> = {
  editor: {
    name: 'JSON Editor',
    tier: 'free',
    description: 'Syntax-highlighted JSON editing with line numbers and keyboard shortcuts.',
  },
  formatter: {
    name: 'Formatter',
    tier: 'free',
    description: 'Pretty-print JSON documents with configurable indentation.',
  },
  minifier: {
    name: 'Minifier',
    tier: 'free',
    description: 'Compact JSON payloads by removing unnecessary whitespace.',
  },
  validator: {
    name: 'Validator',
    tier: 'free',
    description: 'Real-time JSON syntax validation with exact line and column diagnostics.',
  },
  basicTree: {
    name: 'Basic Tree View',
    tier: 'free',
    description: 'Inspect nested JSON objects and arrays in an expandable tree.',
  },
  fileImportExport: {
    name: 'File Import & Export',
    tier: 'free',
    description: 'Open local JSON files and export formatted or minified output.',
  },
  compare: {
    name: 'JSON Compare & Diff',
    tier: 'pro',
    description: 'Structural side-by-side diffing for JSON documents.',
  },
  advancedTree: {
    name: 'Advanced Tree Inspector',
    tier: 'pro',
    description: 'Deep search, filtering, and type-aware inspection across large JSON trees.',
  },
  propertyPathCopy: {
    name: 'Property Path Copy',
    tier: 'pro',
    description: 'Copy JSONPath, JavaScript, and Python accessor paths for any node.',
  },
  savedWorkspaces: {
    name: 'Saved Workspaces',
    tier: 'pro',
    description: 'Persist, organize, and switch between multiple local JSON workspaces.',
  },
  devUtilities: {
    name: 'Developer Utilities',
    tier: 'pro',
    description: 'Schema inference, TypeScript interface generation, and key sorting utilities.',
  },
};

export function computeEntitlements(licenseStatus: LicenseStatus): EntitlementMap {
  const proEnabled = licenseStatus === 'granted';
  return {
    editor: true,
    formatter: true,
    minifier: true,
    validator: true,
    basicTree: true,
    fileImportExport: true,
    compare: proEnabled,
    advancedTree: proEnabled,
    propertyPathCopy: proEnabled,
    savedWorkspaces: proEnabled,
    devUtilities: proEnabled,
  };
}

export function maskLicenseKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length === 0) {
    return '';
  }
  if (trimmed.startsWith('****')) {
    return trimmed;
  }
  if (trimmed.length <= 4) {
    return '*'.repeat(trimmed.length);
  }
  if (trimmed.length <= 8) {
    return `****${trimmed.slice(-4)}`;
  }
  return `${trimmed.slice(0, 4)}-****-${trimmed.slice(-4)}`;
}
