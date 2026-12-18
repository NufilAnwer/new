import { maskLicenseKey } from './entitlements.js';
import type {
  ActivateLicenseRequest,
  DeactivateApiResult,
  DeactivateLicenseRequest,
  LicenseApiAdapter,
  LicenseApiResult,
  ValidateLicenseRequest,
} from './types.js';

const DEFAULT_POLAR_BASE_URL = 'https://api.polar.sh';

export interface PolarAdapterConfig {
  organizationId: string;
  benefitId?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

async function safeParseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { detail: text };
  }
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (!isRecord(body)) {
    return fallback;
  }

  const direct = asString(body.detail) ?? asString(body.message) ?? asString(body.error_description);
  if (direct) {
    return direct;
  }

  if (Array.isArray(body.detail) && body.detail.length > 0) {
    const messages = body.detail
      .map((entry) => (isRecord(entry) ? asString(entry.msg) : asString(entry)))
      .filter((msg): msg is string => msg !== null);
    if (messages.length > 0) {
      return messages.join('; ');
    }
  }

  const errorField = asString(body.error);
  if (errorField) {
    return errorField;
  }

  return fallback;
}

function normalizeStatus(
  rawStatus: unknown,
  expiresAt: string | null,
): 'granted' | 'revoked' | 'disabled' | 'expired' {
  if (rawStatus === 'revoked') {
    return 'revoked';
  }
  if (rawStatus === 'disabled') {
    return 'disabled';
  }
  if (expiresAt !== null) {
    const expiryTime = Date.parse(expiresAt);
    if (!Number.isNaN(expiryTime) && expiryTime <= Date.now()) {
      return 'expired';
    }
  }
  return 'granted';
}

function parseLicensePayload(
  payload: unknown,
  rawKey: string,
  mode: 'activate' | 'validate',
  fallbackActivationId: string | null,
): LicenseApiResult {
  if (!isRecord(payload)) {
    return {
      ok: false,
      code: 'server_error',
      message: 'Received an unexpected response format from Polar.',
    };
  }

  const keyObject = isRecord(payload.license_key) ? payload.license_key : payload;
  const activationObject = isRecord(payload.activation) ? payload.activation : null;
  const customerObject = isRecord(keyObject.customer)
    ? keyObject.customer
    : isRecord(payload.customer)
      ? payload.customer
      : null;

  const expiresAt = asString(keyObject.expires_at);
  const status = normalizeStatus(keyObject.status ?? payload.status, expiresAt);
  const displayKey = asString(keyObject.display_key) ?? maskLicenseKey(rawKey);
  const customerEmail = customerObject ? asString(customerObject.email) : null;
  const limitActivations =
    asNumber(keyObject.limit_activations) ?? asNumber(payload.limit_activations);

  let activationId: string | null = null;
  if (mode === 'activate') {
    activationId =
      (activationObject ? asString(activationObject.id) : null) ??
      asString(payload.activation_id) ??
      asString(payload.id) ??
      null;
  } else {
    activationId =
      (activationObject ? asString(activationObject.id) : null) ??
      asString(payload.activation_id) ??
      fallbackActivationId;
  }

  return {
    ok: true,
    status,
    activationId,
    displayKey,
    expiresAt,
    customerEmail,
    limitActivations,
  };
}

function isActivationNotEnabledDetail(detailLower: string): boolean {
  return (
    detailLower.includes('does not require activation') ||
    detailLower.includes('activation is not enabled') ||
    detailLower.includes('not enabled for activation') ||
    detailLower.includes('does not have an activation limit') ||
    detailLower.includes('no activation limit') ||
    detailLower.includes('activation limit is not set')
  );
}

export class PolarLicenseAdapter implements LicenseApiAdapter {
  readonly provider = 'polar' as const;

  private readonly organizationId: string;
  private readonly benefitId?: string;
  private readonly baseUrl: string;
  private readonly fetchImpl?: typeof fetch;

  constructor(config: PolarAdapterConfig) {
    this.organizationId = config.organizationId.trim();
    this.benefitId = config.benefitId?.trim() || undefined;
    this.baseUrl = (config.baseUrl?.trim() || DEFAULT_POLAR_BASE_URL).replace(/\/+$/, '');
    this.fetchImpl = config.fetchImpl;
  }

  private getFetch(): typeof fetch {
    const fn = this.fetchImpl ?? globalThis.fetch;
    if (typeof fn !== 'function') {
      throw new Error('Fetch API is not available in this runtime.');
    }
    return fn;
  }

  private async postJson(path: string, body: Record<string, unknown>): Promise<Response> {
    const fetchFn = this.getFetch();
    return fetchFn(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

  async activate(req: ActivateLicenseRequest): Promise<LicenseApiResult> {
    const trimmedKey = req.key.trim();
    const payload: Record<string, unknown> = {
      key: trimmedKey,
      organization_id: this.organizationId,
      label: req.label,
    };
    if (req.meta && Object.keys(req.meta).length > 0) {
      payload.meta = req.meta;
    }

    let response: Response;
    try {
      response = await this.postJson('/v1/customer-portal/license-keys/activate', payload);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? `Network error while activating license: ${error.message}`
          : 'Network error while activating license.';
      return { ok: false, code: 'network_error', message };
    }

    const body = await safeParseJson(response);

    if (response.ok) {
      return parseLicensePayload(body, trimmedKey, 'activate', null);
    }

    const detail = extractErrorMessage(body, `License activation failed (HTTP ${response.status}).`);

    if (response.status === 404) {
      return {
        ok: false,
        code: 'invalid_key',
        message: detail,
        httpStatus: 404,
      };
    }

    if (response.status === 400 || response.status === 422) {
      return {
        ok: false,
        code: 'bad_request',
        message: detail,
        httpStatus: response.status,
      };
    }

    if (response.status === 403) {
      const detailLower = detail.toLowerCase();
      if (detailLower.includes('revoked')) {
        return { ok: false, code: 'revoked', message: detail, httpStatus: 403 };
      }
      if (detailLower.includes('disabled')) {
        return { ok: false, code: 'disabled', message: detail, httpStatus: 403 };
      }
      if (isActivationNotEnabledDetail(detailLower)) {
        return this.validate({ key: trimmedKey });
      }
      return {
        ok: false,
        code: 'limit_reached',
        message: detail,
        httpStatus: 403,
      };
    }

    return {
      ok: false,
      code: 'server_error',
      message: detail,
      httpStatus: response.status,
    };
  }

  async validate(req: ValidateLicenseRequest): Promise<LicenseApiResult> {
    const trimmedKey = req.key.trim();
    const payload: Record<string, unknown> = {
      key: trimmedKey,
      organization_id: this.organizationId,
    };
    if (req.activationId) {
      payload.activation_id = req.activationId;
    }
    if (this.benefitId) {
      payload.benefit_id = this.benefitId;
    }

    let response: Response;
    try {
      response = await this.postJson('/v1/customer-portal/license-keys/validate', payload);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? `Network error while validating license: ${error.message}`
          : 'Network error while validating license.';
      return { ok: false, code: 'network_error', message };
    }

    const body = await safeParseJson(response);

    if (response.ok) {
      return parseLicensePayload(body, trimmedKey, 'validate', req.activationId ?? null);
    }

    const detail = extractErrorMessage(body, `License validation failed (HTTP ${response.status}).`);

    if (response.status === 404) {
      return {
        ok: false,
        code: 'invalid_key',
        message: detail,
        httpStatus: 404,
      };
    }

    if (response.status === 400 || response.status === 422) {
      return {
        ok: false,
        code: 'bad_request',
        message: detail,
        httpStatus: response.status,
      };
    }

    if (response.status === 403) {
      const detailLower = detail.toLowerCase();
      if (detailLower.includes('disabled')) {
        return { ok: false, code: 'disabled', message: detail, httpStatus: 403 };
      }
      if (
        detailLower.includes('limit') ||
        detailLower.includes('maximum') ||
        detailLower.includes('exceeded')
      ) {
        return { ok: false, code: 'limit_reached', message: detail, httpStatus: 403 };
      }
      return { ok: false, code: 'revoked', message: detail, httpStatus: 403 };
    }

    return {
      ok: false,
      code: 'server_error',
      message: detail,
      httpStatus: response.status,
    };
  }

  async deactivate(req: DeactivateLicenseRequest): Promise<DeactivateApiResult> {
    const payload = {
      key: req.key.trim(),
      organization_id: this.organizationId,
      activation_id: req.activationId,
    };

    let response: Response;
    try {
      response = await this.postJson('/v1/customer-portal/license-keys/deactivate', payload);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? `Network error while deactivating license: ${error.message}`
          : 'Network error while deactivating license.';
      return { ok: false, code: 'network_error', message };
    }

    if (response.status === 204 || response.status === 200 || response.ok) {
      return { ok: true };
    }

    const body = await safeParseJson(response);
    const detail = extractErrorMessage(
      body,
      `License deactivation failed (HTTP ${response.status}).`,
    );

    if (response.status === 404) {
      return {
        ok: false,
        code: 'not_found',
        message: detail,
        httpStatus: 404,
      };
    }

    return {
      ok: false,
      code: 'server_error',
      message: detail,
      httpStatus: response.status,
    };
  }
}
