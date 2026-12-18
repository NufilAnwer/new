import { computeEntitlements, maskLicenseKey } from './entitlements.js';
import { MockLicenseAdapter } from './mockAdapter.js';
import { PolarLicenseAdapter } from './polarAdapter.js';
import { createLocalStorageAdapter } from './storage.js';
import type {
  ActivationStatus,
  FeatureKey,
  LicenseApiAdapter,
  LicenseSnapshot,
  LicenseStatus,
  LicenseStorageAdapter,
  NetworkState,
  StoredLicenseRecord,
} from './types.js';

export type LicenseSnapshotListener = (snapshot: LicenseSnapshot) => void;

export interface EntitlementServiceOptions {
  adapter: LicenseApiAdapter;
  storage?: LicenseStorageAdapter;
  isLivePaymentConfigured?: boolean;
  checkoutUrl?: string | null;
  defaultLabel?: string;
}

const DEFAULT_DEVICE_LABEL = 'JSONDesk Desktop';

function getNonGrantedStatusMessage(status: 'revoked' | 'disabled' | 'expired'): string {
  switch (status) {
    case 'revoked':
      return 'This license key has been revoked. Pro features have been disabled.';
    case 'disabled':
      return 'This license key has been disabled. Pro features have been disabled.';
    case 'expired':
      return 'This license key has expired. Pro features have been disabled.';
  }
}

export class EntitlementService {
  private readonly adapter: LicenseApiAdapter;
  private readonly storage: LicenseStorageAdapter;
  private readonly isLivePaymentConfigured: boolean;
  private readonly checkoutUrl: string | null;
  private readonly defaultLabel: string;
  private readonly listeners = new Set<LicenseSnapshotListener>();

  private licenseStatus: LicenseStatus;
  private activationStatus: ActivationStatus;
  private networkState: NetworkState;
  private record: StoredLicenseRecord | null;
  private lastError: string | null;
  private lastCheckedAt: string | null;

  constructor(options: EntitlementServiceOptions) {
    this.adapter = options.adapter;
    this.storage = options.storage ?? createLocalStorageAdapter();
    this.isLivePaymentConfigured = options.isLivePaymentConfigured ?? options.adapter.provider === 'polar';
    this.checkoutUrl = options.checkoutUrl ?? null;
    this.defaultLabel = options.defaultLabel ?? DEFAULT_DEVICE_LABEL;

    const stored = this.storage.load();
    if (stored) {
      this.record = stored;
      this.licenseStatus = stored.status;
      this.activationStatus = stored.status === 'granted' ? 'activated' : 'unactivated';
      this.lastCheckedAt = stored.validatedAt;
    } else {
      this.record = null;
      this.licenseStatus = 'none';
      this.activationStatus = 'unactivated';
      this.lastCheckedAt = null;
    }

    this.networkState = 'idle';
    this.lastError = null;
  }

  getSnapshot(): LicenseSnapshot {
    const entitlements = computeEntitlements(this.licenseStatus);
    return {
      licenseStatus: this.licenseStatus,
      activationStatus: this.activationStatus,
      networkState: this.networkState,
      entitlements,
      isPro: this.licenseStatus === 'granted',
      provider: this.adapter.provider,
      isLivePaymentConfigured: this.isLivePaymentConfigured,
      checkoutUrl: this.checkoutUrl,
      record: this.record ? { ...this.record } : null,
      lastError: this.lastError,
      lastCheckedAt: this.lastCheckedAt,
    };
  }

  subscribe(listener: LicenseSnapshotListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  canUse(feature: FeatureKey): boolean {
    return computeEntitlements(this.licenseStatus)[feature];
  }

  async activateLicense(key: string, label?: string): Promise<LicenseSnapshot> {
    const trimmedKey = key.trim();
    const effectiveLabel = label?.trim() || this.defaultLabel;

    if (!trimmedKey) {
      this.activationStatus = 'error';
      if (this.licenseStatus !== 'granted') {
        this.licenseStatus = 'invalid';
      }
      this.lastError = 'Please enter a valid license key.';
      return this.emit();
    }

    this.activationStatus = 'activating';
    this.lastError = null;
    this.emit();

    const result = await this.adapter.activate({
      key: trimmedKey,
      label: effectiveLabel,
    });
    const now = new Date().toISOString();
    this.lastCheckedAt = now;

    if (result.ok) {
      const nextRecord: StoredLicenseRecord = {
        key: trimmedKey,
        displayKey: result.displayKey || maskLicenseKey(trimmedKey),
        activationId: result.activationId,
        status: result.status,
        validatedAt: now,
        expiresAt: result.expiresAt,
        customerEmail: result.customerEmail,
        label: effectiveLabel,
        provider: this.adapter.provider,
      };

      this.record = nextRecord;
      this.storage.save(nextRecord);
      this.networkState = 'online';
      this.licenseStatus = result.status;

      if (result.status === 'granted') {
        this.activationStatus = 'activated';
        this.lastError = null;
      } else {
        this.activationStatus = 'error';
        this.lastError = getNonGrantedStatusMessage(result.status);
      }

      return this.emit();
    }

    this.lastError = result.message;

    switch (result.code) {
      case 'network_error':
        this.networkState = 'offline';
        this.activationStatus = 'error';
        if (this.licenseStatus !== 'granted') {
          this.licenseStatus = 'none';
        }
        break;

      case 'limit_reached':
        this.networkState = 'online';
        this.activationStatus = 'limit_reached';
        if (this.licenseStatus !== 'granted') {
          this.licenseStatus = 'none';
        }
        break;

      case 'revoked':
        this.networkState = 'online';
        this.activationStatus = 'error';
        this.licenseStatus = 'revoked';
        break;

      case 'disabled':
        this.networkState = 'online';
        this.activationStatus = 'error';
        this.licenseStatus = 'disabled';
        break;

      case 'invalid_key':
        this.networkState = 'online';
        this.activationStatus = 'error';
        this.licenseStatus = 'invalid';
        break;

      case 'bad_request':
        this.networkState = 'error';
        this.activationStatus = 'error';
        if (this.licenseStatus !== 'granted') {
          this.licenseStatus = 'invalid';
        }
        break;

      case 'server_error':
        this.networkState = 'error';
        this.activationStatus = 'error';
        break;
    }

    return this.emit();
  }

  async validateStoredLicense(): Promise<LicenseSnapshot> {
    const currentRecord = this.record ?? this.storage.load();

    if (!currentRecord) {
      this.record = null;
      this.licenseStatus = 'none';
      this.activationStatus = 'unactivated';
      this.lastError = null;
      return this.emit();
    }

    const result = await this.adapter.validate({
      key: currentRecord.key,
      activationId: currentRecord.activationId,
    });
    const now = new Date().toISOString();
    this.lastCheckedAt = now;

    if (result.ok) {
      const updatedRecord: StoredLicenseRecord = {
        ...currentRecord,
        displayKey: result.displayKey || currentRecord.displayKey,
        activationId: result.activationId ?? currentRecord.activationId,
        status: result.status,
        validatedAt: now,
        expiresAt: result.expiresAt,
        customerEmail: result.customerEmail ?? currentRecord.customerEmail,
        provider: this.adapter.provider,
      };

      this.record = updatedRecord;
      this.storage.save(updatedRecord);
      this.networkState = 'online';
      this.licenseStatus = result.status;

      if (result.status === 'granted') {
        this.activationStatus = 'activated';
        this.lastError = null;
      } else {
        this.activationStatus = 'error';
        this.lastError = getNonGrantedStatusMessage(result.status);
      }

      return this.emit();
    }

    if (result.code === 'network_error') {
      // Preserve offline grace state for an already-granted local license.
      this.networkState = 'offline';
      if (currentRecord.status === 'granted') {
        this.licenseStatus = 'granted';
        this.activationStatus = 'activated';
        this.lastError =
          'Offline: unable to re-validate license right now. Your activated Pro license remains available offline.';
      } else {
        this.lastError = result.message;
      }
      return this.emit();
    }

    if (
      result.code === 'revoked' ||
      result.code === 'disabled' ||
      result.code === 'invalid_key'
    ) {
      const downgradedStatus: LicenseStatus =
        result.code === 'revoked'
          ? 'revoked'
          : result.code === 'disabled'
            ? 'disabled'
            : 'invalid';

      const updatedRecord: StoredLicenseRecord = {
        ...currentRecord,
        status: downgradedStatus,
        validatedAt: now,
      };

      this.record = updatedRecord;
      this.storage.save(updatedRecord);
      this.networkState = 'online';
      this.licenseStatus = downgradedStatus;
      this.activationStatus = 'error';
      this.lastError = result.message;
      return this.emit();
    }

    if (result.code === 'limit_reached') {
      const updatedRecord: StoredLicenseRecord = {
        ...currentRecord,
        status: 'none',
        validatedAt: now,
      };

      this.record = updatedRecord;
      this.storage.save(updatedRecord);
      this.networkState = 'online';
      this.licenseStatus = 'none';
      this.activationStatus = 'limit_reached';
      this.lastError = result.message;
      return this.emit();
    }

    // Transient server or request error: keep existing offline grace state if already granted.
    this.networkState = 'error';
    this.lastError = result.message;
    if (currentRecord.status === 'granted') {
      this.licenseStatus = 'granted';
      this.activationStatus = 'activated';
    } else {
      this.activationStatus = 'error';
    }
    return this.emit();
  }

  async deactivateLicense(): Promise<LicenseSnapshot> {
    const currentRecord = this.record ?? this.storage.load();

    if (!currentRecord) {
      return this.clearLocalLicense();
    }

    this.activationStatus = 'deactivating';
    this.lastError = null;
    this.emit();

    if (!currentRecord.activationId) {
      this.storage.clear();
      this.record = null;
      this.licenseStatus = 'none';
      this.activationStatus = 'unactivated';
      this.lastError = null;
      return this.emit();
    }

    const result = await this.adapter.deactivate({
      key: currentRecord.key,
      activationId: currentRecord.activationId,
    });
    const now = new Date().toISOString();
    this.lastCheckedAt = now;

    if (result.ok || result.code === 'not_found') {
      this.storage.clear();
      this.record = null;
      this.licenseStatus = 'none';
      this.activationStatus = 'unactivated';
      this.networkState = 'online';
      this.lastError = null;
      return this.emit();
    }

    if (result.code === 'network_error') {
      this.networkState = 'offline';
      this.activationStatus = currentRecord.status === 'granted' ? 'activated' : 'error';
      this.lastError = result.message;
      return this.emit();
    }

    this.networkState = 'error';
    this.activationStatus = currentRecord.status === 'granted' ? 'activated' : 'error';
    this.lastError = result.message;
    return this.emit();
  }

  clearLocalLicense(): LicenseSnapshot {
    this.storage.clear();
    this.record = null;
    this.licenseStatus = 'none';
    this.activationStatus = 'unactivated';
    this.lastError = null;
    return this.emit();
  }

  private emit(): LicenseSnapshot {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
    return snapshot;
  }
}

export function createEntitlementServiceFromEnv(
  env: Record<string, string | undefined>,
  storage?: LicenseStorageAdapter,
): EntitlementService {
  const provider = env.VITE_LICENSE_PROVIDER?.trim().toLowerCase();
  const organizationId = env.VITE_POLAR_ORGANIZATION_ID?.trim() ?? '';
  const benefitId = env.VITE_POLAR_BENEFIT_ID?.trim() || undefined;
  const baseUrl = env.VITE_POLAR_API_BASE_URL?.trim() || undefined;
  const checkoutUrl = env.VITE_POLAR_CHECKOUT_URL?.trim() || null;

  if (provider === 'polar' && organizationId.length > 0) {
    const adapter = new PolarLicenseAdapter({
      organizationId,
      benefitId,
      baseUrl,
    });

    return new EntitlementService({
      adapter,
      storage,
      isLivePaymentConfigured: true,
      checkoutUrl,
    });
  }

  return new EntitlementService({
    adapter: new MockLicenseAdapter(),
    storage,
    isLivePaymentConfigured: false,
    checkoutUrl: null,
  });
}
