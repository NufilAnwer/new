import { maskLicenseKey } from './entitlements.js';
import type {
  ActivateLicenseRequest,
  DeactivateApiResult,
  DeactivateLicenseRequest,
  LicenseApiAdapter,
  LicenseApiResult,
  ValidateLicenseRequest,
} from './types.js';

export const MOCK_TEST_KEYS = {
  VALID: 'JSONDESK-PRO-VALID-2026',
  LIMIT_REACHED: 'JSONDESK-PRO-LIMIT-2026',
  REVOKED: 'JSONDESK-PRO-REVOKED-2026',
  DISABLED: 'JSONDESK-PRO-DISABLED-2026',
  NETWORK_ERROR: 'JSONDESK-PRO-OFFLINE-2026',
} as const;

export class MockLicenseAdapter implements LicenseApiAdapter {
  readonly provider = 'mock' as const;

  private activationCounter = 0;
  private readonly activeActivations = new Map<string, { key: string; label: string }>();
  private readonly deactivatedIds = new Set<string>();
  private readonly revokedKeys = new Set<string>();
  private readonly disabledKeys = new Set<string>();
  private simulateNetworkError = false;

  revokeKey(key: string): void {
    this.revokedKeys.add(this.normalizeKey(key));
  }

  disableKey(key: string): void {
    this.disabledKeys.add(this.normalizeKey(key));
  }

  restoreKey(key: string): void {
    const normalized = this.normalizeKey(key);
    this.revokedKeys.delete(normalized);
    this.disabledKeys.delete(normalized);
  }

  setSimulateNetworkError(enabled: boolean): void {
    this.simulateNetworkError = enabled;
  }

  private normalizeKey(key: string): string {
    return key.trim().toUpperCase();
  }

  async activate(req: ActivateLicenseRequest): Promise<LicenseApiResult> {
    const normalized = this.normalizeKey(req.key);

    if (this.simulateNetworkError || normalized === MOCK_TEST_KEYS.NETWORK_ERROR) {
      return {
        ok: false,
        code: 'network_error',
        message: 'Unable to reach licensing server (simulated offline mode).',
      };
    }

    if (normalized === MOCK_TEST_KEYS.REVOKED || this.revokedKeys.has(normalized)) {
      return {
        ok: false,
        code: 'revoked',
        message: 'This license key has been revoked.',
        httpStatus: 403,
      };
    }

    if (normalized === MOCK_TEST_KEYS.DISABLED || this.disabledKeys.has(normalized)) {
      return {
        ok: false,
        code: 'disabled',
        message: 'This license key has been disabled.',
        httpStatus: 403,
      };
    }

    if (normalized === MOCK_TEST_KEYS.LIMIT_REACHED) {
      return {
        ok: false,
        code: 'limit_reached',
        message: 'Activation limit reached for this license key.',
        httpStatus: 403,
      };
    }

    if (normalized === MOCK_TEST_KEYS.VALID) {
      this.activationCounter += 1;
      const activationId = `mock-activation-${this.activationCounter}`;
      this.activeActivations.set(activationId, { key: normalized, label: req.label });
      return {
        ok: true,
        status: 'granted',
        activationId,
        displayKey: maskLicenseKey(normalized),
        expiresAt: null,
        customerEmail: 'pro@jsondesk.dev',
        limitActivations: 3,
      };
    }

    return {
      ok: false,
      code: 'invalid_key',
      message: 'License key not found or invalid.',
      httpStatus: 404,
    };
  }

  async validate(req: ValidateLicenseRequest): Promise<LicenseApiResult> {
    const normalized = this.normalizeKey(req.key);

    if (this.simulateNetworkError || normalized === MOCK_TEST_KEYS.NETWORK_ERROR) {
      return {
        ok: false,
        code: 'network_error',
        message: 'Unable to reach licensing server (simulated offline mode).',
      };
    }

    if (normalized === MOCK_TEST_KEYS.REVOKED || this.revokedKeys.has(normalized)) {
      return {
        ok: true,
        status: 'revoked',
        activationId: req.activationId ?? null,
        displayKey: maskLicenseKey(normalized),
        expiresAt: null,
        customerEmail: 'pro@jsondesk.dev',
        limitActivations: 3,
      };
    }

    if (normalized === MOCK_TEST_KEYS.DISABLED || this.disabledKeys.has(normalized)) {
      return {
        ok: true,
        status: 'disabled',
        activationId: req.activationId ?? null,
        displayKey: maskLicenseKey(normalized),
        expiresAt: null,
        customerEmail: 'pro@jsondesk.dev',
        limitActivations: 3,
      };
    }

    if (normalized === MOCK_TEST_KEYS.LIMIT_REACHED) {
      return {
        ok: false,
        code: 'limit_reached',
        message: 'Activation limit reached for this license key.',
        httpStatus: 403,
      };
    }

    if (normalized === MOCK_TEST_KEYS.VALID) {
      if (req.activationId && this.deactivatedIds.has(req.activationId)) {
        return {
          ok: false,
          code: 'invalid_key',
          message: 'This device activation has been deactivated.',
          httpStatus: 404,
        };
      }
      return {
        ok: true,
        status: 'granted',
        activationId: req.activationId ?? null,
        displayKey: maskLicenseKey(normalized),
        expiresAt: null,
        customerEmail: 'pro@jsondesk.dev',
        limitActivations: 3,
      };
    }

    return {
      ok: false,
      code: 'invalid_key',
      message: 'License key not found or invalid.',
      httpStatus: 404,
    };
  }

  async deactivate(req: DeactivateLicenseRequest): Promise<DeactivateApiResult> {
    const normalized = this.normalizeKey(req.key);

    if (this.simulateNetworkError || normalized === MOCK_TEST_KEYS.NETWORK_ERROR) {
      return {
        ok: false,
        code: 'network_error',
        message: 'Unable to reach licensing server (simulated offline mode).',
      };
    }

    if (this.deactivatedIds.has(req.activationId)) {
      return {
        ok: false,
        code: 'not_found',
        message: 'Activation not found.',
        httpStatus: 404,
      };
    }

    if (normalized === MOCK_TEST_KEYS.VALID || this.activeActivations.has(req.activationId)) {
      this.activeActivations.delete(req.activationId);
      this.deactivatedIds.add(req.activationId);
      return { ok: true };
    }

    return {
      ok: false,
      code: 'not_found',
      message: 'Activation not found.',
      httpStatus: 404,
    };
  }
}
