import { describe, expect, it, vi } from 'vitest';
import {
  computeEntitlements,
  createEntitlementServiceFromEnv,
  createLocalStorageAdapter,
  createMemoryStorageAdapter,
  EntitlementService,
  FREE_FEATURES,
  maskLicenseKey,
  MOCK_TEST_KEYS,
  MockLicenseAdapter,
  PolarLicenseAdapter,
  PRO_FEATURES,
} from '../index.js';

function createJsonResponse(body: unknown, status = 200): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('entitlements helpers', () => {
  it('enables all Free features and disables all Pro features in non-granted states', () => {
    for (const status of ['none', 'revoked', 'disabled', 'expired', 'invalid'] as const) {
      const map = computeEntitlements(status);
      for (const freeFeature of FREE_FEATURES) {
        expect(map[freeFeature]).toBe(true);
      }
      for (const proFeature of PRO_FEATURES) {
        expect(map[proFeature]).toBe(false);
      }
    }
  });

  it('enables all Free and Pro features only when status is granted', () => {
    const map = computeEntitlements('granted');
    for (const feature of [...FREE_FEATURES, ...PRO_FEATURES]) {
      expect(map[feature]).toBe(true);
    }
  });

  it('masks license keys safely without revealing middle characters', () => {
    expect(maskLicenseKey(MOCK_TEST_KEYS.VALID)).toBe('JSON-****-2026');
    expect(maskLicenseKey('ABCD')).toBe('****');
    expect(maskLicenseKey('ABCDEFGH')).toBe('****EFGH');
    expect(maskLicenseKey('')).toBe('');
  });
});

describe('EntitlementService lifecycle', () => {
  it('starts in Free state with Free features enabled and Pro features disabled', () => {
    const service = new EntitlementService({
      adapter: new MockLicenseAdapter(),
      storage: createMemoryStorageAdapter(),
    });

    const snapshot = service.getSnapshot();
    expect(snapshot.licenseStatus).toBe('none');
    expect(snapshot.activationStatus).toBe('unactivated');
    expect(snapshot.networkState).toBe('idle');
    expect(snapshot.isPro).toBe(false);
    expect(snapshot.record).toBeNull();
    expect(snapshot.lastError).toBeNull();

    for (const feature of FREE_FEATURES) {
      expect(service.canUse(feature)).toBe(true);
      expect(snapshot.entitlements[feature]).toBe(true);
    }
    for (const feature of PRO_FEATURES) {
      expect(service.canUse(feature)).toBe(false);
      expect(snapshot.entitlements[feature]).toBe(false);
    }
  });

  it('activates a valid Pro license, persists it, and notifies subscribers', async () => {
    const storage = createMemoryStorageAdapter();
    const service = new EntitlementService({
      adapter: new MockLicenseAdapter(),
      storage,
    });

    const observedStates: string[] = [];
    const unsubscribe = service.subscribe((snap) => {
      observedStates.push(`${snap.activationStatus}:${snap.licenseStatus}`);
    });

    const snapshot = await service.activateLicense(MOCK_TEST_KEYS.VALID, 'Workstation');
    unsubscribe();

    expect(observedStates).toEqual(['activating:none', 'activated:granted']);
    expect(snapshot.isPro).toBe(true);
    expect(snapshot.licenseStatus).toBe('granted');
    expect(snapshot.activationStatus).toBe('activated');
    expect(snapshot.networkState).toBe('online');
    expect(snapshot.lastError).toBeNull();
    expect(snapshot.record).not.toBeNull();
    expect(snapshot.record?.activationId).toBe('mock-activation-1');
    expect(snapshot.record?.label).toBe('Workstation');
    expect(storage.load()?.status).toBe('granted');

    for (const feature of [...FREE_FEATURES, ...PRO_FEATURES]) {
      expect(service.canUse(feature)).toBe(true);
    }
  });

  it('handles invalid license keys without breaking Free features', async () => {
    const service = new EntitlementService({
      adapter: new MockLicenseAdapter(),
      storage: createMemoryStorageAdapter(),
    });

    const snapshot = await service.activateLicense('NOT-A-REAL-KEY');

    expect(snapshot.isPro).toBe(false);
    expect(snapshot.licenseStatus).toBe('invalid');
    expect(snapshot.activationStatus).toBe('error');
    expect(snapshot.networkState).toBe('online');
    expect(snapshot.lastError).toContain('not found');
    for (const feature of FREE_FEATURES) {
      expect(service.canUse(feature)).toBe(true);
    }
    for (const feature of PRO_FEATURES) {
      expect(service.canUse(feature)).toBe(false);
    }
  });

  it('handles activation limit reached cleanly', async () => {
    const service = new EntitlementService({
      adapter: new MockLicenseAdapter(),
      storage: createMemoryStorageAdapter(),
    });

    const snapshot = await service.activateLicense(MOCK_TEST_KEYS.LIMIT_REACHED);

    expect(snapshot.isPro).toBe(false);
    expect(snapshot.licenseStatus).toBe('none');
    expect(snapshot.activationStatus).toBe('limit_reached');
    expect(snapshot.networkState).toBe('online');
    expect(snapshot.lastError).toContain('limit');
  });

  it('handles network failure during activation and preserves offline grace during re-validation', async () => {
    const adapter = new MockLicenseAdapter();
    const storage = createMemoryStorageAdapter();
    const service = new EntitlementService({ adapter, storage });

    // Network failure on initial activation
    const failedActivation = await service.activateLicense(MOCK_TEST_KEYS.NETWORK_ERROR);
    expect(failedActivation.isPro).toBe(false);
    expect(failedActivation.networkState).toBe('offline');
    expect(failedActivation.activationStatus).toBe('error');
    expect(failedActivation.lastError).toBeTruthy();
    for (const feature of FREE_FEATURES) {
      expect(service.canUse(feature)).toBe(true);
    }

    // Activate valid key online
    const activated = await service.activateLicense(MOCK_TEST_KEYS.VALID);
    expect(activated.isPro).toBe(true);

    // Go offline and re-validate -> Pro remains active in offline grace state
    adapter.setSimulateNetworkError(true);
    const offlineValidated = await service.validateStoredLicense();
    expect(offlineValidated.isPro).toBe(true);
    expect(offlineValidated.licenseStatus).toBe('granted');
    expect(offlineValidated.activationStatus).toBe('activated');
    expect(offlineValidated.networkState).toBe('offline');
    expect(offlineValidated.lastError).toContain('Offline');
    for (const feature of [...FREE_FEATURES, ...PRO_FEATURES]) {
      expect(service.canUse(feature)).toBe(true);
    }
  });

  it('handles revoked and disabled licenses on activation and on post-activation re-validation', async () => {
    const adapter = new MockLicenseAdapter();
    const storage = createMemoryStorageAdapter();
    const service = new EntitlementService({ adapter, storage });

    // Direct activation with revoked key
    const revokedDirect = await service.activateLicense(MOCK_TEST_KEYS.REVOKED);
    expect(revokedDirect.licenseStatus).toBe('revoked');
    expect(revokedDirect.isPro).toBe(false);

    // Direct activation with disabled key
    const disabledDirect = await service.activateLicense(MOCK_TEST_KEYS.DISABLED);
    expect(disabledDirect.licenseStatus).toBe('disabled');
    expect(disabledDirect.isPro).toBe(false);

    // Activate valid key, then revoke dynamically and re-validate
    await service.activateLicense(MOCK_TEST_KEYS.VALID);
    expect(service.getSnapshot().isPro).toBe(true);

    adapter.revokeKey(MOCK_TEST_KEYS.VALID);
    const afterRevoke = await service.validateStoredLicense();
    expect(afterRevoke.licenseStatus).toBe('revoked');
    expect(afterRevoke.isPro).toBe(false);
    expect(afterRevoke.activationStatus).toBe('error');
    expect(afterRevoke.networkState).toBe('online');
    expect(afterRevoke.lastError).toContain('revoked');
    for (const feature of FREE_FEATURES) {
      expect(service.canUse(feature)).toBe(true);
    }
    for (const feature of PRO_FEATURES) {
      expect(service.canUse(feature)).toBe(false);
    }

    // Restore, re-validate back to granted, then disable dynamically
    adapter.restoreKey(MOCK_TEST_KEYS.VALID);
    const restored = await service.validateStoredLicense();
    expect(restored.isPro).toBe(true);

    adapter.disableKey(MOCK_TEST_KEYS.VALID);
    const afterDisable = await service.validateStoredLicense();
    expect(afterDisable.licenseStatus).toBe('disabled');
    expect(afterDisable.isPro).toBe(false);
    expect(afterDisable.lastError).toContain('disabled');
  });

  it('deactivates an active license and returns cleanly to Free state', async () => {
    const storage = createMemoryStorageAdapter();
    const service = new EntitlementService({
      adapter: new MockLicenseAdapter(),
      storage,
    });

    await service.activateLicense(MOCK_TEST_KEYS.VALID);
    expect(service.getSnapshot().isPro).toBe(true);

    const afterDeactivate = await service.deactivateLicense();
    expect(afterDeactivate.isPro).toBe(false);
    expect(afterDeactivate.licenseStatus).toBe('none');
    expect(afterDeactivate.activationStatus).toBe('unactivated');
    expect(afterDeactivate.networkState).toBe('online');
    expect(afterDeactivate.record).toBeNull();
    expect(afterDeactivate.lastError).toBeNull();
    expect(storage.load()).toBeNull();

    for (const feature of FREE_FEATURES) {
      expect(service.canUse(feature)).toBe(true);
    }
    for (const feature of PRO_FEATURES) {
      expect(service.canUse(feature)).toBe(false);
    }
  });
});

describe('PolarLicenseAdapter', () => {
  it('calls official public customer portal endpoints with exact payloads and zero Authorization headers', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock
      .mockResolvedValueOnce(
        createJsonResponse({
          id: 'act_001',
          license_key: {
            id: 'lk_001',
            status: 'granted',
            display_key: '****-9999',
            expires_at: null,
            limit_activations: 3,
            customer: { email: 'buyer@example.com' },
          },
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          id: 'lk_001',
          status: 'granted',
          display_key: '****-9999',
          expires_at: null,
          limit_activations: 3,
          customer: { email: 'buyer@example.com' },
          activation: { id: 'act_001' },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const adapter = new PolarLicenseAdapter({
      organizationId: 'org_abc123',
      benefitId: 'ben_xyz789',
      baseUrl: 'https://api.polar.sh/',
      fetchImpl: fetchMock,
    });

    const activateResult = await adapter.activate({
      key: 'POLAR-KEY-9999',
      label: 'MacBook Pro',
      meta: { os: 'macos' },
    });
    expect(activateResult).toEqual({
      ok: true,
      status: 'granted',
      activationId: 'act_001',
      displayKey: '****-9999',
      expiresAt: null,
      customerEmail: 'buyer@example.com',
      limitActivations: 3,
    });

    const validateResult = await adapter.validate({
      key: 'POLAR-KEY-9999',
      activationId: 'act_001',
    });
    expect(validateResult).toEqual({
      ok: true,
      status: 'granted',
      activationId: 'act_001',
      displayKey: '****-9999',
      expiresAt: null,
      customerEmail: 'buyer@example.com',
      limitActivations: 3,
    });

    const deactivateResult = await adapter.deactivate({
      key: 'POLAR-KEY-9999',
      activationId: 'act_001',
    });
    expect(deactivateResult).toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Verify activate call
    const [activateUrl, activateInit] = fetchMock.mock.calls[0];
    expect(activateUrl).toBe('https://api.polar.sh/v1/customer-portal/license-keys/activate');
    expect(activateInit?.method).toBe('POST');
    expect(new Headers(activateInit?.headers).get('authorization')).toBeNull();
    expect(JSON.parse(String(activateInit?.body))).toEqual({
      key: 'POLAR-KEY-9999',
      organization_id: 'org_abc123',
      label: 'MacBook Pro',
      meta: { os: 'macos' },
    });

    // Verify validate call
    const [validateUrl, validateInit] = fetchMock.mock.calls[1];
    expect(validateUrl).toBe('https://api.polar.sh/v1/customer-portal/license-keys/validate');
    expect(validateInit?.method).toBe('POST');
    expect(new Headers(validateInit?.headers).get('authorization')).toBeNull();
    expect(JSON.parse(String(validateInit?.body))).toEqual({
      key: 'POLAR-KEY-9999',
      organization_id: 'org_abc123',
      activation_id: 'act_001',
      benefit_id: 'ben_xyz789',
    });

    // Verify deactivate call
    const [deactivateUrl, deactivateInit] = fetchMock.mock.calls[2];
    expect(deactivateUrl).toBe('https://api.polar.sh/v1/customer-portal/license-keys/deactivate');
    expect(deactivateInit?.method).toBe('POST');
    expect(new Headers(deactivateInit?.headers).get('authorization')).toBeNull();
    expect(JSON.parse(String(deactivateInit?.body))).toEqual({
      key: 'POLAR-KEY-9999',
      organization_id: 'org_abc123',
      activation_id: 'act_001',
    });
  });

  it('maps HTTP 403, 404, 422, and network throws accurately', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const adapter = new PolarLicenseAdapter({
      organizationId: 'org_abc123',
      fetchImpl: fetchMock,
    });

    // 403 activation limit reached
    fetchMock.mockResolvedValueOnce(
      createJsonResponse({ detail: 'License key activation limit reached' }, 403),
    );
    const limitRes = await adapter.activate({ key: 'KEY-1', label: 'Device' });
    expect(limitRes).toEqual({
      ok: false,
      code: 'limit_reached',
      message: 'License key activation limit reached',
      httpStatus: 403,
    });

    // 403 revoked
    fetchMock.mockResolvedValueOnce(
      createJsonResponse({ detail: 'License key has been revoked' }, 403),
    );
    const revokedRes = await adapter.activate({ key: 'KEY-2', label: 'Device' });
    expect(revokedRes).toEqual({
      ok: false,
      code: 'revoked',
      message: 'License key has been revoked',
      httpStatus: 403,
    });

    // 403 activation not enabled -> falls back cleanly to /validate
    fetchMock
      .mockResolvedValueOnce(
        createJsonResponse({ detail: 'License key does not require activation' }, 403),
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          id: 'lk_no_act',
          status: 'granted',
          display_key: '****-7777',
          expires_at: null,
          limit_activations: null,
          customer: { email: 'user@example.com' },
        }),
      );
    const fallbackRes = await adapter.activate({ key: 'KEY-NO-ACT', label: 'Device' });
    expect(fallbackRes).toEqual({
      ok: true,
      status: 'granted',
      activationId: null,
      displayKey: '****-7777',
      expiresAt: null,
      customerEmail: 'user@example.com',
      limitActivations: null,
    });

    // 404 invalid key
    fetchMock.mockResolvedValueOnce(createJsonResponse({ detail: 'Not found' }, 404));
    const notFoundRes = await adapter.validate({ key: 'MISSING' });
    expect(notFoundRes).toEqual({
      ok: false,
      code: 'invalid_key',
      message: 'Not found',
      httpStatus: 404,
    });

    // 422 validation error
    fetchMock.mockResolvedValueOnce(
      createJsonResponse({ detail: [{ msg: 'Field required' }] }, 422),
    );
    const badReqRes = await adapter.validate({ key: '' });
    expect(badReqRes).toEqual({
      ok: false,
      code: 'bad_request',
      message: 'Field required',
      httpStatus: 422,
    });

    // Network throw
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const netRes = await adapter.activate({ key: 'KEY-OFFLINE', label: 'Device' });
    expect(netRes.ok).toBe(false);
    if (!netRes.ok) {
      expect(netRes.code).toBe('network_error');
      expect(netRes.message).toContain('Failed to fetch');
    }
  });
});

describe('createEntitlementServiceFromEnv and storage resilience', () => {
  it('uses PolarLicenseAdapter when Polar env vars are configured and falls back to mock safely otherwise', () => {
    const liveService = createEntitlementServiceFromEnv(
      {
        VITE_LICENSE_PROVIDER: 'polar',
        VITE_POLAR_ORGANIZATION_ID: 'org_live_123',
        VITE_POLAR_CHECKOUT_URL: 'https://buy.polar.sh/polar_cl_example',
      },
      createMemoryStorageAdapter(),
    );
    const liveSnap = liveService.getSnapshot();
    expect(liveSnap.provider).toBe('polar');
    expect(liveSnap.isLivePaymentConfigured).toBe(true);
    expect(liveSnap.checkoutUrl).toBe('https://buy.polar.sh/polar_cl_example');

    // Missing org id falls back safely to mock
    const missingOrgService = createEntitlementServiceFromEnv(
      {
        VITE_LICENSE_PROVIDER: 'polar',
        VITE_POLAR_ORGANIZATION_ID: '   ',
      },
      createMemoryStorageAdapter(),
    );
    const missingOrgSnap = missingOrgService.getSnapshot();
    expect(missingOrgSnap.provider).toBe('mock');
    expect(missingOrgSnap.isLivePaymentConfigured).toBe(false);
    expect(missingOrgSnap.checkoutUrl).toBeNull();

    // Unset env falls back safely to mock
    const defaultService = createEntitlementServiceFromEnv({}, createMemoryStorageAdapter());
    const defaultSnap = defaultService.getSnapshot();
    expect(defaultSnap.provider).toBe('mock');
    expect(defaultSnap.isLivePaymentConfigured).toBe(false);
  });

  it('handles corrupted localStorage JSON gracefully without throwing', () => {
    const backing = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
      removeItem: (k: string) => {
        backing.delete(k);
      },
      clear: () => backing.clear(),
      key: () => null,
      length: 0,
    } as unknown as Storage;

    vi.stubGlobal('localStorage', fakeStorage);
    try {
      backing.set('jsondesk.test.corrupt', '{invalid-json');
      const adapter = createLocalStorageAdapter('jsondesk.test.corrupt');
      expect(adapter.load()).toBeNull();

      backing.set('jsondesk.test.corrupt', JSON.stringify({ key: 123 }));
      expect(adapter.load()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
