export type ReleaseChannel = 'unsigned-preview' | 'signed-notarized' | string;

export interface DownloadArtifact {
  readonly id: 'arm64' | 'x64';
  readonly label: string;
  readonly architecture: string;
  readonly macModels: string;
  readonly filename: string;
  readonly url: string;
  readonly sha256: string;
  readonly checksumReady: boolean;
}

export interface SiteConfig {
  readonly brandName: string;
  readonly productName: string;
  readonly appVersion: string;
  readonly releaseDate: string;
  readonly releaseChannel: ReleaseChannel;
  readonly isUnsignedPreview: boolean;
  readonly downloadBaseUrl: string;
  readonly dmgArm64Filename: string;
  readonly dmgX64Filename: string;
  readonly dmgArm64Sha256: string;
  readonly dmgX64Sha256: string;
  readonly checkoutUrl: string;
  readonly isCheckoutConfigured: boolean;
  readonly contactEmail: string;
  readonly downloads: readonly [DownloadArtifact, DownloadArtifact];

  readonly pdfkitVersion: string;
  readonly pdfkitReleaseDate: string;
  readonly pdfkitReleaseChannel: ReleaseChannel;
  readonly isPdfKitUnsignedPreview: boolean;
  readonly pdfkitDownloadBaseUrl: string;
  readonly pdfkitDmgArm64Filename: string;
  readonly pdfkitDmgX64Filename: string;
  readonly pdfkitDmgArm64Sha256: string;
  readonly pdfkitDmgX64Sha256: string;
  readonly pdfkitCheckoutUrl: string;
  readonly isPdfKitCheckoutConfigured: boolean;
  readonly pdfkitDownloads: readonly [DownloadArtifact, DownloadArtifact];
}

export interface SiteEnvInput {
  readonly VITE_APP_VERSION?: string;
  readonly VITE_RELEASE_DATE?: string;
  readonly VITE_RELEASE_CHANNEL?: string;
  readonly VITE_DOWNLOAD_BASE_URL?: string;
  readonly VITE_DMG_ARM64_FILENAME?: string;
  readonly VITE_DMG_X64_FILENAME?: string;
  readonly VITE_DMG_ARM64_SHA256?: string;
  readonly VITE_DMG_X64_SHA256?: string;
  readonly VITE_WEBSITE_CHECKOUT_URL?: string;
  readonly VITE_CONTACT_EMAIL?: string;

  readonly VITE_PDFKIT_VERSION?: string;
  readonly VITE_PDFKIT_RELEASE_DATE?: string;
  readonly VITE_PDFKIT_RELEASE_CHANNEL?: string;
  readonly VITE_PDFKIT_DOWNLOAD_BASE_URL?: string;
  readonly VITE_PDFKIT_DMG_ARM64_FILENAME?: string;
  readonly VITE_PDFKIT_DMG_X64_FILENAME?: string;
  readonly VITE_PDFKIT_DMG_ARM64_SHA256?: string;
  readonly VITE_PDFKIT_DMG_X64_SHA256?: string;
  readonly VITE_PDFKIT_CHECKOUT_URL?: string;
}

function readEnvString(value: string | undefined, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

function isChecksumReady(sha256: string): boolean {
  return /^[a-fA-F0-9]{64}$/.test(sha256);
}

function isValidHttpUrl(url: string): boolean {
  if (!url) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function buildDownloadArtifacts(
  baseUrl: string,
  arm64Filename: string,
  x64Filename: string,
  arm64Sha256: string,
  x64Sha256: string
): readonly [DownloadArtifact, DownloadArtifact] {
  return [
    {
      id: 'arm64',
      label: 'macOS Apple Silicon',
      architecture: 'ARM64 (aarch64)',
      macModels: 'M1, M2, M3, M4 series Macs',
      filename: arm64Filename,
      url: `${baseUrl}/${arm64Filename}`,
      sha256: arm64Sha256,
      checksumReady: isChecksumReady(arm64Sha256),
    },
    {
      id: 'x64',
      label: 'macOS Intel',
      architecture: 'Intel x86_64',
      macModels: 'Intel-based Macs (macOS 12+)',
      filename: x64Filename,
      url: `${baseUrl}/${x64Filename}`,
      sha256: x64Sha256,
      checksumReady: isChecksumReady(x64Sha256),
    },
  ];
}

export function createSiteConfig(env: SiteEnvInput): SiteConfig {
  const appVersion = readEnvString(env.VITE_APP_VERSION, '1.0.0');
  const releaseDate = readEnvString(env.VITE_RELEASE_DATE, '2026-12-19');
  const releaseChannel = readEnvString(env.VITE_RELEASE_CHANNEL, 'unsigned-preview');
  const downloadBaseUrl = normalizeBaseUrl(
    readEnvString(env.VITE_DOWNLOAD_BASE_URL, '/downloads')
  );
  const dmgArm64Filename = readEnvString(env.VITE_DMG_ARM64_FILENAME, 'JSONDesk_1.0.0_aarch64.dmg');
  const dmgX64Filename = readEnvString(env.VITE_DMG_X64_FILENAME, 'JSONDesk_1.0.0_x64.dmg');
  const dmgArm64Sha256 = readEnvString(
    env.VITE_DMG_ARM64_SHA256,
    'ffe02da99b4750e4a6f19a054500246cb3d2694cc8774cf982dc5ba0df3aeb13'
  );
  const dmgX64Sha256 = readEnvString(
    env.VITE_DMG_X64_SHA256,
    'a860007a9a641f3a7ceac1eec7ce2acaa1ec825248c15f00f1ec9d66815a34a2'
  );
  const checkoutUrl = readEnvString(env.VITE_WEBSITE_CHECKOUT_URL, '');
  const contactEmail = readEnvString(env.VITE_CONTACT_EMAIL, 'support@nufillabs.com');

  const downloads = buildDownloadArtifacts(
    downloadBaseUrl,
    dmgArm64Filename,
    dmgX64Filename,
    dmgArm64Sha256,
    dmgX64Sha256
  );

  const pdfkitVersion = readEnvString(env.VITE_PDFKIT_VERSION, '1.0.0');
  const pdfkitReleaseDate = readEnvString(env.VITE_PDFKIT_RELEASE_DATE, '2026-12-19');
  const pdfkitReleaseChannel = readEnvString(env.VITE_PDFKIT_RELEASE_CHANNEL, 'unsigned-preview');
  const pdfkitDownloadBaseUrl = normalizeBaseUrl(
    readEnvString(env.VITE_PDFKIT_DOWNLOAD_BASE_URL, '/downloads/pdfkit')
  );
  const pdfkitDmgArm64Filename = readEnvString(
    env.VITE_PDFKIT_DMG_ARM64_FILENAME,
    'PDFKit_1.0.0_aarch64.dmg'
  );
  const pdfkitDmgX64Filename = readEnvString(
    env.VITE_PDFKIT_DMG_X64_FILENAME,
    'PDFKit_1.0.0_x64.dmg'
  );
  const pdfkitDmgArm64Sha256 = readEnvString(
    env.VITE_PDFKIT_DMG_ARM64_SHA256,
    '22134cbe37de944f6240bd740967aa593dae9107b5c8db32a0603b73881d875f'
  );
  const pdfkitDmgX64Sha256 = readEnvString(
    env.VITE_PDFKIT_DMG_X64_SHA256,
    '62d06962f91ba8261743fa01325200ec22c656661a89381631c4069caa03f07a'
  );
  const pdfkitCheckoutUrl = readEnvString(env.VITE_PDFKIT_CHECKOUT_URL, '');

  const pdfkitDownloads = buildDownloadArtifacts(
    pdfkitDownloadBaseUrl,
    pdfkitDmgArm64Filename,
    pdfkitDmgX64Filename,
    pdfkitDmgArm64Sha256,
    pdfkitDmgX64Sha256
  );

  return {
    brandName: 'Nufil Labs',
    productName: 'JSONDesk',
    appVersion,
    releaseDate,
    releaseChannel,
    isUnsignedPreview: releaseChannel === 'unsigned-preview',
    downloadBaseUrl,
    dmgArm64Filename,
    dmgX64Filename,
    dmgArm64Sha256,
    dmgX64Sha256,
    checkoutUrl,
    isCheckoutConfigured: isValidHttpUrl(checkoutUrl),
    contactEmail,
    downloads,

    pdfkitVersion,
    pdfkitReleaseDate,
    pdfkitReleaseChannel,
    isPdfKitUnsignedPreview: pdfkitReleaseChannel === 'unsigned-preview',
    pdfkitDownloadBaseUrl,
    pdfkitDmgArm64Filename,
    pdfkitDmgX64Filename,
    pdfkitDmgArm64Sha256,
    pdfkitDmgX64Sha256,
    pdfkitCheckoutUrl,
    isPdfKitCheckoutConfigured: isValidHttpUrl(pdfkitCheckoutUrl),
    pdfkitDownloads,
  };
}

export const siteConfig: SiteConfig = createSiteConfig(import.meta.env);
