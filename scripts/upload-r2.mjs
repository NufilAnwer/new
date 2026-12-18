#!/usr/bin/env node
/**
 * JSONDesk Cloudflare R2 Release Uploader (Pure Node.js, AWS Signature V4)
 *
 * Uploads release binaries, SHA256SUMS.txt, and release-manifest.json to
 * Cloudflare R2 under `releases/v<version>/` with appropriate Content-Type
 * and Cache-Control headers. Never prints credentials or auth headers.
 *
 * Required environment variables (unless --dry-run):
 *   R2_ACCOUNT_ID          Cloudflare Account ID
 *   R2_ACCESS_KEY_ID       R2 S3 API Access Key ID
 *   R2_SECRET_ACCESS_KEY   R2 S3 API Secret Access Key
 *   R2_BUCKET_NAME         Target R2 bucket name (e.g. jsondesk-downloads)
 *
 * Optional environment variables:
 *   R2_PUBLIC_BASE_URL     Public custom domain (e.g. https://downloads.nufillabs.com)
 *
 * Usage:
 *   node scripts/upload-r2.mjs [--dir release-artifacts] [--version 1.0.0] [--dry-run]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const UPLOADABLE_RULES = [
  {
    match: (name) => name.toLowerCase().endsWith('.dmg'),
    contentType: 'application/x-apple-diskimage',
    cacheControl: 'public, max-age=31536000, immutable',
  },
  {
    match: (name) => name.toLowerCase().endsWith('.tar.gz'),
    contentType: 'application/gzip',
    cacheControl: 'public, max-age=31536000, immutable',
  },
  {
    match: (name) => name.toLowerCase().endsWith('.zip'),
    contentType: 'application/zip',
    cacheControl: 'public, max-age=31536000, immutable',
  },
  {
    match: (name) => name.toLowerCase().endsWith('.msi'),
    contentType: 'application/x-msi',
    cacheControl: 'public, max-age=31536000, immutable',
  },
  {
    match: (name) => name.toLowerCase().endsWith('.exe'),
    contentType: 'application/vnd.microsoft.portable-executable',
    cacheControl: 'public, max-age=31536000, immutable',
  },
  {
    match: (name) => name === 'SHA256SUMS.txt',
    contentType: 'text/plain; charset=utf-8',
    cacheControl: 'public, max-age=300',
  },
  {
    match: (name) => name === 'release-manifest.json',
    contentType: 'application/json; charset=utf-8',
    cacheControl: 'public, max-age=300',
  },
];

function readPackageVersion() {
  try {
    const pkgPath = path.join(REPO_ROOT, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function normalizeVersion(raw) {
  return String(raw || '').replace(/^v/i, '').trim() || readPackageVersion();
}

function parseArgs(argv) {
  const options = {
    dir: path.join(REPO_ROOT, 'release-artifacts'),
    version: null,
    prefix: null,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir' && argv[i + 1]) {
      options.dir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--version' && argv[i + 1]) {
      options.version = argv[i + 1];
      i += 1;
    } else if (arg === '--prefix' && argv[i + 1]) {
      options.prefix = argv[i + 1].replace(/^\/+|\/+$/g, '');
      i += 1;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/upload-r2.mjs [--dir <path>] [--version <semver>] [--prefix <keyPrefix>] [--dry-run]'
      );
      process.exit(0);
    }
  }

  const version = normalizeVersion(
    options.version ||
      process.env.RELEASE_VERSION ||
      (process.env.GITHUB_REF_NAME && process.env.GITHUB_REF_NAME.startsWith('v')
        ? process.env.GITHUB_REF_NAME
        : '') ||
      readPackageVersion()
  );

  const prefix = options.prefix || `releases/v${version}`;

  return {
    dir: options.dir,
    version,
    prefix,
    dryRun: options.dryRun,
  };
}

function getMetadataForFile(filename) {
  for (const rule of UPLOADABLE_RULES) {
    if (rule.match(filename)) {
      return {
        contentType: rule.contentType,
        cacheControl: rule.cacheControl,
      };
    }
  }
  return null;
}

function collectUploadFiles(rootDir, currentDir = rootDir) {
  const files = [];
  if (!fs.existsSync(currentDir)) {
    return files;
  }

  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectUploadFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      const metadata = getMetadataForFile(entry.name);
      if (metadata) {
        const relativePath = path.relative(rootDir, fullPath).split(path.sep).join('/');
        files.push({
          fullPath,
          relativePath,
          ...metadata,
        });
      }
    }
  }

  return files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

// ---------------------------------------------------------------------------
// AWS Signature Version 4 Helpers (RFC 3986 + HMAC-SHA256)
// ---------------------------------------------------------------------------
function encodeRfc3986(str) {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeS3Path(bucket, key) {
  const segments = [bucket, ...key.split('/').filter(Boolean)];
  return `/${segments.map(encodeRfc3986).join('/')}`;
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function formatAmzDates(date = new Date()) {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    amzDate: iso, // YYYYMMDDTHHMMSSZ
    dateStamp: iso.slice(0, 8), // YYYYMMDD
  };
}

function buildSigV4Headers({
  host,
  canonicalUri,
  contentType,
  cacheControl,
  contentLength,
  payloadHash,
  accessKeyId,
  secretAccessKey,
}) {
  const region = 'auto';
  const service = 's3';
  const { amzDate, dateStamp } = formatAmzDates();

  const headersToSign = {
    'cache-control': cacheControl,
    'content-length': String(contentLength),
    'content-type': contentType,
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };

  const sortedKeys = Object.keys(headersToSign).sort();
  const canonicalHeaders = `${sortedKeys.map((k) => `${k}:${headersToSign[k]}`).join('\n')}\n`;
  const signedHeaders = sortedKeys.join(';');

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '', // empty canonical query string
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    Authorization: authorization,
    'Cache-Control': cacheControl,
    'Content-Length': String(contentLength),
    'Content-Type': contentType,
    Host: host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
}

function putObjectOnce({ host, canonicalUri, headers, filePath }) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: host,
        port: 443,
        path: canonicalUri,
        method: 'PUT',
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const status = res.statusCode || 0;
          if (status >= 200 && status < 300) {
            resolve({ status, etag: res.headers.etag || '' });
          } else {
            const body = Buffer.concat(chunks).toString('utf8').slice(0, 500);
            const err = new Error(`R2 PUT failed with HTTP ${status}: ${body}`);
            err.status = status;
            reject(err);
          }
        });
      }
    );

    req.on('error', reject);

    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => {
      req.destroy(err);
      reject(err);
    });
    stream.pipe(req);
  });
}

async function putObjectWithRetry(params, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await putObjectOnce(params);
    } catch (err) {
      lastError = err;
      const status = err && typeof err === 'object' ? err.status : undefined;
      const retryable = !status || status >= 500 || status === 429;
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = attempt * 1500;
      console.warn(`Upload attempt ${attempt} failed (${err.message}); retrying in ${delayMs}ms...`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastError;
}

function validateEnv(dryRun) {
  const required = [
    'R2_ACCOUNT_ID',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_BUCKET_NAME',
  ];

  const missing = required.filter((name) => !process.env[name] || !process.env[name].trim());
  if (missing.length > 0) {
    if (dryRun) {
      console.warn(
        `[dry-run] Missing environment variable(s): ${missing.join(', ')} (continuing dry-run with placeholders)`
      );
      return {
        accountId: process.env.R2_ACCOUNT_ID || '<R2_ACCOUNT_ID>',
        accessKeyId: '<redacted>',
        secretAccessKey: '<redacted>',
        bucketName: process.env.R2_BUCKET_NAME || '<R2_BUCKET_NAME>',
        publicBaseUrl: (process.env.R2_PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
      };
    }

    console.error(`Error: missing required R2 environment variable(s): ${missing.join(', ')}`);
    console.error('Set these variables in GitHub Actions Secrets or your local shell before uploading.');
    process.exit(1);
  }

  return {
    accountId: process.env.R2_ACCOUNT_ID.trim(),
    accessKeyId: process.env.R2_ACCESS_KEY_ID.trim(),
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY.trim(),
    bucketName: process.env.R2_BUCKET_NAME.trim(),
    publicBaseUrl: (process.env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, ''),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const env = validateEnv(opts.dryRun);

  if (!fs.existsSync(opts.dir)) {
    console.error(`Error: artifact directory not found: ${opts.dir}`);
    process.exit(1);
  }

  const files = collectUploadFiles(opts.dir);
  if (files.length === 0) {
    console.error(`Error: no uploadable release files found in ${opts.dir}`);
    process.exit(1);
  }

  const host = `${env.accountId}.r2.cloudflarestorage.com`;
  console.log(
    `${opts.dryRun ? '[DRY-RUN] ' : ''}Uploading ${files.length} file(s) for JSONDesk v${opts.version} to R2 bucket "${env.bucketName}" under "${opts.prefix}/"`
  );

  for (const file of files) {
    const stat = fs.statSync(file.fullPath);
    const payloadHash = await sha256File(file.fullPath);
    const objectKey = `${opts.prefix}/${file.relativePath}`;
    const canonicalUri = encodeS3Path(env.bucketName, objectKey);

    if (opts.dryRun) {
      console.log(
        `  [dry-run] PUT ${objectKey} (${stat.size.toLocaleString()} bytes, Content-Type: ${file.contentType}, Cache-Control: ${file.cacheControl}, sha256: ${payloadHash.slice(0, 12)}...)`
      );
      continue;
    }

    const headers = buildSigV4Headers({
      host,
      canonicalUri,
      contentType: file.contentType,
      cacheControl: file.cacheControl,
      contentLength: stat.size,
      payloadHash,
      accessKeyId: env.accessKeyId,
      secretAccessKey: env.secretAccessKey,
    });

    const result = await putObjectWithRetry({
      host,
      canonicalUri,
      headers,
      filePath: file.fullPath,
    });

    const publicUrl = env.publicBaseUrl ? ` -> ${env.publicBaseUrl}/${objectKey}` : '';
    console.log(
      `  Uploaded ${objectKey} (${stat.size.toLocaleString()} bytes, HTTP ${result.status})${publicUrl}`
    );
  }

  console.log(opts.dryRun ? 'Dry-run complete (no objects were uploaded).' : 'R2 upload complete.');
}

main().catch((err) => {
  console.error(`R2 upload failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
