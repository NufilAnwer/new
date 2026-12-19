/// <reference types="vite/client" />

interface ImportMetaEnv {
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

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
