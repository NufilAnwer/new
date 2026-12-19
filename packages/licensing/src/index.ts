export type {
  ActivateLicenseRequest,
  ActivationStatus,
  DeactivateApiResult,
  DeactivateLicenseRequest,
  EntitlementMap,
  FeatureKey,
  LicenseApiAdapter,
  LicenseApiResult,
  LicenseSnapshot,
  LicenseStatus,
  LicenseStorageAdapter,
  NetworkState,
  StoredLicenseRecord,
  ValidateLicenseRequest,
} from './types.js';

export {
  computeEntitlements,
  FEATURE_LABELS,
  FREE_FEATURES,
  maskLicenseKey,
  PRO_FEATURES,
  type FreeFeatureKey,
  type ProFeatureKey,
} from './entitlements.js';

export { PolarLicenseAdapter, type PolarAdapterConfig } from './polarAdapter.js';

export { MOCK_TEST_KEYS, MockLicenseAdapter } from './mockAdapter.js';

export { createLocalStorageAdapter, createMemoryStorageAdapter } from './storage.js';

export {
  createEntitlementServiceFromEnv,
  EntitlementService,
  type EntitlementServiceOptions,
  type LicenseSnapshotListener,
} from './entitlementService.js';

export {
  computePdfKitEntitlements,
  createPdfKitEntitlementServiceFromEnv,
  PDFKIT_FEATURE_LABELS,
  PDFKIT_FREE_FEATURES,
  PDFKIT_PRO_FEATURES,
  PdfKitEntitlementService,
  type PdfKitEntitlementMap,
  type PdfKitEntitlementServiceOptions,
  type PdfKitFeatureKey,
  type PdfKitFreeFeatureKey,
  type PdfKitLicenseListener,
  type PdfKitLicenseSnapshot,
  type PdfKitProFeatureKey,
} from './pdfkit.js';
