export type FeatureKey =
  | 'editor'
  | 'formatter'
  | 'minifier'
  | 'validator'
  | 'basicTree'
  | 'fileImportExport'
  | 'compare'
  | 'advancedTree'
  | 'propertyPathCopy'
  | 'savedWorkspaces'
  | 'devUtilities';

export type LicenseStatus =
  | 'none'
  | 'granted'
  | 'revoked'
  | 'disabled'
  | 'expired'
  | 'invalid';

export type ActivationStatus =
  | 'unactivated'
  | 'activating'
  | 'activated'
  | 'deactivating'
  | 'limit_reached'
  | 'error';

export type NetworkState = 'idle' | 'online' | 'offline' | 'error';

export type EntitlementMap = Record<FeatureKey, boolean>;

export interface StoredLicenseRecord {
  key: string;
  displayKey: string;
  activationId: string | null;
  status: LicenseStatus;
  validatedAt: string | null;
  expiresAt: string | null;
  customerEmail: string | null;
  label: string;
  provider: 'polar' | 'mock';
}

export interface LicenseSnapshot {
  licenseStatus: LicenseStatus;
  activationStatus: ActivationStatus;
  networkState: NetworkState;
  entitlements: EntitlementMap;
  isPro: boolean;
  provider: 'polar' | 'mock';
  isLivePaymentConfigured: boolean;
  checkoutUrl: string | null;
  record: StoredLicenseRecord | null;
  lastError: string | null;
  lastCheckedAt: string | null;
}

export interface ActivateLicenseRequest {
  key: string;
  label: string;
  meta?: Record<string, string>;
}

export interface ValidateLicenseRequest {
  key: string;
  activationId?: string | null;
}

export interface DeactivateLicenseRequest {
  key: string;
  activationId: string;
}

export type LicenseApiResult =
  | {
      ok: true;
      status: 'granted' | 'revoked' | 'disabled' | 'expired';
      activationId: string | null;
      displayKey: string;
      expiresAt: string | null;
      customerEmail: string | null;
      limitActivations: number | null;
    }
  | {
      ok: false;
      code:
        | 'invalid_key'
        | 'limit_reached'
        | 'revoked'
        | 'disabled'
        | 'network_error'
        | 'bad_request'
        | 'server_error';
      message: string;
      httpStatus?: number;
    };

export type DeactivateApiResult =
  | { ok: true }
  | {
      ok: false;
      code: 'not_found' | 'network_error' | 'server_error';
      message: string;
      httpStatus?: number;
    };

export interface LicenseApiAdapter {
  readonly provider: 'polar' | 'mock';
  activate(req: ActivateLicenseRequest): Promise<LicenseApiResult>;
  validate(req: ValidateLicenseRequest): Promise<LicenseApiResult>;
  deactivate(req: DeactivateLicenseRequest): Promise<DeactivateApiResult>;
}

export interface LicenseStorageAdapter {
  load(): StoredLicenseRecord | null;
  save(record: StoredLicenseRecord): void;
  clear(): void;
}
