import type { LicenseStatus, LicenseStorageAdapter, StoredLicenseRecord } from './types.js';

const VALID_LICENSE_STATUSES = new Set<LicenseStatus>([
  'none',
  'granted',
  'revoked',
  'disabled',
  'expired',
  'invalid',
]);

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isStoredLicenseRecord(value: unknown): value is StoredLicenseRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.key === 'string' &&
    typeof candidate.displayKey === 'string' &&
    isNullableString(candidate.activationId) &&
    typeof candidate.status === 'string' &&
    VALID_LICENSE_STATUSES.has(candidate.status as LicenseStatus) &&
    isNullableString(candidate.validatedAt) &&
    isNullableString(candidate.expiresAt) &&
    isNullableString(candidate.customerEmail) &&
    typeof candidate.label === 'string' &&
    (candidate.provider === 'polar' || candidate.provider === 'mock')
  );
}

function cloneRecord(record: StoredLicenseRecord): StoredLicenseRecord {
  return { ...record };
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
      return null;
    }
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function createLocalStorageAdapter(
  storageKey = 'jsondesk.license.v1',
): LicenseStorageAdapter {
  return {
    load(): StoredLicenseRecord | null {
      const store = getSafeLocalStorage();
      if (!store) {
        return null;
      }
      try {
        const raw = store.getItem(storageKey);
        if (!raw) {
          return null;
        }
        const parsed: unknown = JSON.parse(raw);
        if (!isStoredLicenseRecord(parsed)) {
          return null;
        }
        return cloneRecord(parsed);
      } catch {
        return null;
      }
    },

    save(record: StoredLicenseRecord): void {
      const store = getSafeLocalStorage();
      if (!store) {
        return;
      }
      try {
        store.setItem(storageKey, JSON.stringify(record));
      } catch {
        // Ignore storage quota or privacy-mode errors without crashing the app.
      }
    },

    clear(): void {
      const store = getSafeLocalStorage();
      if (!store) {
        return;
      }
      try {
        store.removeItem(storageKey);
      } catch {
        // Ignore storage errors without crashing the app.
      }
    },
  };
}

export function createMemoryStorageAdapter(
  initial: StoredLicenseRecord | null = null,
): LicenseStorageAdapter {
  let current: StoredLicenseRecord | null = initial ? cloneRecord(initial) : null;

  return {
    load(): StoredLicenseRecord | null {
      return current ? cloneRecord(current) : null;
    },

    save(record: StoredLicenseRecord): void {
      current = cloneRecord(record);
    },

    clear(): void {
      current = null;
    },
  };
}
