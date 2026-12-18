#!/usr/bin/env node
/**
 * JSONDesk Release Checksum & Manifest Generator (Pure Node.js)
 *
 * Scans an input directory (default: release-artifacts) for release binaries
 * (.dmg, .tar.gz, .zip, .msi, .exe), computes SHA-256 digests, and writes:
 *   - SHA256SUMS.txt
 *   - release-manifest.json
 *
 * Usage:
 *   node scripts/generate-checksums.mjs [inputDir] [options]
 *
 * Options:
 *   --dir <path>         Input directory to scan (default: release-artifacts)
 *   --out <path>         Output directory for SHA256SUMS.txt & release-manifest.json (default: inputDir)
 *   --version <semver>   Release version string (default: env RELEASE_VERSION, GITHUB_REF_NAME, or package.json)
 *   --signed <bool>      Whether artifacts are code-signed & notarized ("true" | "false")
 *   --base-url <url>     Optional public base URL prefix for downloadUrl fields
 *   --allow-empty        Exit 0 even if no matching artifacts are found
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const SUPPORTED_EXTENSIONS = ['.tar.gz', '.dmg', '.zip', '.msi', '.exe'];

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
    dir: null,
    out: null,
    version: null,
    signed: process.env.RELEASE_SIGNED === 'true',
    baseUrl: (process.env.RELEASE_BASE_URL || '').replace(/\/+$/, ''),
    allowEmpty: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir' && argv[i + 1]) {
      options.dir = argv[i + 1];
      i += 1;
    } else if (arg === '--out' && argv[i + 1]) {
      options.out = argv[i + 1];
      i += 1;
    } else if (arg === '--version' && argv[i + 1]) {
      options.version = argv[i + 1];
      i += 1;
    } else if (arg === '--signed' && argv[i + 1]) {
      options.signed = argv[i + 1].toLowerCase() === 'true';
      i += 1;
    } else if (arg === '--base-url' && argv[i + 1]) {
      options.baseUrl = argv[i + 1].replace(/\/+$/, '');
      i += 1;
    } else if (arg === '--allow-empty') {
      options.allowEmpty = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/generate-checksums.mjs [inputDir] [--dir <path>] [--out <path>] [--version <ver>] [--signed true|false] [--base-url <url>] [--allow-empty]'
      );
      process.exit(0);
    } else if (!arg.startsWith('-') && !options.dir) {
      options.dir = arg;
    }
  }

  const inputDir = path.resolve(options.dir || path.join(REPO_ROOT, 'release-artifacts'));
  const outputDir = path.resolve(options.out || inputDir);
  const rawVersion =
    options.version ||
    process.env.RELEASE_VERSION ||
    (process.env.GITHUB_REF_NAME && process.env.GITHUB_REF_NAME.startsWith('v')
      ? process.env.GITHUB_REF_NAME
      : '') ||
    readPackageVersion();

  return {
    inputDir,
    outputDir,
    version: normalizeVersion(rawVersion),
    signed: options.signed,
    baseUrl: options.baseUrl,
    allowEmpty: options.allowEmpty,
  };
}

function matchExtension(filename) {
  const lower = filename.toLowerCase();
  for (const ext of SUPPORTED_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      return ext.slice(1); // strip leading dot
    }
  }
  return null;
}

function detectPlatformAndArch(filename, format) {
  const lower = filename.toLowerCase();

  let platform = 'unknown';
  if (format === 'dmg' || lower.includes('darwin') || lower.includes('macos') || lower.includes('apple')) {
    platform = 'macos';
  } else if (format === 'msi' || format === 'exe' || lower.includes('win') || lower.includes('windows')) {
    platform = 'windows';
  } else if (lower.includes('linux') || lower.includes('appimage')) {
    platform = 'linux';
  }

  let arch = 'unknown';
  if (lower.includes('aarch64') || lower.includes('arm64')) {
    arch = 'aarch64';
  } else if (lower.includes('x86_64') || lower.includes('x64') || lower.includes('amd64') || lower.includes('intel')) {
    arch = 'x86_64';
  } else if (lower.includes('universal')) {
    arch = 'universal';
  }

  return { platform, arch };
}

function walkArtifacts(rootDir, currentDir = rootDir) {
  const results = [];
  if (!fs.existsSync(currentDir)) {
    return results;
  }

  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkArtifacts(rootDir, fullPath));
    } else if (entry.isFile()) {
      const format = matchExtension(entry.name);
      if (format) {
        const relativePath = path.relative(rootDir, fullPath).split(path.sep).join('/');
        results.push({
          fullPath,
          filename: entry.name,
          relativePath,
          format,
        });
      }
    }
  }

  return results;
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

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(opts.inputDir)) {
    console.error(`Error: input directory does not exist: ${opts.inputDir}`);
    process.exit(1);
  }

  const found = walkArtifacts(opts.inputDir).sort((a, b) =>
    a.relativePath.localeCompare(b.relativePath)
  );

  if (found.length === 0 && !opts.allowEmpty) {
    console.error(
      `Error: no release artifacts (${SUPPORTED_EXTENSIONS.join(', ')}) found in ${opts.inputDir}`
    );
    process.exit(1);
  }

  const artifacts = [];
  const checksumLines = [];

  for (const item of found) {
    const stat = fs.statSync(item.fullPath);
    const sha256 = await sha256File(item.fullPath);
    const { platform, arch } = detectPlatformAndArch(item.filename, item.format);

    checksumLines.push(`${sha256}  ${item.relativePath}`);

    const entry = {
      filename: item.filename,
      relativePath: item.relativePath,
      platform,
      arch,
      format: item.format,
      sizeBytes: stat.size,
      sha256,
    };

    if (opts.baseUrl) {
      entry.downloadUrl = `${opts.baseUrl}/${item.relativePath}`;
    }

    artifacts.push(entry);
  }

  fs.mkdirSync(opts.outputDir, { recursive: true });

  const sumsPath = path.join(opts.outputDir, 'SHA256SUMS.txt');
  const sumsContent = checksumLines.length > 0 ? `${checksumLines.join('\n')}\n` : '';
  fs.writeFileSync(sumsPath, sumsContent, 'utf8');

  const manifest = {
    product: 'JSONDesk',
    vendor: 'Nufil Labs',
    version: opts.version,
    generatedAt: new Date().toISOString(),
    signed: opts.signed,
    notarized: opts.signed,
    artifacts,
  };

  const manifestPath = path.join(opts.outputDir, 'release-manifest.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log(`Processed ${artifacts.length} release artifact(s) for JSONDesk v${opts.version}`);
  for (const artifact of artifacts) {
    console.log(`  ${artifact.sha256}  ${artifact.relativePath} (${artifact.sizeBytes} bytes)`);
  }
  console.log(`Wrote ${sumsPath}`);
  console.log(`Wrote ${manifestPath}`);
}

main().catch((err) => {
  console.error(`Checksum generation failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
