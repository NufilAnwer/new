import { EntitlementService } from './entitlementService.js';
import { MockLicenseAdapter } from './mockAdapter.js';
import { PolarLicenseAdapter } from './polarAdapter.js';
import { createLocalStorageAdapter } from './storage.js';
import type {
  ActivationStatus,
  LicenseApiAdapter,
  LicenseStatus,
  LicenseStorageAdapter,
  NetworkState,
  StoredLicenseRecord,
} from './types.js';

export const PDFKIT_FREE_FEATURES = [
  'openPdf',
  'viewPages',
  'searchText',
  'rotatePages',
  'extractPages',
  'exportSelectedPages',
  'documentInfo',
  'pageNavigation',
] as const;

export const PDFKIT_PRO_FEATURES = [
  'mergePdfs',
  'splitPdfs',
  'reorderPages',
  'deletePages',
  'compressPdfs',
  'imagesToPdf',
  'exportImages',
  'textAnnotations',
  'highlightText',
  'pageNumbers',
  'watermarks',
  'batchProcessing',
  'savedWorkflows',
] as const;

export type PdfKitFreeFeatureKey = (typeof PDFKIT_FREE_FEATURES)[number];
export type PdfKitProFeatureKey = (typeof PDFKIT_PRO_FEATURES)[number];
export type PdfKitFeatureKey = PdfKitFreeFeatureKey | PdfKitProFeatureKey;
export type PdfKitEntitlementMap = Record<PdfKitFeatureKey, boolean>;

export const PDFKIT_FEATURE_LABELS: Record<
  PdfKitFeatureKey,
  { name: string; tier: 'free' | 'pro'; description: string }
> = {
  openPdf: {
    name: 'Open Local PDFs',
    tier: 'free',
    description: 'Open PDF files directly from disk with zero cloud uploads.',
  },
  viewPages: {
    name: 'View PDF Pages',
    tier: 'free',
    description: 'High-DPI page rendering with zoom and thumbnail sidebar.',
  },
  searchText: {
    name: 'Search PDF Text',
    tier: 'free',
    description: 'Fast local full-text search across every page.',
  },
  rotatePages: {
    name: 'Rotate Pages',
    tier: 'free',
    description: 'Rotate individual or selected pages in 90-degree increments.',
  },
  extractPages: {
    name: 'Extract Pages',
    tier: 'free',
    description: 'Pull specific page ranges into a clean new PDF document.',
  },
  exportSelectedPages: {
    name: 'Export Selected Pages',
    tier: 'free',
    description: 'Save selected pages directly to disk as a standalone PDF.',
  },
  documentInfo: {
    name: 'Document Metadata & Info',
    tier: 'free',
    description: 'Inspect page count, page sizes, title, author, and file size.',
  },
  pageNavigation: {
    name: 'Page Navigation & Shortcuts',
    tier: 'free',
    description: 'Jump directly to any page with keyboard shortcuts and thumbnails.',
  },
  mergePdfs: {
    name: 'Merge Multiple PDFs',
    tier: 'pro',
    description: 'Combine multiple PDF documents in custom order into one file.',
  },
  splitPdfs: {
    name: 'Split PDF Files',
    tier: 'pro',
    description: 'Split documents by custom page ranges or every N pages.',
  },
  reorderPages: {
    name: 'Reorder Pages',
    tier: 'pro',
    description: 'Rearrange page sequence visually and export the updated PDF.',
  },
  deletePages: {
    name: 'Delete Selected Pages',
    tier: 'pro',
    description: 'Remove unwanted pages permanently from a local copy.',
  },
  compressPdfs: {
    name: 'Compress PDFs',
    tier: 'pro',
    description: 'Optimize object streams and strip redundant metadata locally.',
  },
  imagesToPdf: {
    name: 'Convert Images to PDF',
    tier: 'pro',
    description: 'Package PNG and JPEG images into a crisp multi-page PDF.',
  },
  exportImages: {
    name: 'Export PDF Pages as Images',
    tier: 'pro',
    description: 'Render selected pages as high-resolution PNG or JPEG images.',
  },
  textAnnotations: {
    name: 'Text Annotations',
    tier: 'pro',
    description: 'Add positioned text notes directly onto PDF pages.',
  },
  highlightText: {
    name: 'Highlight Overlays',
    tier: 'pro',
    description: 'Apply translucent highlight bands on selected page regions.',
  },
  pageNumbers: {
    name: 'Add Page Numbers',
    tier: 'pro',
    description: 'Stamp customizable header or footer page numbering.',
  },
  watermarks: {
    name: 'Add Watermarks',
    tier: 'pro',
    description: 'Apply diagonal or centered text watermarks with custom opacity.',
  },
  batchProcessing: {
    name: 'Batch Processing',
    tier: 'pro',
    description: 'Run rotate, watermark, page numbering, or compression across many PDFs.',
  },
  savedWorkflows: {
    name: 'Saved Workflows',
    tier: 'pro',
    description: 'Save and replay frequently used multi-step PDF pipelines locally.',
  },
};

export function computePdfKitEntitlements(licenseStatus: LicenseStatus): PdfKitEntitlementMap {
  const isPro = licenseStatus === 'granted';
  return {
    openPdf: true,
    viewPages: true,
    searchText: true,
    rotatePages: true,
    extractPages: true,
    exportSelectedPages: true,
    documentInfo: true,
    pageNavigation: true,
    mergePdfs: isPro,
    splitPdfs: isPro,
    reorderPages: isPro,
    deletePages: isPro,
    compressPdfs: isPro,
    imagesToPdf: isPro,
    exportImages: isPro,
    textAnnotations: isPro,
    highlightText: isPro,
    pageNumbers: isPro,
    watermarks: isPro,
    batchProcessing: isPro,
    savedWorkflows: isPro,
  };
}

export interface PdfKitLicenseSnapshot {
  licenseStatus: LicenseStatus;
  activationStatus: ActivationStatus;
  networkState: NetworkState;
  entitlements: PdfKitEntitlementMap;
  isPro: boolean;
  provider: 'polar' | 'mock';
  isLivePaymentConfigured: boolean;
  checkoutUrl: string | null;
  record: StoredLicenseRecord | null;
  lastError: string | null;
  lastCheckedAt: string | null;
}

export type PdfKitLicenseListener = (snapshot: PdfKitLicenseSnapshot) => void;

export interface PdfKitEntitlementServiceOptions {
  adapter: LicenseApiAdapter;
  storage?: LicenseStorageAdapter;
  isLivePaymentConfigured?: boolean;
  checkoutUrl?: string | null;
  defaultLabel?: string;
}

/**
 * Reuses the shared Nufil Labs EntitlementService state machine and Polar adapter
 * while scoping storage, device labels, and feature gates specifically to PDFKit.
 */
export class PdfKitEntitlementService {
  private readonly core: EntitlementService;

  constructor(options: PdfKitEntitlementServiceOptions) {
    this.core = new EntitlementService({
      adapter: options.adapter,
      storage: options.storage ?? createLocalStorageAdapter('pdfkit.license.v1'),
      isLivePaymentConfigured: options.isLivePaymentConfigured,
      checkoutUrl: options.checkoutUrl,
      defaultLabel: options.defaultLabel ?? 'PDFKit Desktop',
    });
  }

  private toPdfKitSnapshot(): PdfKitLicenseSnapshot {
    const snap = this.core.getSnapshot();
    return {
      licenseStatus: snap.licenseStatus,
      activationStatus: snap.activationStatus,
      networkState: snap.networkState,
      entitlements: computePdfKitEntitlements(snap.licenseStatus),
      isPro: snap.isPro,
      provider: snap.provider,
      isLivePaymentConfigured: snap.isLivePaymentConfigured,
      checkoutUrl: snap.checkoutUrl,
      record: snap.record,
      lastError: snap.lastError,
      lastCheckedAt: snap.lastCheckedAt,
    };
  }

  getSnapshot(): PdfKitLicenseSnapshot {
    return this.toPdfKitSnapshot();
  }

  subscribe(listener: PdfKitLicenseListener): () => void {
    return this.core.subscribe(() => {
      listener(this.toPdfKitSnapshot());
    });
  }

  canUse(feature: PdfKitFeatureKey): boolean {
    return computePdfKitEntitlements(this.core.getSnapshot().licenseStatus)[feature];
  }

  async activateLicense(key: string, label?: string): Promise<PdfKitLicenseSnapshot> {
    await this.core.activateLicense(key, label ?? 'PDFKit Desktop');
    return this.toPdfKitSnapshot();
  }

  async validateStoredLicense(): Promise<PdfKitLicenseSnapshot> {
    await this.core.validateStoredLicense();
    return this.toPdfKitSnapshot();
  }

  async deactivateLicense(): Promise<PdfKitLicenseSnapshot> {
    await this.core.deactivateLicense();
    return this.toPdfKitSnapshot();
  }

  clearLocalLicense(): PdfKitLicenseSnapshot {
    this.core.clearLocalLicense();
    return this.toPdfKitSnapshot();
  }
}

export function createPdfKitEntitlementServiceFromEnv(
  env: Record<string, string | undefined>,
  storage?: LicenseStorageAdapter,
): PdfKitEntitlementService {
  const provider = (env.VITE_PDFKIT_LICENSE_PROVIDER ?? env.VITE_LICENSE_PROVIDER)
    ?.trim()
    .toLowerCase();
  const organizationId = (
    env.VITE_PDFKIT_POLAR_ORGANIZATION_ID ??
    env.VITE_POLAR_ORGANIZATION_ID ??
    ''
  ).trim();
  const benefitId = env.VITE_PDFKIT_POLAR_BENEFIT_ID?.trim() || undefined;
  const baseUrl = (env.VITE_PDFKIT_POLAR_API_BASE_URL ?? env.VITE_POLAR_API_BASE_URL)?.trim() || undefined;
  const checkoutUrl = env.VITE_PDFKIT_POLAR_CHECKOUT_URL?.trim() || null;

  if (provider === 'polar' && organizationId.length > 0) {
    return new PdfKitEntitlementService({
      adapter: new PolarLicenseAdapter({ organizationId, benefitId, baseUrl }),
      storage,
      isLivePaymentConfigured: true,
      checkoutUrl,
    });
  }

  return new PdfKitEntitlementService({
    adapter: new MockLicenseAdapter(),
    storage,
    isLivePaymentConfigured: false,
    checkoutUrl: null,
  });
}
