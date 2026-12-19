import { describe, expect, it } from 'vitest';
import {
  computePdfKitEntitlements,
  createMemoryStorageAdapter,
  createPdfKitEntitlementServiceFromEnv,
  MOCK_TEST_KEYS,
  MockLicenseAdapter,
  PDFKIT_FREE_FEATURES,
  PDFKIT_PRO_FEATURES,
  PdfKitEntitlementService,
} from '../index.js';

describe('PDFKit multi-product licensing reuse', () => {
  it('enables all 8 Free features offline and gates all 13 Pro features by default', () => {
    const ent = computePdfKitEntitlements('none');
    expect(PDFKIT_FREE_FEATURES).toHaveLength(8);
    expect(PDFKIT_PRO_FEATURES).toHaveLength(13);
    for (const f of PDFKIT_FREE_FEATURES) expect(ent[f]).toBe(true);
    for (const f of PDFKIT_PRO_FEATURES) expect(ent[f]).toBe(false);
  });

  it('activates, validates, handles offline grace, and deactivates cleanly via shared core', async () => {
    const adapter = new MockLicenseAdapter();
    const service = new PdfKitEntitlementService({
      adapter,
      storage: createMemoryStorageAdapter(),
      isLivePaymentConfigured: false,
    });

    expect(service.canUse('openPdf')).toBe(true);
    expect(service.canUse('mergePdfs')).toBe(false);

    const activated = await service.activateLicense(MOCK_TEST_KEYS.VALID, 'MacBook Air');
    expect(activated.isPro).toBe(true);
    expect(service.canUse('mergePdfs')).toBe(true);
    expect(service.canUse('savedWorkflows')).toBe(true);

    adapter.setSimulateNetworkError(true);
    const offline = await service.validateStoredLicense();
    expect(offline.networkState).toBe('offline');
    expect(offline.isPro).toBe(true); // offline grace preserved
    adapter.setSimulateNetworkError(false);

    const deactivated = await service.deactivateLicense();
    expect(deactivated.isPro).toBe(false);
    expect(service.canUse('openPdf')).toBe(true);
    expect(service.canUse('mergePdfs')).toBe(false);
  });

  it('falls back safely to mock provider when PDFKit Polar env vars are unset', () => {
    const service = createPdfKitEntitlementServiceFromEnv({}, createMemoryStorageAdapter());
    const snap = service.getSnapshot();
    expect(snap.provider).toBe('mock');
    expect(snap.isLivePaymentConfigured).toBe(false);
    expect(snap.checkoutUrl).toBeNull();
  });
});
