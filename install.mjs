#!/usr/bin/env node
/**
 * chuanban-antigravity-theme-patch · macOS 专属一键安装、自检、CDP 接力重启、安全模式验证、打包与回滚 CLI (install.mjs)
 *
 * 支持子命令：
 *   node install.mjs install        [--channel auto|stable|insiders] [--preset native|morandi|absolutely|meadow|claude-desktop-purewhite|vintage-deep] [--dark-preset onyx|claude-warm|forest-night] [--sync-user] [--with-launcher] [--no-service] [--target-dir <dir>]
 *   node install.mjs upgrade        [--check] [--channel auto|stable|insiders] [--dry-run] [--version <vX.Y.Z>] [--force] [--target-dir <dir>] [--manifest-url <url>]
 *   node install.mjs relaunch       [--channel auto|stable|insiders] [--force] [--target-dir <dir>]
 *   node install.mjs download-fonts [--dir <download-dir>] [--all] [--force] [--super-ttc] [--mirror <cloudflare-r2|github-release|google-drive>] [--mirror-order <csv>]
 *   node install.mjs install-fonts  --auto-download [--dir <download-dir>] [--all] [--force] [--super-ttc] [--mirror <cloudflare-r2|github-release|google-drive>] [--mirror-order <csv>]
 *   node install.mjs install-fonts  --from <font-folder-or-zip-path>
 *   node install.mjs doctor         [--channel auto|stable|insiders] [--target-dir <dir>]
 *   node install.mjs token-analytics [--port <port>] [--no-open] [--target-dir <dir>]
 *   node install.mjs verify         [--safe-mode] [--channel auto|stable|insiders] [--target-dir <dir>]
 *   node install.mjs rollback       [--target-dir <dir>]
 *   node install.mjs uninstall      [--target-dir <dir>]
 *   node install.mjs build-manifest
 *   node install.mjs pack           [--update-bundle]
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { execFile, execSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 屏蔽 Node 22.x 动态探测 node:sqlite 时的 ExperimentalWarning 噪声，保持 doctor/verify JSON 输出纯净
const _origEmitWarning = process.emitWarning;
process.emitWarning = function (warning, ...rest) {
  const type = typeof rest[0] === 'string' ? rest[0] : rest[0] && rest[0].type;
  if (type === 'ExperimentalWarning' || (warning && warning.name === 'ExperimentalWarning')) return;
  return _origEmitWarning.call(this, warning, ...rest);
};

const GOOGLE_DRIVE_URL = 'https://drive.google.com/drive/folders/1NX92SgVUqtSjWg6bt6sIJXy-cn7J_boC';
const SARASA_SPLIT_VIEW_URL = 'https://drive.google.com/file/d/1iVVvZXtwUcDiHy42tJ25X6N-JlOf3l7A/view?usp=sharing';
const SARASA_GITHUB_RELEASES_URL = 'https://github.com/be5invis/Sarasa-Gothic/releases';
const NOTION_GUIDE_URL = 'https://chuanban.notion.site/chuanban-antigravity-theme-patch-db7c5846f37546be9481cd791aed0554';
const FEISHU_LANDING_URL = 'https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd';
const FEISHU_FONT_MIRROR_URL = 'https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc';
const GITHUB_REPO_URL = 'https://github.com/henrychou0312/chuanban-antigravity-theme';
const GITHUB_RELEASES_LATEST_URL = `${GITHUB_REPO_URL}/releases/latest`;
const UPDATE_MANIFEST_MIRRORS = [
  { id: 'github-release', url: `${GITHUB_REPO_URL}/releases/latest/download/latest.json` }
];
const UPSTREAM_REPO_URL = 'https://github.com/Anarcadia/chuanban-antigravity-theme-patch';
const R2_FONT_MIRROR_BASE_URL = 'https://img.chuanban.cc/fonts/chuanban-suite';
const GITHUB_FONT_MIRROR_TAG = 'fonts-sarasa-v1.0.43';
const GITHUB_FONT_MIRROR_BASE_URL = `${UPSTREAM_REPO_URL}/releases/download/${GITHUB_FONT_MIRROR_TAG}`;
const R2_SARASA_SPLIT_URL = `${R2_FONT_MIRROR_BASE_URL}/Windows-Sarasa-Split-SC-TTF-v1.0.43.zip`;
const GITHUB_SARASA_SPLIT_URL = `${GITHUB_FONT_MIRROR_BASE_URL}/Windows-Sarasa-Split-SC-TTF-v1.0.43.zip`;

function isLoopbackHttpUrl(urlStr) {
  try {
    const u = new URL(String(urlStr || '').trim());
    return (
      u.protocol === 'http:' &&
      (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === '[::1]')
    );
  } catch {
    return false;
  }
}

function withManifestCacheBust(urlStr) {
  try {
    const u = new URL(String(urlStr || '').trim());
    if (u.protocol !== 'https:') return urlStr;
    u.searchParams.set('_cb', String(Math.floor(Date.now() / 60000)));
    return u.toString();
  } catch {
    return urlStr;
  }
}

function readActiveLoopbackUpdateTestConfig(targetDir = null) {
  const validateOrigin = (raw) => {
    const s = String(raw || '').trim().replace(/\/+$/, '');
    const m = s.match(/^http:\/\/127\.0\.0\.1:(\d{4,5})$/);
    if (!m) return null;
    const port = Number(m[1]);
    if (!Number.isInteger(port) || port < 1024 || port > 65535) return null;
    return `http://127.0.0.1:${port}`;
  };
  const envOrigin = validateOrigin(process.env.AG_LOOPBACK_UPDATE_ORIGIN);
  if (envOrigin) {
    return {
      origin: envOrigin,
      ghManifestUrl: `${envOrigin}/gh/latest.json`,
      ghLatestRedirectUrl: `${envOrigin}/gh/releases/latest`
    };
  }
  if (!targetDir) return null;
  try {
    const cfgPath = path.join(targetDir, '.cache', 'loopback-update-test.json');
    if (!fs.existsSync(cfgPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const fileOrigin = validateOrigin(parsed?.origin);
    if (!fileOrigin) return null;
    const now = Date.now();
    const exp = Number(parsed?.expiresAt || 0);
    if (!Number.isFinite(exp) || exp <= now || exp - now > 3600 * 1000) return null;
    const srvPid = Number(parsed?.serverPid || 0);
    if (srvPid > 0) {
      try {
        process.kill(srvPid, 0);
      } catch (e) {
        if (!e || e.code !== 'EPERM') return null;
      }
    }
    return {
      origin: fileOrigin,
      ghManifestUrl: `${fileOrigin}/gh/latest.json`,
      ghLatestRedirectUrl: `${fileOrigin}/gh/releases/latest`
    };
  } catch {
    return null;
  }
}

function isAllowedUpdateUrl(urlStr, { allowLoopbackOrigin = null } = {}) {
  try {
    const u = new URL(String(urlStr || '').trim());
    if (allowLoopbackOrigin && u.origin === allowLoopbackOrigin && isLoopbackHttpUrl(u.href)) {
      return true;
    }
    if (u.protocol !== 'https:') return false;
    if (
      u.hostname === 'github.com' &&
      (u.pathname === '/henrychou0312/chuanban-antigravity-theme/releases' ||
        u.pathname.startsWith('/henrychou0312/chuanban-antigravity-theme/releases/'))
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function buildGoogleDriveDirectUrl(fileId) {
  return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
}

const FONT_DOWNLOAD_CATALOG = {
  anthropicSerifRegular: {
    id: 'anthropicSerifRegular',
    label: 'Anthropic Serif Regular',
    filename: 'AnthropicSerif-Regular.ttf',
    driveFileId: '1RZ1rMYYFlr5B-slSSZV-DCJtv5AfTMUV',
    sha256: '5806e7fbfebfe6683fdb2c16d8eb91b98ccd6b4ba0d477e8f5167782e0d7b009',
    mirrors: [
      { id: 'cloudflare-r2', url: `${R2_FONT_MIRROR_BASE_URL}/AnthropicSerif-Regular.ttf` },
      { id: 'google-drive', url: buildGoogleDriveDirectUrl('1RZ1rMYYFlr5B-slSSZV-DCJtv5AfTMUV') }
    ],
    url: `${R2_FONT_MIRROR_BASE_URL}/AnthropicSerif-Regular.ttf`,
    kind: 'font',
    minBytes: 100 * 1024,
    timeoutSec: 120
  },
  anthropicSerifBold: {
    id: 'anthropicSerifBold',
    label: 'Anthropic Serif Bold',
    filename: 'AnthropicSerif-Bold.ttf',
    driveFileId: '1-LJfTa1wasIqkoCCHI4mfVyh8tzreiAO',
    sha256: '3e0d9660390f1800f229e2724cf0b09030ec53188cd3d361ca210077ce564426',
    mirrors: [
      { id: 'cloudflare-r2', url: `${R2_FONT_MIRROR_BASE_URL}/AnthropicSerif-Bold.ttf` },
      { id: 'google-drive', url: buildGoogleDriveDirectUrl('1-LJfTa1wasIqkoCCHI4mfVyh8tzreiAO') }
    ],
    url: `${R2_FONT_MIRROR_BASE_URL}/AnthropicSerif-Bold.ttf`,
    kind: 'font',
    minBytes: 100 * 1024,
    timeoutSec: 120
  },
  anthropicMonoRegular: {
    id: 'anthropicMonoRegular',
    label: 'Anthropic Mono Regular',
    filename: 'AnthropicMono-Regular.ttf',
    driveFileId: '1NK_1Q2MBl5yHw94pC_kbzybDgqEFCZVk',
    sha256: '0e686e9d651bf3b7448bbc7ec5c5ffd48e3ae9b07710d26ed332170487f60295',
    mirrors: [
      { id: 'cloudflare-r2', url: `${R2_FONT_MIRROR_BASE_URL}/AnthropicMono-Regular.ttf` },
      { id: 'google-drive', url: buildGoogleDriveDirectUrl('1NK_1Q2MBl5yHw94pC_kbzybDgqEFCZVk') }
    ],
    url: `${R2_FONT_MIRROR_BASE_URL}/AnthropicMono-Regular.ttf`,
    kind: 'font',
    minBytes: 50 * 1024,
    timeoutSec: 120
  },
  sarasaSplitScZip: {
    id: 'sarasaSplitScZip',
    label: 'Sarasa Gothic SC Split TTF (14 weights, 170 MB ZIP)',
    filename: 'Windows-Sarasa-Split-SC-TTF-v1.0.43.zip',
    driveFileId: '1iVVvZXtwUcDiHy42tJ25X6N-JlOf3l7A',
    sha256: '5add515b1bdc35a246e2507f34b3fce45e517e156842e81a948ca91e51dafde3',
    mirrors: [
      { id: 'cloudflare-r2', url: R2_SARASA_SPLIT_URL },
      { id: 'github-release', url: GITHUB_SARASA_SPLIT_URL },
      { id: 'google-drive', url: buildGoogleDriveDirectUrl('1iVVvZXtwUcDiHy42tJ25X6N-JlOf3l7A') }
    ],
    url: R2_SARASA_SPLIT_URL,
    viewUrl: R2_SARASA_SPLIT_URL,
    kind: 'zip',
    minBytes: 50 * 1024 * 1024,
    timeoutSec: 600
  },
  sarasaSuperTtc: {
    id: 'sarasaSuperTtc',
    label: 'Sarasa Gothic SuperTTC (791 MB TTC, optional)',
    filename: 'Sarasa-SuperTTC.ttc',
    driveFileId: '1i7mqpF2UpjCSR9oBPvPAD3CB6TJn9mwu',
    sha256: 'c66ea03101e8615e3205dc383323f7a3c3100ef783f228b3d877d38ce84ff314',
    mirrors: [
      { id: 'github-release', url: `${GITHUB_FONT_MIRROR_BASE_URL}/Sarasa-SuperTTC.ttc` },
      { id: 'google-drive', url: buildGoogleDriveDirectUrl('1i7mqpF2UpjCSR9oBPvPAD3CB6TJn9mwu') }
    ],
    url: `${GITHUB_FONT_MIRROR_BASE_URL}/Sarasa-SuperTTC.ttc`,
    kind: 'font',
    minBytes: 200 * 1024 * 1024,
    timeoutSec: 1200
  }
};

const ALLOWED_ORIGINS = [
  'http://127.0.0.1',
  'https://127.0.0.1',
  'http://localhost',
  'https://localhost',
  'vscode-file://'
];

const args = process.argv.slice(2);
const subcommand = args.find((a) => !a.startsWith('-')) || 'help';
const hasFlag = (f) => args.some((a) => a === f || a.startsWith(f + '='));
function getArg(flag, fallback = null) {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && i + 1 < args.length) return args[i + 1];
    if (args[i].startsWith(flag + '=')) return args[i].slice(flag.length + 1);
  }
  return fallback;
}

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function canonicalPath(p) {
  const resolved = path.resolve(p);
  try {
    return fs.realpathSync.native ? fs.realpathSync.native(resolved) : fs.realpathSync(resolved);
  } catch {
    const parent = path.dirname(resolved);
    if (parent && parent !== resolved) {
      try {
        const realParent = fs.realpathSync.native ? fs.realpathSync.native(parent) : fs.realpathSync(parent);
        return path.join(realParent, path.basename(resolved));
      } catch {}
    }
    return resolved;
  }
}

function isSameTargetPath(a, b) {
  return canonicalPath(a).toLowerCase() === canonicalPath(b).toLowerCase();
}

function resolveGlobalInstallDir() {
  return path.join(os.homedir(), '.gemini', 'antigravity', 'theme-patch');
}

function resolveDefaultTargetDir() {
  const installed = resolveGlobalInstallDir();
  if (fs.existsSync(path.join(installed, 'core', 'daemon.mjs'))) {
    return installed;
  }
  return __dirname;
}

// ============================================================================
// 1. 生成与校验 core/manifest.json 及 dist/ 发行包
// ============================================================================
const BUNDLED_OFFICIAL_PLUGINS = ['chuanban-antigravity-themes', 'chuanban-token-analytics'];

function buildManifest(baseDir = __dirname) {
  const coreDir = path.join(baseDir, 'core');
  const files = ['daemon.mjs', 'runtime.js', 'theme.css', 'i18n.json'];
  const entries = {};
  for (const name of files) {
    const p = path.join(coreDir, name);
    if (!fs.existsSync(p)) {
      throw new Error(`Missing core file: ${p}`);
    }
    const stat = fs.statSync(p);
    entries[name] = {
      sha256: sha256File(p),
      bytes: stat.size
    };
  }
  const targetVersion = '6.3.10';
  const daemonSrc = fs.readFileSync(path.join(coreDir, 'daemon.mjs'), 'utf8');
  const escapedTargetVer = targetVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!new RegExp(`-v${escapedTargetVer}(?:-en)?['"]`).test(daemonSrc)) {
    throw new Error(`core/daemon.mjs BASE_VERSION does not exactly match manifest version v${targetVersion}`);
  }
  const manifest = {
    name: 'chuanban-antigravity-theme-patch',
    version: targetVersion,
    platform: 'darwin',
    minNodeVersion: '22.0.0',
    minAntigravityVersion: '2.34.0',
    minInsidersBuild: DEFAULT_MIN_INSIDERS_BUILD,
    fullMetricsNodeVersion: '22.13.0',
    bundledPlugins: BUNDLED_OFFICIAL_PLUGINS,
    distribution: {
      notionGuide: NOTION_GUIDE_URL,
      feishuLandingPage: FEISHU_LANDING_URL,
      feishuFontMirror: FEISHU_FONT_MIRROR_URL,
      googleDriveFullBundle: GOOGLE_DRIVE_URL,
      githubRepo: GITHUB_REPO_URL,
      upstreamRepo: UPSTREAM_REPO_URL
    },
    files: entries
  };
  const manifestPath = path.join(coreDir, 'manifest.json');
  const nextManifestText = JSON.stringify(manifest, null, 2) + '\n';
  const prevManifestText = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : null;
  if (prevManifestText !== nextManifestText) {
    fs.writeFileSync(manifestPath, nextManifestText, 'utf8');
  }
  return manifest;
}

function collectPackEntries(baseDir, includeItems) {
  const allowedUserFiles = new Set(['config.json', 'custom.css', 'i18n.override.json']);
  const skipNames = new Set(['.DS_Store']);
  const entriesToPack = [];
  const collectEntries = (relPosix) => {
    const fullPath = path.join(baseDir, ...relPosix.split('/'));
    if (!fs.existsSync(fullPath)) return;
    const st = fs.statSync(fullPath);
    if (st.isDirectory()) {
      for (const child of fs.readdirSync(fullPath).sort()) {
        if (skipNames.has(child)) continue;
        if (relPosix === 'user' && !allowedUserFiles.has(child)) continue;
        collectEntries(`${relPosix}/${child}`);
      }
    } else if (st.isFile()) {
      entriesToPack.push({ abs: fullPath, entry: relPosix });
    }
  };
  for (const item of includeItems) {
    collectEntries(item.replace(/\\/g, '/'));
  }
  return entriesToPack;
}

function packAndVerifyZip(baseDir, zipPath, entriesToPack, manifest) {
  const DETERMINISTIC_ZIP_EPOCH_SEC = 1767225600; // 2026-01-01T00:00:00Z
  const zipName = path.basename(zipPath);
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

  const packStageDir = path.join(os.tmpdir(), `ag-pack-stage-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  try {
    const touchedDirs = new Set();
    for (const item of entriesToPack) {
      const dst = path.join(packStageDir, ...item.entry.split('/'));
      const parent = path.dirname(dst);
      fs.mkdirSync(parent, { recursive: true });
      let curDir = parent;
      while (curDir.startsWith(packStageDir) && curDir !== packStageDir) {
        touchedDirs.add(curDir);
        curDir = path.dirname(curDir);
      }
      fs.copyFileSync(item.abs, dst);
      fs.chmodSync(dst, 0o644);
      fs.utimesSync(dst, DETERMINISTIC_ZIP_EPOCH_SEC, DETERMINISTIC_ZIP_EPOCH_SEC);
    }
    const sortedDirs = [...touchedDirs].sort((a, b) => b.length - a.length);
    for (const d of sortedDirs) {
      fs.utimesSync(d, DETERMINISTIC_ZIP_EPOCH_SEC, DETERMINISTIC_ZIP_EPOCH_SEC);
    }
    fs.utimesSync(packStageDir, DETERMINISTIC_ZIP_EPOCH_SEC, DETERMINISTIC_ZIP_EPOCH_SEC);
    const r = spawnSync('zip', ['-q', '-X', zipPath, ...entriesToPack.map((e) => e.entry)], {
      cwd: packStageDir,
      stdio: 'inherit',
      env: { ...process.env, TZ: 'UTC' }
    });
    if (r.status !== 0) throw new Error('zip command failed');
  } finally {
    try {
      fs.rmSync(packStageDir, { recursive: true, force: true });
    } catch {}
  }

  // 逐文件校验 zip 内 core/* 的 SHA-256 与字节数与 manifest 完全一致，杜绝脏包发布
  for (const [name, meta] of Object.entries(manifest.files)) {
    const uz = spawnSync('unzip', ['-p', zipPath, `core/${name}`], { maxBuffer: 20 * 1024 * 1024 });
    if (uz.status !== 0) {
      fs.unlinkSync(zipPath);
      throw new Error(`Verification failed: missing core/${name} in ${zipName}`);
    }
    const actualSha = crypto.createHash('sha256').update(uz.stdout).digest('hex');
    if (actualSha !== meta.sha256 || uz.stdout.length !== meta.bytes) {
      fs.unlinkSync(zipPath);
      throw new Error(
        `Verification failed for core/${name} in ${zipName}: expected ${meta.sha256} (${meta.bytes}B), got ${actualSha} (${uz.stdout.length}B)`
      );
    }
  }
  const st = fs.statSync(zipPath);
  return { zipPath, filename: zipName, bytes: st.size, sha256: sha256File(zipPath) };
}

function extractChangelogHighlights(baseDir, version) {
  const clPath = path.join(baseDir, 'CHANGELOG.md');
  if (!fs.existsSync(clPath)) return [];
  try {
    const lines = fs.readFileSync(clPath, 'utf8').split(/\r?\n/);
    const cleanVer = String(version || '').replace(/^v/i, '');
    const baseCleanVer = cleanVer.replace(/-[0-9A-Za-z.-]+$/, '');
    let inSection = false;
    const bullets = [];
    for (const line of lines) {
      if (/^##\s+\[/.test(line)) {
        if (inSection) break;
        if (
          line.includes(`[v${cleanVer}]`) ||
          line.includes(`[${cleanVer}]`) ||
          line.includes(`[v${cleanVer}-`) ||
          line.includes(`[v${baseCleanVer}]`) ||
          line.includes(`[${baseCleanVer}]`) ||
          line.includes(`[v${baseCleanVer}-`)
        ) {
          inSection = true;
        }
        continue;
      }
      if (!inSection) continue;
      if (line.startsWith('- ')) {
        const clean = line
          .slice(2)
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/`([^`]+)`/g, '$1')
          .replace(/[：:]\s*$/, '')
          .trim();
        if (clean) bullets.push(clean.length > 140 ? clean.slice(0, 137) + '...' : clean);
        if (bullets.length >= 4) break;
      }
    }
    return bullets;
  } catch {
    return [];
  }
}

function buildDistZip(baseDir = __dirname, { updateBundleOnly = false } = {}) {
  const manifest = buildManifest(baseDir);
  const distDir = path.join(baseDir, 'dist');
  fs.mkdirSync(distDir, { recursive: true });

  const fullInclude = ['LICENSE', 'SKILL.md', 'README.md', 'CHANGELOG.md', 'install.mjs', '.gitattributes', '.gitignore', 'core', 'plugins', 'user', 'assets'].filter((item) =>
    fs.existsSync(path.join(baseDir, item))
  );
  const slimInclude = ['LICENSE', 'SKILL.md', 'install.mjs', 'core', 'plugins', 'user'].filter((item) =>
    fs.existsSync(path.join(baseDir, item))
  );

  let fullInfo = null;
  if (!updateBundleOnly) {
    const fullZipPath = path.join(distDir, `${manifest.name}-v${manifest.version}.zip`);
    fullInfo = packAndVerifyZip(baseDir, fullZipPath, collectPackEntries(baseDir, fullInclude), manifest);
  }

  const updateZipName = `core-update-v${manifest.version}.zip`;
  const updateZipPath = path.join(distDir, updateZipName);
  const updateInfo = packAndVerifyZip(baseDir, updateZipPath, collectPackEntries(baseDir, slimInclude), manifest);

  const tag = `v${manifest.version}`;
  const latestPayload = {
    schemaVersion: 1,
    name: manifest.name,
    platform: 'darwin',
    channel: /-(?:alpha|beta|rc)/i.test(manifest.version) ? 'alpha' : 'stable',
    version: manifest.version,
    releasedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    minNodeVersion: manifest.minNodeVersion || '22.0.0',
    minAntigravityVersion: manifest.minAntigravityVersion || '2.34.0',
    ...(manifest.minInsidersBuild ? { minInsidersBuild: manifest.minInsidersBuild } : {}),
    changelog: extractChangelogHighlights(baseDir, manifest.version),
    coreUpdateBundle: {
      filename: updateInfo.filename,
      bytes: updateInfo.bytes,
      sha256: updateInfo.sha256,
      mirrors: [
        { id: 'github-release', url: `${GITHUB_REPO_URL}/releases/download/${tag}/${updateInfo.filename}` }
      ]
    },
    ...(fullInfo
      ? {
          fullBundle: {
            filename: fullInfo.filename,
            bytes: fullInfo.bytes,
            sha256: fullInfo.sha256,
            mirrors: [
              { id: 'github-release', url: `${GITHUB_REPO_URL}/releases/download/${tag}/${fullInfo.filename}` }
            ]
          }
        }
      : {}),
    fullReleaseUrl: `${GITHUB_REPO_URL}/releases/tag/${tag}`
  };
  const latestJsonPath = path.join(distDir, 'latest.json');
  fs.writeFileSync(latestJsonPath, JSON.stringify(latestPayload, null, 2) + '\n', 'utf8');

  // 自检门禁：确保落盘 latest.json 声明的 sha256 / bytes 与同目录产物 100% 一致
  const checkJson = JSON.parse(fs.readFileSync(latestJsonPath, 'utf8'));
  const diskUpdateSha = sha256File(updateZipPath);
  if (checkJson.coreUpdateBundle?.sha256 !== diskUpdateSha || checkJson.coreUpdateBundle?.bytes !== updateInfo.bytes) {
    throw new Error(`dist/latest.json coreUpdateBundle mismatch against ${updateZipName}`);
  }
  if (fullInfo) {
    const diskFullSha = sha256File(fullInfo.zipPath);
    if (checkJson.fullBundle?.sha256 !== diskFullSha || checkJson.fullBundle?.bytes !== fullInfo.bytes) {
      throw new Error(`dist/latest.json fullBundle mismatch against ${fullInfo.filename}`);
    }
  }

  return {
    zipPath: fullInfo ? fullInfo.zipPath : updateInfo.zipPath,
    ...(fullInfo ? { fullZipPath: fullInfo.zipPath, fullBytes: fullInfo.bytes } : {}),
    updateZipPath: updateInfo.zipPath,
    updateBytes: updateInfo.bytes,
    latestJsonPath,
    version: manifest.version,
    filesVerified: Object.keys(manifest.files).length
  };
}

function verifyCoreIntegrity(baseDir = __dirname) {
  const coreDir = path.join(baseDir, 'core');
  const manifestPath = path.join(coreDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    return { ok: false, reason: 'missing manifest.json', modified: [] };
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    return { ok: false, reason: `invalid manifest.json: ${err?.message || err}`, modified: [] };
  }
  const filesMap = manifest && typeof manifest.files === 'object' && !Array.isArray(manifest.files) ? manifest.files : null;
  if (!filesMap) {
    return { ok: false, reason: 'manifest.json missing files map', modified: [] };
  }
  const requiredFiles = ['daemon.mjs', 'runtime.js', 'theme.css', 'i18n.json'];
  const allNames = Array.from(new Set([...requiredFiles, ...Object.keys(filesMap)]));
  const modified = [];
  for (const name of allNames) {
    const meta = filesMap[name];
    if (!meta || typeof meta.sha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(meta.sha256) || !Number.isInteger(meta.bytes)) {
      modified.push({ file: name, status: 'missing_manifest_entry' });
      continue;
    }
    const p = path.join(coreDir, name);
    if (!fs.existsSync(p)) {
      modified.push({ file: name, status: 'missing' });
      continue;
    }
    const buf = fs.readFileSync(p);
    const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
    if (actualHash !== meta.sha256 || buf.length !== meta.bytes) {
      modified.push({
        file: name,
        status: 'modified',
        expected: meta.sha256,
        actual: actualHash,
        expectedBytes: meta.bytes,
        actualBytes: buf.length
      });
    }
  }
  return { ok: modified.length === 0, manifest, modified };
}

// ============================================================================
// 2. 环境、字体、2.33.0+ CDP Opt-in 状态、M1 启动器与实时 CDP 窗口检查
// ============================================================================
function readHostVersionAndProcesses(channel = 'auto') {
  const home = os.homedir();
  const allowStable = channel !== 'insiders';
  const allowInsiders = channel !== 'stable';
  let appVersion = null;
  const channelVersions = { stable: null, insiders: null };
  let runningProcesses = [];
  let launcherInstalled = false;

  const channelBundles = {
    stable: ['/Applications/Antigravity.app', path.join(home, 'Applications/Antigravity.app')],
    insiders: ['/Applications/Antigravity - Insiders.app', path.join(home, 'Applications/Antigravity - Insiders.app')]
  };
  for (const [ch, bundles] of Object.entries(channelBundles)) {
    if ((ch === 'stable' && !allowStable) || (ch === 'insiders' && !allowInsiders)) continue;
    for (const appBundle of bundles) {
      const infoPlist = path.join(appBundle, 'Contents', 'Info.plist');
      if (!fs.existsSync(infoPlist)) continue;
      try {
        const xml = fs.readFileSync(infoPlist, 'utf8');
        const m = xml.match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/);
        if (m && m[1]) {
          channelVersions[ch] = m[1].trim();
          break;
        }
      } catch {}
    }
  }
  const launcherApp =
    channel === 'insiders'
      ? path.join(home, 'Applications', 'Antigravity - Insiders (Theme).app')
      : path.join(home, 'Applications', 'Antigravity (Theme).app');
  launcherInstalled = fs.existsSync(path.join(launcherApp, 'Contents', 'MacOS', 'launcher'));

  const ps = spawnSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8', timeout: 2500 });
  if (ps.status === 0 && ps.stdout) {
    for (const line of String(ps.stdout).split(/\r?\n/)) {
      const m = line.trim().match(/^(\d+)\s+(.+)$/);
      if (!m) continue;
      const pid = parseInt(m[1], 10);
      const cmd = m[2];
      if (
        !pid ||
        /--type=|--crashpad|--utility-sub-type=|--import=|sidecar_sdk|--ms-enable-electron-run-as-node/i.test(cmd) ||
        /Helper(?:\s|\.|\/)/i.test(cmd)
      ) {
        continue;
      }
      const appMatch = cmd.match(
        /^(\/[^\r\n]*?\/Antigravity(?:\s-\sInsiders)?\.app)\/Contents\/MacOS\/(Antigravity(?:\s-\sInsiders)?)(?:\s|$)/
      );
      if (!appMatch) continue;
      const ch = /Insiders/i.test(appMatch[2]) ? 'insiders' : 'stable';
      if ((ch === 'stable' && !allowStable) || (ch === 'insiders' && !allowInsiders)) continue;
      runningProcesses.push({
        pid,
        channel: ch,
        appPath: appMatch[1],
        exePath: `${appMatch[1]}/Contents/MacOS/${appMatch[2]}`,
        cmd,
        hasCdpFlag: /--remote-debugging-port(?:=|\s|$)/.test(cmd)
      });
    }
  }

  if (channel === 'insiders') {
    appVersion = channelVersions.insiders;
  } else if (channel === 'stable') {
    appVersion = channelVersions.stable;
  } else {
    const runningCh = runningProcesses.find((p) => channelVersions[p.channel])?.channel;
    appVersion = (runningCh ? channelVersions[runningCh] : null) || channelVersions.stable || channelVersions.insiders || null;
  }

  return { appVersion, channelVersions, runningProcesses, launcherInstalled };
}

async function detectEnvironment(channel = 'auto') {
  const nodeVer = process.versions.node;
  const [major, minor] = nodeVer.split('.').map((n) => parseInt(n, 10));
  const nodeBasicOk = major >= 22;

  let sqliteAvailable = false;
  try {
    const mod = await import('node:sqlite').catch(() => null);
    sqliteAvailable = !!(mod && typeof mod.DatabaseSync === 'function');
  } catch {
    sqliteAvailable = false;
  }

  const home = os.homedir();
  const fontDirs = [path.join(home, 'Library/Fonts'), '/Library/Fonts'];

  let allFontFiles = [];
  for (const d of fontDirs) {
    try {
      if (fs.existsSync(d)) {
        allFontFiles.push(...fs.readdirSync(d));
      }
    } catch {}
  }

  // v5.5.0+ UI 西文直连官方 Google Sans Flex 引擎，本地仅需 Anthropic Serif（对话正文）+ Anthropic Mono（代码）+ Sarasa（中文）
  const hasAnthropicSerifFont = allFontFiles.some((f) => /AnthropicSerif|Anthropic[ _-]Serif/i.test(f));
  const hasAnthropicSerifRegular = allFontFiles.some((f) =>
    /AnthropicSerif.*(Regular|Text)|Anthropic[ _-]Serif.*(Regular|Text)/i.test(f)
  );
  const hasAnthropicSerifBold = allFontFiles.some((f) =>
    /AnthropicSerif.*(Bold|SemiBold)|Anthropic[ _-]Serif.*(Bold|SemiBold)/i.test(f)
  );
  const hasAnthropicMonoFont = allFontFiles.some((f) => /AnthropicMono|Anthropic[ _-]Mono/i.test(f));
  const hasAnthropicFont = hasAnthropicSerifFont && hasAnthropicMonoFont;
  const hasSarasaUiScSplit = allFontFiles.some((f) => /^Sarasa[-_ ]?Ui[-_ ]?SC[-_ ].*\.ttf$/i.test(f));
  const hasSarasaMonoSlabScSplit = allFontFiles.some((f) => /^Sarasa[-_ ]?Mono[-_ ]?Slab[-_ ]?SC[-_ ].*\.ttf$/i.test(f));
  const hasSarasaSplitScTtf = hasSarasaUiScSplit && hasSarasaMonoSlabScSplit;
  const hasSarasaFont = allFontFiles.some((f) => /Sarasa|更纱|更紗/i.test(f));

  const checkSingleChannel = (ch) => {
    const isInsiders = ch === 'insiders';
    const appDirName = isInsiders ? 'Antigravity - Insiders' : 'Antigravity';
    const portFile = path.join(home, 'Library/Application Support', appDirName, 'DevToolsActivePort');
    const appPath = isInsiders ? '/Applications/Antigravity - Insiders.app' : '/Applications/Antigravity.app';
    const userAppPath = path.join(home, 'Applications', `${appDirName}.app`);
    const portFileExists = fs.existsSync(portFile);
    const appExists = fs.existsSync(appPath) || fs.existsSync(userAppPath);
    return {
      channel: ch,
      appExists,
      portFile,
      portFileExists
    };
  };

  const primaryChannel = channel === 'insiders' ? 'insiders' : 'stable';
  const stableInfo = checkSingleChannel('stable');
  const insidersInfo = checkSingleChannel('insiders');
  const chInfo = primaryChannel === 'insiders' ? insidersInfo : stableInfo;
  const channelsMap = {
    stable: stableInfo,
    insiders: insidersInfo
  };
  const hostRuntime = readHostVersionAndProcesses(channel);
  const portFileExists =
    channel === 'stable'
      ? stableInfo.portFileExists
      : channel === 'insiders'
      ? insidersInfo.portFileExists
      : hostRuntime.runningProcesses.length > 0
      ? hostRuntime.runningProcesses.some((p) => channelsMap[p.channel]?.portFileExists)
      : stableInfo.portFileExists || insidersInfo.portFileExists;

  let cdpStatus = 'app_not_running';
  if (hostRuntime.runningProcesses.length > 0) {
    const anyReadyRunning = hostRuntime.runningProcesses.some(
      (p) => p.hasCdpFlag || channelsMap[p.channel]?.portFileExists
    );
    cdpStatus = anyReadyRunning ? 'ready' : 'missing_opt_in_flag';
  } else if (portFileExists) {
    cdpStatus = 'stale_port_file';
  }

  const activeRunningChannel = hostRuntime.runningProcesses[0]?.channel || primaryChannel;
  const preferredPortFile =
    channelsMap[activeRunningChannel]?.portFile ||
    (chInfo.portFileExists ? chInfo.portFile : insidersInfo.portFileExists ? insidersInfo.portFile : chInfo.portFile);

  return {
    nodeVer,
    major,
    minor,
    nodeBasicOk,
    sqliteAvailable,
    tier: sqliteAvailable
      ? 'FULL (>= 22.13, Theme + Google Sans Flex/Sarasa/Serif + i18n + SQLite Live Metrics & Token Analytics)'
      : nodeBasicOk
      ? 'STANDARD (22.0~22.12, Theme + Fonts + i18n; SQLite Metrics & Token Analytics gracefully disabled)'
      : 'UNSUPPORTED (< 22.0, requires Node 22+)',
    hasAnthropicFont,
    hasAnthropicSerifFont,
    hasAnthropicSerifRegular,
    hasAnthropicSerifBold,
    hasAnthropicMonoFont,
    hasSarasaFont,
    hasSarasaSplitScTtf,
    channel,
    appExists: chInfo.appExists || insidersInfo.appExists || hostRuntime.runningProcesses.length > 0,
    appVersion: hostRuntime.appVersion,
    channelVersions: hostRuntime.channelVersions,
    cdpStatus,
    launcherInstalled: hostRuntime.launcherInstalled,
    runningProcesses: hostRuntime.runningProcesses,
    portFile: preferredPortFile,
    portFileExists,
    channels: channelsMap
  };
}

function inspectJsoncRootObject(raw) {
  let i = 0;
  const len = raw.length;
  let depth = 0;
  let openBraceIdx = -1;
  let closeBraceIdx = -1;
  let hasTopProps = false;
  let hasRemoteDebuggingPort = false;

  while (i < len) {
    const ch = raw[i];
    const next = i + 1 < len ? raw[i + 1] : '';

    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && raw[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i + 1 < len && !(raw[i] === '*' && raw[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === '"') {
      i++;
      let val = '';
      while (i < len) {
        if (raw[i] === '\\') {
          val += raw.slice(i, i + 2);
          i += 2;
          continue;
        }
        if (raw[i] === '"') {
          i++;
          break;
        }
        val += raw[i++];
      }
      if (depth === 1 && openBraceIdx !== -1 && closeBraceIdx === -1) {
        hasTopProps = true;
        if (val === 'remote-debugging-port') {
          let k = i;
          while (k < len) {
            if (/\s/.test(raw[k])) {
              k++;
            } else if (raw[k] === '/' && raw[k + 1] === '/') {
              k += 2;
              while (k < len && raw[k] !== '\n') k++;
            } else if (raw[k] === '/' && raw[k + 1] === '*') {
              k += 2;
              while (k + 1 < len && !(raw[k] === '*' && raw[k + 1] === '/')) k++;
              k += 2;
            } else {
              break;
            }
          }
          if (raw[k] === ':') {
            hasRemoteDebuggingPort = true;
          }
        }
      }
      continue;
    }

    if (ch === '{') {
      if (depth === 0 && openBraceIdx === -1) {
        openBraceIdx = i;
      }
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && openBraceIdx !== -1 && closeBraceIdx === -1) {
        closeBraceIdx = i;
      }
    } else if (depth === 1 && openBraceIdx !== -1 && closeBraceIdx === -1 && !/\s/.test(ch)) {
      hasTopProps = true;
    }
    i++;
  }

  return { openBraceIdx, closeBraceIdx, hasTopProps, hasRemoteDebuggingPort };
}

function ensureArgvRemoteDebugging(channel = 'auto') {
  const home = os.homedir();
  const dirs =
    channel === 'insiders'
      ? ['.antigravity-insiders']
      : channel === 'stable'
      ? ['.antigravity']
      : ['.antigravity', '.antigravity-insiders'];

  const results = [];
  for (const d of dirs) {
    const defaultPort = d === '.antigravity-insiders' ? 9223 : 9222;
    const argvDir = path.join(home, d);
    const argvPath = path.join(argvDir, 'argv.json');
    if (!fs.existsSync(argvDir)) continue;
    try {
      if (!fs.existsSync(argvPath)) {
        fs.writeFileSync(argvPath, JSON.stringify({ 'remote-debugging-port': defaultPort }, null, 2) + '\n', 'utf8');
        results.push({ path: argvPath, port: defaultPort, action: 'created' });
        continue;
      }
      const raw = fs.readFileSync(argvPath, 'utf8');
      const parsedInfo = inspectJsoncRootObject(raw);
      if (parsedInfo.hasRemoteDebuggingPort) {
        results.push({ path: argvPath, action: 'already-present' });
        continue;
      }
      if (parsedInfo.openBraceIdx !== -1 && parsedInfo.closeBraceIdx > parsedInfo.openBraceIdx) {
        const afterOpen = raw.slice(parsedInfo.openBraceIdx + 1);
        const comma = parsedInfo.hasTopProps ? ',' : '';
        const trailingNl = afterOpen.startsWith('\n') || afterOpen.startsWith('\r') ? '' : '\n';
        const patched =
          raw.slice(0, parsedInfo.openBraceIdx + 1) +
          `\n\t"remote-debugging-port": ${defaultPort}${comma}${trailingNl}` +
          afterOpen;
        fs.writeFileSync(argvPath, patched, 'utf8');
        results.push({ path: argvPath, port: defaultPort, action: 'patched' });
      } else {
        results.push({ path: argvPath, action: 'skipped', error: 'root JSON object not found' });
      }
    } catch (e) {
      results.push({ path: argvPath, action: 'skipped', error: e.message });
    }
  }
  return results;
}

function isAllowedOrigin(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return false;
  return ALLOWED_ORIGINS.some((prefix) => urlStr.startsWith(prefix));
}

function fetchTargetsFromPort(port) {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/json/list', timeout: 450 }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve([]);
        }
      });
    });
    req.on('error', () => resolve([]));
    req.on('timeout', () => {
      req.destroy();
      resolve([]);
    });
  });
}

async function inspectLiveWindow(portFileOrEnv, fallbackPort = 9222) {
  const candidateFiles = [];
  const candidatePorts = [];

  if (portFileOrEnv && typeof portFileOrEnv === 'object' && portFileOrEnv.channels) {
    if (portFileOrEnv.portFile) candidateFiles.push(portFileOrEnv.portFile);
    if (portFileOrEnv.channels.stable?.portFile) candidateFiles.push(portFileOrEnv.channels.stable.portFile);
    if (portFileOrEnv.channels.insiders?.portFile) candidateFiles.push(portFileOrEnv.channels.insiders.portFile);
    if (portFileOrEnv.channels.stable?.appExists !== false) candidatePorts.push(9222);
    if (portFileOrEnv.channels.insiders?.appExists) candidatePorts.push(9223);
  } else if (typeof portFileOrEnv === 'string' && portFileOrEnv) {
    candidateFiles.push(portFileOrEnv);
    if (fallbackPort > 0) candidatePorts.push(fallbackPort);
  } else if (fallbackPort > 0) {
    candidatePorts.push(fallbackPort);
  }

  let port = null;
  let targets = [];
  const triedPorts = new Set();

  for (const pf of candidateFiles) {
    if (pf && fs.existsSync(pf)) {
      const raw = fs.readFileSync(pf, 'utf8').trim();
      const parsed = parseInt(raw.split(/\r?\n/)[0], 10);
      if (parsed > 0 && !triedPorts.has(parsed)) {
        triedPorts.add(parsed);
        const res = await fetchTargetsFromPort(parsed);
        if (res.length > 0) {
          port = parsed;
          targets = res;
          break;
        }
      }
    }
  }
  if (targets.length === 0) {
    for (const fb of candidatePorts) {
      if (fb > 0 && !triedPorts.has(fb)) {
        triedPorts.add(fb);
        const fbTargets = await fetchTargetsFromPort(fb);
        if (fbTargets.length > 0) {
          port = fb;
          targets = fbTargets;
          break;
        }
      }
    }
  }
  if (!port || targets.length === 0) {
    return { reachable: false, reason: 'No active CDP port responded (checked DevToolsActivePort & fallback port 9222)' };
  }

  const pages = targets.filter(
    (t) =>
      t.type === 'page' &&
      t.webSocketDebuggerUrl &&
      !String(t.url || '').startsWith('devtools://') &&
      isAllowedOrigin(t.url) &&
      !String(t.title || '').includes('Launchpad')
  );

  if (pages.length === 0) {
    return { reachable: true, port, pages: 0, reason: 'No active workbench page target' };
  }

  const evaluatePageState = (candidate) =>
    new Promise((resolve) => {
      const ws = new WebSocket(candidate.webSocketDebuggerUrl);
      const timer = setTimeout(() => {
        try {
          ws.close();
        } catch {}
        resolve(null);
      }, 2000);
      ws.addEventListener('open', () => {
        ws.send(
          JSON.stringify({
            id: 1,
            method: 'Runtime.evaluate',
            params: {
              expression: `(() => {
                const pills = typeof document !== 'undefined' && typeof document.querySelectorAll === 'function'
                  ? Array.from(document.querySelectorAll('[data-ag-metrics-pill="1"], #ag-live-metrics-pill'))
                  : [];
                const primaryPill = (typeof document !== 'undefined' && document.getElementById('ag-live-metrics-pill')) || pills[0] || null;
                return {
                  __isHost: !!(
                    (window.location && window.location.protocol === 'vscode-file:') ||
                    (window.__APP_CONFIG__ && window.__APP_CONFIG__.productName === 'antigravity') ||
                    (window.electronNative && (
                      (typeof window.electronNative.setTitleBarOverlay === 'function' && window.nativeStorage && typeof window.nativeStorage.getItems === 'function') ||
                      (typeof window.electronNative.getZoomLevel === 'function' && window.electronNative.wcvBrowser && typeof window.electronNative.wcvBrowser.setThemeColor === 'function')
                    )) ||
                    (typeof document !== 'undefined' && typeof document.querySelector === 'function' && document.querySelector('link[href*="/jetbox.css"], body[data-agy-theme], body[data-newux-theme], [id="antigravity.agentSidePanelInputBox"]'))
                  ),
                  version: window.__ag_patch_version || null,
                  bodyReady: window.__ag_body_ready === true,
                  hasStyle: !!document.getElementById('ag-custom-fonts'),
                  hasUserStyle: !!document.getElementById('antigravity-user-custom-style'),
                  preset: document.documentElement ? document.documentElement.getAttribute('data-ag-preset') : null,
                  darkPreset: document.documentElement ? document.documentElement.getAttribute('data-ag-dark-preset') : null,
                  uiLang: document.documentElement ? document.documentElement.getAttribute('data-ag-lang') : null,
                  themeMode: document.documentElement ? document.documentElement.getAttribute('data-ag-theme-mode') : null,
                  pageType: document.documentElement ? document.documentElement.getAttribute('data-ag-page-type') : null,
                  waxSeal: document.documentElement ? document.documentElement.getAttribute('data-ag-wax-seal') : null,
                  dictCount: window.__ag_i18n_dict ? Object.keys(window.__ag_i18n_dict).length : 0,
                  protoSafe: window.__ag_i18n_dict ? Object.getPrototypeOf(window.__ag_i18n_dict) === null : false,
                  pillMounted: pills.length > 0,
                  pillCount: pills.length,
                  pillText: primaryPill ? (primaryPill.textContent || null) : null
                };
              })()`,
              returnByValue: true
            }
          })
        );
      });
      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(String(ev.data));
          if (msg.id === 1) {
            clearTimeout(timer);
            ws.close();
            resolve(msg.result?.result?.value || null);
          }
        } catch {}
      });
      ws.addEventListener('error', () => {
        clearTimeout(timer);
        resolve(null);
      });
    });

  let selected = null;
  let firstHostCandidate = null;
  let firstNullCandidate = null;
  const hostPages = [];

  for (const candidate of pages) {
    const rawState = await evaluatePageState(candidate);
    if (rawState === null) {
      if (!firstNullCandidate) {
        firstNullCandidate = { page: candidate, state: null };
      }
      continue;
    }
    const isHost = rawState.__isHost === true;
    const cleanState = { ...rawState };
    delete cleanState.__isHost;
    if (isHost) {
      hostPages.push({ targetId: candidate.id, title: candidate.title, state: cleanState });
      if (!selected && cleanState.hasStyle === true) {
        selected = { page: candidate, state: cleanState };
      }
      if (!firstHostCandidate) {
        firstHostCandidate = { page: candidate, state: cleanState };
      }
    }
  }

  if (!selected) {
    selected = firstHostCandidate || firstNullCandidate;
  }
  if (!selected) {
    return { reachable: true, port, pages: 0, hostPages: [], reason: 'No active workbench page target' };
  }

  return {
    reachable: true,
    port,
    pages: hostPages.length > 0 ? hostPages.length : 1,
    hostPages,
    targetId: selected.page.id,
    title: selected.page.title,
    state: selected.state
  };
}

// ============================================================================
// 3. M1 macOS 可选 CDP Opt-in 启动器部署与清理 + 子命令实现
// ============================================================================
function ensureCdpLaunchers(channel = 'auto', options = {}) {
  const home = os.homedir();
  const allowStable = channel !== 'insiders';
  const allowInsiders = channel !== 'stable';
  const withDarwinLauncher = Boolean(options && options.withLauncher);

  // 默认采用「单图标纯净模式」：不额外生成第二个 .app 图标，全靠 M2 守护进程冷启动自动接力 + relaunch 子命令；
  // 若历史安装曾生成过 (Theme).app，默认自动注销 LaunchServices 索引并移入废纸篓，确保启动台/Spotlight 仅保留唯一官方图标。
  if (!withDarwinLauncher) {
    const cleaned = removeCdpLaunchers();
    return {
      platform: 'darwin',
      mode: 'single-icon-m2-relay',
      launchers: [],
      cleanedLegacyLaunchers: cleaned
    };
  }

  const appsDir = path.join(home, 'Applications');
  const specs = [
    allowStable
      ? {
          channel: 'stable',
          srcApp: ['/Applications/Antigravity.app', path.join(appsDir, 'Antigravity.app')].find((p) => fs.existsSync(p)),
          launcherName: 'Antigravity (Theme).app',
          bundleId: 'com.chuanban.antigravity.theme-launcher',
          displayName: 'Antigravity (Theme)'
        }
      : null,
    allowInsiders
      ? {
          channel: 'insiders',
          srcApp: ['/Applications/Antigravity - Insiders.app', path.join(appsDir, 'Antigravity - Insiders.app')].find(
            (p) => fs.existsSync(p)
          ),
          launcherName: 'Antigravity - Insiders (Theme).app',
          bundleId: 'com.chuanban.antigravity.theme-launcher.insiders',
          displayName: 'Antigravity - Insiders (Theme)'
        }
      : null
  ].filter((s) => s && s.srcApp);

  const created = [];
  for (const spec of specs) {
    try {
      const destApp = path.join(appsDir, spec.launcherName);
      const contentsDir = path.join(destApp, 'Contents');
      const macosDir = path.join(contentsDir, 'MacOS');
      const resDir = path.join(contentsDir, 'Resources');
      fs.mkdirSync(macosDir, { recursive: true });
      fs.mkdirSync(resDir, { recursive: true });

      const srcResDir = path.join(spec.srcApp, 'Contents', 'Resources');
      let iconBase = '';
      if (fs.existsSync(srcResDir)) {
        const icnsCandidate =
          ['icon.icns', 'electron.icns'].find((n) => fs.existsSync(path.join(srcResDir, n))) ||
          fs.readdirSync(srcResDir).find((n) => n.endsWith('.icns')) ||
          '';
        if (icnsCandidate) {
          fs.copyFileSync(path.join(srcResDir, icnsCandidate), path.join(resDir, 'icon.icns'));
          iconBase = 'icon';
        }
      }

      const plistXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
        '<plist version="1.0">',
        '<dict>',
        '  <key>CFBundleExecutable</key>',
        '  <string>launcher</string>',
        '  <key>CFBundleIdentifier</key>',
        `  <string>${spec.bundleId}</string>`,
        '  <key>CFBundleName</key>',
        `  <string>${spec.displayName}</string>`,
        '  <key>CFBundleDisplayName</key>',
        `  <string>${spec.displayName}</string>`,
        '  <key>CFBundlePackageType</key>',
        '  <string>APPL</string>',
        '  <key>CFBundleShortVersionString</key>',
        '  <string>6.3.10</string>',
        '  <key>CFBundleVersion</key>',
        '  <string>6310</string>',
        ...(iconBase ? ['  <key>CFBundleIconFile</key>', `  <string>${iconBase}</string>`] : []),
        '  <key>LSMinimumSystemVersion</key>',
        '  <string>12.0</string>',
        '  <key>LSUIElement</key>',
        '  <true/>',
        '  <key>NSHighResolutionCapable</key>',
        '  <true/>',
        '</dict>',
        '</plist>',
        ''
      ].join('\n');
      fs.writeFileSync(path.join(contentsDir, 'Info.plist'), plistXml, 'utf8');

      const escapedAppPath = spec.srcApp.replace(/(["\\$`])/g, '\\$1');
      const launcherScript = [
        '#!/bin/sh',
        '# Managed by chuanban-antigravity-theme-patch (Optional M1 CDP Opt-in Launcher)',
        `exec /usr/bin/open -a "${escapedAppPath}" --args --remote-debugging-port=0 "$@"`,
        ''
      ].join('\n');
      const binPath = path.join(macosDir, 'launcher');
      fs.writeFileSync(binPath, launcherScript, { encoding: 'utf8', mode: 0o755 });
      fs.chmodSync(binPath, 0o755);

      const lsreg =
        '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister';
      if (fs.existsSync(lsreg)) {
        spawnSync(lsreg, ['-f', destApp], { stdio: 'ignore', timeout: 4000 });
      }
      created.push(destApp);
    } catch {}
  }
  return { platform: 'darwin', mode: 'optional-m1-launcher', launchers: created };
}

function removeCdpLaunchers() {
  const home = os.homedir();
  const appsDir = path.join(home, 'Applications');
  const lsreg =
    '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister';
  const removed = [];
  for (const name of ['Antigravity (Theme).app', 'Antigravity - Insiders (Theme).app']) {
    const appPath = path.join(appsDir, name);
    const plistPath = path.join(appPath, 'Contents', 'Info.plist');
    if (!fs.existsSync(plistPath)) continue;
    try {
      const xml = fs.readFileSync(plistPath, 'utf8');
      if (!xml.includes('com.chuanban.antigravity.theme-launcher')) continue;
      if (fs.existsSync(lsreg)) {
        spawnSync(lsreg, ['-u', appPath], { stdio: 'ignore', timeout: 4000 });
      }
      if (fs.existsSync('/usr/bin/trash')) {
        spawnSync('/usr/bin/trash', [appPath], { stdio: 'ignore', timeout: 4000 });
      } else {
        fs.rmSync(appPath, { recursive: true, force: true });
      }
      removed.push(appPath);
    } catch {}
  }
  return removed;
}

function parseDarwinLaunchctlPrint(exitCode, stdout) {
  const out = String(stdout || '');
  if (exitCode !== 0) {
    return {
      loaded: false,
      running: false,
      pid: null,
      state: null,
      jobState: null,
      lastExitCode: null,
      needsLwcrUpdate: false,
      spawnFailed: false
    };
  }
  const pidMatch = out.match(/^\s*pid\s*=\s*(\d+)\b/im);
  const pid = pidMatch ? parseInt(pidMatch[1], 10) : null;
  const stateMatch = out.match(/^\s*state\s*=\s*(.+)$/im);
  const state = stateMatch ? stateMatch[1].trim() : null;
  const jobStateMatch = out.match(/^\s*job state\s*=\s*(.+)$/im);
  const jobState = jobStateMatch ? jobStateMatch[1].trim() : null;
  const exitMatch = out.match(/^\s*last exit code\s*=\s*(\d+)\b/im);
  const lastExitCode = exitMatch ? parseInt(exitMatch[1], 10) : null;
  const needsLwcrUpdate = /\bneeds LWCR update\b/i.test(out);
  const activeJobRunning = Boolean(pid && pid > 0 && jobState && /\brunning\b/i.test(jobState));
  const spawnFailed = Boolean(
    (jobState && /spawn failed/i.test(jobState)) ||
    needsLwcrUpdate ||
    (!activeJobRunning && lastExitCode === 78)
  );
  const running = Boolean(pid && pid > 0 && !spawnFailed);
  return {
    loaded: true,
    running,
    pid,
    state,
    jobState,
    lastExitCode,
    needsLwcrUpdate,
    spawnFailed
  };
}

function queryDarwinLaunchAgentState(domainTarget, spawnFn = spawnSync) {
  try {
    const r = spawnFn('launchctl', ['print', domainTarget], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    return parseDarwinLaunchctlPrint(r.status, r.stdout);
  } catch {
    return parseDarwinLaunchctlPrint(1, '');
  }
}

function resolveDarwinLaunchAgentTarget(launchAgentsDir = path.join(os.homedir(), 'Library', 'LaunchAgents')) {
  const existingCustomFontPlist = path.join(launchAgentsDir, 'com.antigravity.customfont.plist');
  const themePlist = path.join(launchAgentsDir, 'com.antigravity.theme.plist');
  const customExists = fs.existsSync(existingCustomFontPlist);
  const activePlist = customExists ? existingCustomFontPlist : themePlist;
  const label = path.basename(activePlist, '.plist');
  const uid = process.getuid ? process.getuid() : 501;
  return {
    launchAgentsDir,
    activePlist,
    exists: customExists || fs.existsSync(themePlist),
    label,
    uid,
    domainTarget: `gui/${uid}/${label}`
  };
}

function sleepDarwinLaunchMs(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {}
}

/**
 * Ensure a macOS LaunchAgent is running cleanly. When Homebrew upgrades `node`
 * behind a stable symlink (e.g. `/opt/homebrew/bin/node`), the plist stays
 * unchanged while launchd's cached LWCR cdhash turns stale (`78: EX_CONFIG` /
 * `spawn failed`), which `kickstart -k` alone cannot heal.
 */
function ensureDarwinLaunchAgentRunning({
  uid,
  label,
  plistPath,
  forceRebootstrap = false,
  queryState = queryDarwinLaunchAgentState,
  spawnLaunchctl = (args) => spawnSync('launchctl', args, { stdio: 'ignore' }),
  sleep = sleepDarwinLaunchMs
}) {
  const domainTarget = `gui/${uid}/${label}`;
  const pollUntilSettled = (previousPid = null, maxAttempts = 10) => {
    let latest = queryState(domainTarget);
    for (let i = 0; i < maxAttempts; i++) {
      if (latest.spawnFailed) return latest;
      if (latest.running && (previousPid == null || latest.pid !== previousPid)) {
        return latest;
      }
      sleep(80);
      latest = queryState(domainTarget);
    }
    return latest;
  };

  const runRebootstrap = () => {
    if (queryState(domainTarget).loaded) {
      spawnLaunchctl(['bootout', domainTarget]);
      for (let i = 0; i < 20 && queryState(domainTarget).loaded; i++) {
        sleep(100);
      }
    }
    for (let i = 0; i < 6; i++) {
      if (!queryState(domainTarget).loaded) {
        const bootRes = spawnLaunchctl(['bootstrap', `gui/${uid}`, plistPath]);
        if (bootRes && bootRes.status !== 0 && !queryState(domainTarget).loaded) {
          spawnLaunchctl(['load', '-w', plistPath]);
        }
      }
      if (queryState(domainTarget).loaded) break;
      sleep(120);
    }
    // RunAtLoad=true usually spawns the fresh daemon immediately upon bootstrap;
    // check briefly before issuing an extra `kickstart -k` so we don't needlessly kill it.
    const afterBoot = pollUntilSettled(null, 4);
    if (afterBoot.running) {
      return afterBoot;
    }
    spawnLaunchctl(['kickstart', '-k', domainTarget]);
    return pollUntilSettled(afterBoot.pid);
  };

  const initial = queryState(domainTarget);
  if (forceRebootstrap || !initial.loaded || initial.spawnFailed || !initial.running) {
    const finalState = runRebootstrap();
    return { ...finalState, rebootstrapped: true };
  }

  // Fast path: plist unchanged and service already running; kickstart and verify the new
  // process spawned cleanly rather than hitting LWCR/EX_CONFIG (78) behind a symlink.
  spawnLaunchctl(['kickstart', '-k', domainTarget]);
  const afterKickstart = pollUntilSettled(initial.pid);
  if (afterKickstart.running) {
    return { ...afterKickstart, rebootstrapped: false };
  }

  const finalState = runRebootstrap();
  return { ...finalState, rebootstrapped: true };
}

function inspectDarwinLaunchAgent(targetDir) {
  const target = resolveDarwinLaunchAgentTarget();
  if (!target.exists) {
    return {
      registered: false,
      running: false,
      label: target.label,
      plistPath: target.activePlist,
      warning: null
    };
  }
  const st = queryDarwinLaunchAgentState(target.domainTarget);
  const installScriptPath = path.join(targetDir || resolveDefaultTargetDir(), 'install.mjs');
  const warning = st.spawnFailed
    ? `LaunchAgent ${target.label} 启动失败（lastExitCode=${st.lastExitCode ?? 'unknown'}${st.needsLwcrUpdate ? ', needs LWCR update' : ''}），可能因 Node 升级变更签名哈希所致；请执行 node "${installScriptPath}" install 重新引导服务`
    : !st.loaded
    ? `LaunchAgent ${target.label} 尚未加载；请执行 node "${installScriptPath}" install`
    : !st.running
    ? `LaunchAgent ${target.label} 已加载但当前未运行（lastExitCode=${st.lastExitCode ?? 'none'}）`
    : null;
  return {
    registered: true,
    label: target.label,
    plistPath: target.activePlist,
    ...st,
    warning
  };
}

function buildFontReport(env) {
  const missingFonts = [];
  if (!env.hasAnthropicSerifFont) {
    missingFonts.push('Anthropic Serif (AnthropicSerif-Regular.ttf, AnthropicSerif-Bold.ttf)');
  }
  if (!env.hasAnthropicMonoFont) {
    missingFonts.push('Anthropic Mono (AnthropicMono-Regular.ttf)');
  }
  if (!env.hasSarasaFont) {
    missingFonts.push('Sarasa Gothic (Sarasa SC Split TTF ZIP 或 Sarasa-SuperTTC.ttc)');
  }
  const allRequiredFontsInstalled = missingFonts.length === 0;
  const autoDownloadCommand = !allRequiredFontsInstalled ? 'node install.mjs install-fonts --auto-download' : null;

  return {
    uiLatinEngine: 'Google Sans Flex (native variable font)',
    allRequiredInstalled: allRequiredFontsInstalled,
    anthropicInstalled: env.hasAnthropicFont,
    anthropicSerifInstalled: env.hasAnthropicSerifFont,
    anthropicMonoInstalled: env.hasAnthropicMonoFont,
    sarasaInstalled: env.hasSarasaFont,
    sarasaSplitScInstalled: env.hasSarasaSplitScTtf,
    missing: missingFonts,
    autoDownloadCommand,
    downloadUrl: !allRequiredFontsInstalled ? FEISHU_FONT_MIRROR_URL : null,
    directDownloadUrls: !allRequiredFontsInstalled
      ? {
          feishuCnMirrorPage: FEISHU_FONT_MIRROR_URL,
          feishuCnLandingPage: FEISHU_LANDING_URL,
          anthropicSerifRegular: FONT_DOWNLOAD_CATALOG.anthropicSerifRegular.url,
          anthropicSerifBold: FONT_DOWNLOAD_CATALOG.anthropicSerifBold.url,
          anthropicMonoRegular: FONT_DOWNLOAD_CATALOG.anthropicMonoRegular.url,
          sarasaSplitScZip: FONT_DOWNLOAD_CATALOG.sarasaSplitScZip.url,
          sarasaSplitScView: SARASA_SPLIT_VIEW_URL,
          sarasaGithubReleases: SARASA_GITHUB_RELEASES_URL,
          googleDriveFolder: GOOGLE_DRIVE_URL
        }
      : null
  };
}

function extractBaseSemverTuple(verStr) {
  const m = String(verStr || '').match(/v?(\d+)\.(\d+)\.(\d+)/i);
  if (!m) return null;
  return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
}

function compareSemverTuples(a, b) {
  if (!a || !b) return 0;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  }
  return 0;
}

function parseFullSemver(verStr) {
  const cleaned = String(verStr || '')
    .trim()
    .replace(/-(?:en|stable|insiders|disabled)(?:-.*)?$/i, '')
    .replace(/\+[0-9A-Za-z.-]+$/, '');
  const m = cleaned.match(/(?:^|v)(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/i);
  if (!m) return null;
  return {
    major: parseInt(m[1], 10),
    minor: parseInt(m[2], 10),
    patch: parseInt(m[3], 10),
    prerelease: m[4] ? m[4].split('.') : []
  };
}

function compareFullSemver(aStr, bStr) {
  const a = parseFullSemver(aStr);
  const b = parseFullSemver(bStr);
  if (!a || !b) return 0;
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  const preA = a.prerelease;
  const preB = b.prerelease;
  if (preA.length === 0 && preB.length === 0) return 0;
  if (preA.length === 0) return 1; // 正式版严格大于同主次修预发布版 (6.1.1 > 6.1.1-rc.2)
  if (preB.length === 0) return -1;
  const len = Math.min(preA.length, preB.length);
  for (let i = 0; i < len; i++) {
    const sa = preA[i];
    const sb = preB[i];
    if (sa === sb) continue;
    const numA = /^\d+$/.test(sa);
    const numB = /^\d+$/.test(sb);
    if (numA && numB) {
      const na = parseInt(sa, 10);
      const nb = parseInt(sb, 10);
      if (na !== nb) return na > nb ? 1 : -1;
    } else if (numA !== numB) {
      return numA ? -1 : 1; // SemVer 2.0: numeric identifiers have lower precedence than non-numeric
    } else {
      return sa > sb ? 1 : -1;
    }
  }
  if (preA.length !== preB.length) return preA.length > preB.length ? 1 : -1;
  return 0;
}

function inspectSourceSync(sourceDir, targetDir) {
  if (isSameTargetPath(sourceDir, targetDir)) {
    return { sameDirectory: true, inSync: true, sourceOlder: false, outdatedFiles: [] };
  }
  const srcManifestPath = path.join(sourceDir, 'core', 'manifest.json');
  const dstManifestPath = path.join(targetDir, 'core', 'manifest.json');
  if (!fs.existsSync(srcManifestPath)) return null;
  if (!fs.existsSync(dstManifestPath)) {
    return {
      sourceDir,
      targetDir,
      inSync: false,
      sourceOlder: false,
      reason: 'target_manifest_missing',
      outdatedFiles: ['core/manifest.json']
    };
  }
  try {
    const srcManifest = JSON.parse(fs.readFileSync(srcManifestPath, 'utf8'));
    const dstManifest = JSON.parse(fs.readFileSync(dstManifestPath, 'utf8'));
    const fileNames = new Set([
      ...Object.keys(srcManifest.files || {}),
      ...Object.keys(dstManifest.files || {})
    ]);
    const outdatedFiles = [];
    for (const name of fileNames) {
      const srcFile = path.join(sourceDir, 'core', name);
      const dstFile = path.join(targetDir, 'core', name);
      const srcSha = fs.existsSync(srcFile) ? sha256File(srcFile) : null;
      const dstSha = fs.existsSync(dstFile) ? sha256File(dstFile) : null;
      if (srcSha !== dstSha) {
        outdatedFiles.push(`core/${name}`);
      }
    }
    if (sha256File(srcManifestPath) !== sha256File(dstManifestPath)) {
      outdatedFiles.push('core/manifest.json');
    }
    const srcInstaller = path.join(sourceDir, 'install.mjs');
    const dstInstaller = path.join(targetDir, 'install.mjs');
    if (fs.existsSync(srcInstaller) && fs.existsSync(dstInstaller) && sha256File(srcInstaller) !== sha256File(dstInstaller)) {
      outdatedFiles.push('install.mjs');
    }
    const verCmp = compareFullSemver(srcManifest.version, dstManifest.version);
    const sourceOlder = verCmp < 0;
    return {
      sourceDir,
      targetDir,
      sourceVersion: srcManifest.version || null,
      targetVersion: dstManifest.version || null,
      sourceOlder,
      inSync: outdatedFiles.length === 0,
      outdatedFiles,
      syncHint:
        outdatedFiles.length > 0 && !sourceOlder
          ? `node ${JSON.stringify(path.join(sourceDir, 'install.mjs'))} install`
          : null
    };
  } catch {
    return null;
  }
}

async function runDoctor() {
  const channel = getArg('--channel', 'auto');
  const defaultTarget = resolveGlobalInstallDir();
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const isCustomSandboxTarget =
    hasFlag('--target-dir') && !isSameTargetPath(targetDir, defaultTarget) && !hasFlag('--register-service');
  const env = await detectEnvironment(channel);
  const integrity = verifyCoreIntegrity(targetDir);
  const sourceSync = inspectSourceSync(__dirname, targetDir);
  const live = await inspectLiveWindow(env);

  const cdpMissingFlag = !isCustomSandboxTarget && !live.reachable && env.cdpStatus === 'missing_opt_in_flag';
  const remediation = cdpMissingFlag ? `node ${JSON.stringify(path.join(targetDir, 'install.mjs'))} relaunch` : null;

  const fontsReport = buildFontReport(env);
  const launcherMode = env.launcherInstalled ? 'optional-launcher-app' : 'single-icon-m2-relay';
  const launchAgent = inspectDarwinLaunchAgent(targetDir);

  const report = {
    ok: Boolean(env.nodeBasicOk && integrity.ok && !cdpMissingFlag && (isCustomSandboxTarget || !launchAgent || !launchAgent.spawnFailed)),
    node: {
      version: env.nodeVer,
      execPath: process.execPath,
      serviceExecPath: resolveStableNodeExecPath(),
      tier: env.tier
    },
    fonts: fontsReport,
    antigravity: {
      channel: env.channel,
      appExists: env.appExists,
      appVersion: env.appVersion,
      cdpStatus: live.reachable ? 'ready' : env.cdpStatus,
      launcherMode,
      launcherInstalled: env.launcherInstalled,
      runningProcesses: env.runningProcesses.map(({ cmd: _cmd, ...rest }) => rest),
      remediation,
      portFile: env.portFile,
      portFileExists: env.portFileExists,
      channels: env.channels
    },
    coreIntegrity: {
      targetDir,
      clean: integrity.ok,
      modifiedFiles: integrity.modified,
      ...(sourceSync && !sourceSync.sameDirectory ? { sourceSync } : {})
    },
    officialPlugins: inspectBundledOfficialPlugins(targetDir),
    contextUsageIndicator: inspectHostContextUsageIndicatorState(targetDir),
    launchAgent,
    update: buildDoctorUpdateSection(targetDir, env),
    liveWindow: live
  };

  console.log(JSON.stringify(report, null, 2));
  if (!env.nodeBasicOk) {
    console.error('\n[ERROR] Node.js >= 22.0.0 is required. Current:', env.nodeVer);
    process.exit(1);
  }
}

function writePrivateFileSync(filePath, data, encoding = 'utf8', mode = 0o600) {
  fs.writeFileSync(filePath, data, typeof data === 'string' ? { encoding, mode } : { mode });
  try {
    fs.chmodSync(filePath, mode);
  } catch {}
}

function tightenPermissions(rootDir) {
  if (!rootDir || !fs.existsSync(rootDir)) return;
  const executableNames = new Set(['daemon.mjs', 'install.mjs']);
  const walk = (p) => {
    let st;
    try {
      st = fs.lstatSync(p);
    } catch {
      return;
    }
    if (st.isSymbolicLink()) return;
    if (st.isDirectory()) {
      try {
        fs.chmodSync(p, 0o700);
      } catch {}
      let children = [];
      try {
        children = fs.readdirSync(p);
      } catch {}
      for (const child of children) {
        walk(path.join(p, child));
      }
    } else if (st.isFile()) {
      const mode = executableNames.has(path.basename(p)) ? 0o700 : 0o600;
      try {
        fs.chmodSync(p, mode);
      } catch {}
    }
  };
  walk(rootDir);
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(dest, 0o700);
  } catch {}
  for (const item of fs.readdirSync(src)) {
    const s = path.join(src, item);
    const d = path.join(dest, item);
    const st = fs.statSync(s);
    if (st.isDirectory()) {
      copyDirRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
      try {
        fs.chmodSync(d, item === 'daemon.mjs' ? 0o700 : 0o600);
      } catch {}
    }
  }
}

function isFsLockError(err) {
  const code = err && err.code;
  return code === 'EBUSY' || code === 'EPERM' || code === 'EACCES' || code === 'ENOTEMPTY';
}

function syncDirInPlace(src, dest) {
  try {
    const dstStat = fs.lstatSync(dest);
    if (dstStat.isSymbolicLink() || !dstStat.isDirectory()) {
      fs.unlinkSync(dest);
    }
  } catch {}
  fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(dest, 0o700);
  } catch {}

  const srcEntries = fs.readdirSync(src);
  const srcNames = new Set(srcEntries);

  // 1. Overwrite files in place (preserving 0700/0600 permissions and skipping symlinks)
  for (const item of srcEntries) {
    const s = path.join(src, item);
    const d = path.join(dest, item);
    const st = fs.lstatSync(s);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) {
      syncDirInPlace(s, d);
    } else if (st.isFile()) {
      try {
        const existingDst = fs.lstatSync(d);
        if (existingDst.isSymbolicLink()) fs.unlinkSync(d);
      } catch {}
      let copied = false;
      let lastErr = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          fs.copyFileSync(s, d);
          try {
            fs.chmodSync(d, 0o600);
          } catch {}
          copied = true;
          break;
        } catch (err) {
          lastErr = err;
          if (!isFsLockError(err) || attempt === 3) break;
          sleepSync(60 * (attempt + 1));
        }
      }
      if (!copied && lastErr) throw lastErr;
    }
  }

  // 2. Prune stale entries absent from src
  for (const existing of fs.readdirSync(dest)) {
    if (srcNames.has(existing)) continue;
    const stalePath = path.join(dest, existing);
    try {
      fs.rmSync(stalePath, { recursive: true, force: true });
    } catch (err) {
      if (!isFsLockError(err)) throw err;
    }
  }
}

function removeDirSafe(dirPath) {
  if (!fs.existsSync(dirPath)) return { removed: false, fullyRemoved: true, lockedPaths: [] };
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
    return { removed: true, fullyRemoved: true, lockedPaths: [] };
  } catch (err) {
    if (!isFsLockError(err)) throw err;
  }

  const lockedPaths = [];
  const walkRemove = (cur) => {
    let entries = [];
    try {
      entries = fs.readdirSync(cur);
    } catch (err) {
      if (isFsLockError(err)) {
        lockedPaths.push(cur);
        return;
      }
      throw err;
    }
    for (const name of entries) {
      const child = path.join(cur, name);
      let st;
      try {
        st = fs.lstatSync(child);
      } catch {
        continue;
      }
      if (st.isDirectory() && !st.isSymbolicLink()) {
        walkRemove(child);
      } else {
        try {
          fs.unlinkSync(child);
        } catch (err) {
          if (isFsLockError(err)) lockedPaths.push(child);
          else throw err;
        }
      }
    }
    try {
      fs.rmdirSync(cur);
    } catch (err) {
      if (isFsLockError(err)) lockedPaths.push(cur);
      else if (err.code !== 'ENOENT') throw err;
    }
  };
  walkRemove(dirPath);
  return { removed: true, fullyRemoved: lockedPaths.length === 0, lockedPaths };
}

function resolveHostPluginsDir() {
  return path.join(os.homedir(), '.gemini', 'config', 'plugins');
}

function resolveHostConfigJsonPath() {
  return path.join(os.homedir(), '.gemini', 'config', 'config.json');
}

function resolveRealPathSafe(filePath) {
  try {
    return fs.realpathSync(filePath);
  } catch {
    return filePath;
  }
}

function hostConfigMarkerPath(targetDir) {
  return targetDir ? path.join(targetDir, '.cache', 'host-config-changes.json') : null;
}

function inspectHostContextUsageIndicatorState(targetDir = null) {
  const hostCfgPath = resolveHostConfigJsonPath();
  const markerFile = hostConfigMarkerPath(targetDir);
  let enabledByPatch = false;
  if (markerFile && fs.existsSync(markerFile)) {
    try {
      const m = JSON.parse(fs.readFileSync(markerFile, 'utf8'));
      enabledByPatch = Boolean(m?.contextUsageIndicatorEnabledByPatch);
    } catch {}
  }
  if (!fs.existsSync(hostCfgPath)) {
    return { path: hostCfgPath, exists: false, value: null, enabledByPatch };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(hostCfgPath, 'utf8').replace(/^\uFEFF/, ''));
    const val = parsed?.userSettings?.contextUsageIndicatorEnabled;
    return {
      path: hostCfgPath,
      exists: true,
      value: typeof val === 'boolean' ? val : null,
      enabledByPatch
    };
  } catch {
    return { path: hostCfgPath, exists: true, value: 'invalid-json', enabledByPatch };
  }
}

/**
 * Antigravity 2.38.0+ defaults `userSettings.contextUsageIndicatorEnabled` to off
 * when unset (`undefined`). For users who have NOT explicitly disabled it (`false`),
 * enable the native bottom-right context & quota ring once by default so the official
 * indicator works out of the box without any custom polling.
 */
function ensureHostContextUsageIndicatorDefault({ deployToHostConfig = true, enabled = true, configPath = null, targetDir = null } = {}) {
  if (!deployToHostConfig) {
    return { action: 'skipped-sandbox', path: null };
  }
  if (enabled === false) {
    return { action: 'skipped-disabled-by-config', path: null };
  }
  const rawHostCfgPath = configPath || resolveHostConfigJsonPath();
  if (!fs.existsSync(rawHostCfgPath)) {
    return { action: 'skipped-missing-host-config', path: rawHostCfgPath };
  }
  // Resolve symlinks so atomic rename updates the real file instead of replacing a dotfiles symlink
  const hostCfgPath = resolveRealPathSafe(rawHostCfgPath);
  let raw;
  let origMode = null;
  try {
    origMode = fs.statSync(hostCfgPath).mode & 0o777;
    raw = fs.readFileSync(hostCfgPath, 'utf8');
  } catch (err) {
    return { action: 'error-read', path: hostCfgPath, error: String(err?.message || err) };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    return { action: 'skipped-invalid-json', path: hostCfgPath };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { action: 'skipped-invalid-json', path: hostCfgPath };
  }
  const currentVal = parsed.userSettings?.contextUsageIndicatorEnabled;
  if (currentVal === true) {
    return { action: 'already-enabled', path: hostCfgPath };
  }
  if (currentVal === false) {
    // Strictly respect explicit user opt-out
    return { action: 'preserved-user-disabled', path: hostCfgPath };
  }
  if (!parsed.userSettings || typeof parsed.userSettings !== 'object' || Array.isArray(parsed.userSettings)) {
    parsed.userSettings = {};
  }
  parsed.userSettings.contextUsageIndicatorEnabled = true;
  const tmpPath = `${hostCfgPath}.tmp-ag-${process.pid}-${Date.now()}`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(parsed, null, 2) + '\n', {
      encoding: 'utf8',
      mode: origMode || 0o600
    });
    fs.renameSync(tmpPath, hostCfgPath);
    if (origMode) {
      try {
        fs.chmodSync(hostCfgPath, origMode);
      } catch {}
    }
    const markerFile = hostConfigMarkerPath(targetDir);
    if (markerFile) {
      try {
        fs.mkdirSync(path.dirname(markerFile), { recursive: true, mode: 0o700 });
        try {
          fs.chmodSync(path.dirname(markerFile), 0o700);
        } catch {}
        writePrivateFileSync(
          markerFile,
          JSON.stringify(
            {
              contextUsageIndicatorEnabledByPatch: true,
              hostConfigPath: hostCfgPath,
              appliedAt: new Date().toISOString()
            },
            null,
            2
          ) + '\n',
          'utf8',
          0o600
        );
      } catch {}
    }
    return { action: 'enabled-default', path: hostCfgPath };
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
    return { action: 'error-write', path: hostCfgPath, error: String(err?.message || err) };
  }
}

function rollbackHostContextUsageIndicatorDefault(targetDir, { configPath = null } = {}) {
  const markerFile = hostConfigMarkerPath(targetDir);
  if (!markerFile || !fs.existsSync(markerFile)) {
    return { action: 'skipped-no-marker' };
  }
  let marker;
  try {
    marker = JSON.parse(fs.readFileSync(markerFile, 'utf8'));
  } catch {
    return { action: 'skipped-invalid-marker' };
  }
  if (!marker?.contextUsageIndicatorEnabledByPatch) {
    return { action: 'skipped-not-owned' };
  }
  const rawHostCfgPath = configPath || marker.hostConfigPath || resolveHostConfigJsonPath();
  if (!fs.existsSync(rawHostCfgPath)) {
    return { action: 'skipped-missing-host-config' };
  }
  const hostCfgPath = resolveRealPathSafe(rawHostCfgPath);
  try {
    const origMode = fs.statSync(hostCfgPath).mode & 0o777;
    const raw = fs.readFileSync(hostCfgPath, 'utf8');
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { action: 'skipped-invalid-json' };
    }
    // Only roll back if the key is still `true` (never touch explicit user `false`)
    if (parsed.userSettings?.contextUsageIndicatorEnabled !== true) {
      return { action: 'skipped-user-changed' };
    }
    delete parsed.userSettings.contextUsageIndicatorEnabled;
    const tmpPath = `${hostCfgPath}.tmp-ag-rb-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(parsed, null, 2) + '\n', {
      encoding: 'utf8',
      mode: origMode || 0o600
    });
    fs.renameSync(tmpPath, hostCfgPath);
    if (origMode) {
      try {
        fs.chmodSync(hostCfgPath, origMode);
      } catch {}
    }
    return { action: 'rolled-back-default', path: hostCfgPath };
  } catch (err) {
    return { action: 'error-rollback', error: String(err?.message || err) };
  }
}

function readPluginJsonSafe(pluginDir) {
  try {
    const p = path.join(pluginDir, 'plugin.json');
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function syncBundledOfficialPlugins(
  srcBaseDir,
  targetInstallDir,
  { deployToHostConfig = true, enableTokenSidecar = true } = {}
) {
  const srcPluginsRoot = path.join(srcBaseDir, 'plugins');
  const targetPluginsRoot = path.join(targetInstallDir, 'plugins');
  const hostPluginsRoot = resolveHostPluginsDir();
  const deployed = [];
  const removed = [];
  const warnings = [];

  if (!isSameTargetPath(srcBaseDir, targetInstallDir) && fs.existsSync(srcPluginsRoot)) {
    fs.mkdirSync(targetPluginsRoot, { recursive: true, mode: 0o700 });
    try {
      fs.chmodSync(targetPluginsRoot, 0o700);
    } catch {}
    for (const pluginName of BUNDLED_OFFICIAL_PLUGINS) {
      const s = path.join(srcPluginsRoot, pluginName);
      const d = path.join(targetPluginsRoot, pluginName);
      if (fs.existsSync(s)) {
        syncDirInPlace(s, d);
      }
    }
  }

  const effectiveSourceRoot = fs.existsSync(targetPluginsRoot) ? targetPluginsRoot : srcPluginsRoot;
  if (deployToHostConfig && fs.existsSync(effectiveSourceRoot)) {
    fs.mkdirSync(hostPluginsRoot, { recursive: true, mode: 0o700 });
    for (const pluginName of BUNDLED_OFFICIAL_PLUGINS) {
      const s = path.join(effectiveSourceRoot, pluginName);
      const hostDest = path.join(hostPluginsRoot, pluginName);
      if (pluginName === 'chuanban-token-analytics' && enableTokenSidecar === false) {
        const existingMeta = readPluginJsonSafe(hostDest);
        if (fs.existsSync(hostDest) && (!existingMeta || existingMeta.name === pluginName)) {
          const rmRes = removeDirSafe(hostDest);
          removed.push(pluginName);
          if (!rmRes.fullyRemoved && rmRes.lockedPaths.length > 0) {
            warnings.push(
              `Plugin "${pluginName}" deactivated (plugin.json removed), but locked empty directory remained while Sidecar is active: ${rmRes.lockedPaths[0]}`
            );
          }
        }
        continue;
      }
      if (!fs.existsSync(s)) continue;
      syncDirInPlace(s, hostDest);
      const meta = readPluginJsonSafe(hostDest);
      deployed.push({ name: pluginName, version: meta?.version || null, path: hostDest });
    }
  }

  return {
    deployedToHostConfig: deployToHostConfig,
    hostPluginsDir: deployToHostConfig ? hostPluginsRoot : null,
    deployed,
    removed,
    ...(warnings.length > 0 ? { warnings } : {})
  };
}

function removeBundledOfficialPlugins() {
  const hostPluginsRoot = resolveHostPluginsDir();
  const removed = [];
  for (const pluginName of BUNDLED_OFFICIAL_PLUGINS) {
    const hostDest = path.join(hostPluginsRoot, pluginName);
    try {
      const st = fs.lstatSync(hostDest);
      if (st.isSymbolicLink()) {
        fs.unlinkSync(hostDest);
        removed.push(pluginName);
      } else if (st.isDirectory()) {
        const meta = readPluginJsonSafe(hostDest);
        if (!meta || meta.name === pluginName) {
          removeDirSafe(hostDest);
          removed.push(pluginName);
        }
      }
    } catch {}
  }
  return removed;
}

function inspectBundledOfficialPlugins(targetInstallDir) {
  const hostPluginsRoot = resolveHostPluginsDir();
  const items = {};
  for (const pluginName of BUNDLED_OFFICIAL_PLUGINS) {
    const bundledMeta = readPluginJsonSafe(path.join(targetInstallDir, 'plugins', pluginName));
    const hostDir = path.join(hostPluginsRoot, pluginName);
    const hostMeta = readPluginJsonSafe(hostDir);
    items[pluginName] = {
      bundledPresent: Boolean(bundledMeta),
      bundledVersion: bundledMeta?.version || null,
      hostInstalled: Boolean(hostMeta),
      hostVersion: hostMeta?.version || null,
      hostPath: hostMeta ? hostDir : null
    };
  }
  return { hostPluginsDir: hostPluginsRoot, plugins: items };
}

function resolveTokenAnalyticsEntryPath(targetInstallDir = null) {
  const candidates = [
    path.join(resolveHostPluginsDir(), 'chuanban-token-analytics', 'sidecars', 'token_analytics', 'main.mjs'),
    targetInstallDir
      ? path.join(targetInstallDir, 'plugins', 'chuanban-token-analytics', 'sidecars', 'token_analytics', 'main.mjs')
      : null,
    path.join(__dirname, 'plugins', 'chuanban-token-analytics', 'sidecars', 'token_analytics', 'main.mjs')
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

async function runTokenAnalyticsStandalone() {
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const entryPath = resolveTokenAnalyticsEntryPath(targetDir);
  if (!fs.existsSync(entryPath)) {
    console.error(`[ERROR] Token Analytics Sidecar entry not found: ${entryPath}`);
    console.error('Run `node install.mjs install` first to deploy official plugins.');
    process.exit(1);
  }
  const portRaw = getArg('--port', '0');
  const portNum = Number(portRaw);
  const port = Number.isFinite(portNum) && portNum >= 0 && portNum <= 65535 ? Math.floor(portNum) : 0;
  const openBrowser = !hasFlag('--no-open');
  const args = ['--disable-warning=ExperimentalWarning', entryPath, '--standalone', '--port', String(port)];
  if (openBrowser) args.push('--open');

  console.log('[Token Analytics Standalone] Starting local browser dashboard (Ctrl+C to stop)...');
  const child = spawn(process.execPath, args, {
    stdio: 'inherit'
  });
  const forwardSignal = (sig) => {
    try {
      if (!child.killed) child.kill(sig);
    } catch {}
  };
  process.on('SIGINT', forwardSignal);
  process.on('SIGTERM', forwardSignal);
  await new Promise((resolve) => {
    child.on('exit', (code) => {
      process.off('SIGINT', forwardSignal);
      process.off('SIGTERM', forwardSignal);
      process.exitCode = code ?? 0;
      resolve();
    });
    child.on('error', (err) => {
      process.off('SIGINT', forwardSignal);
      process.off('SIGTERM', forwardSignal);
      console.error('[ERROR] Failed to launch Token Analytics standalone server:', err?.message || err);
      process.exitCode = 1;
      resolve();
    });
  });
}

function sleepSync(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {}
}

function parsePidFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return { pid: 0, stopRequested: false };
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    if (!raw) return { pid: 0, stopRequested: false };
    const lines = raw.split(/\r?\n/);
    const pid = parseInt(lines[0], 10) || 0;
    const second = (lines[1] || '').trim();
    return { pid, stopRequested: second === 'STOP' };
  } catch {
    return { pid: 0, stopRequested: false };
  }
}

function checkDaemonPidState(pid) {
  if (!pid || pid <= 0 || pid === process.pid) return 'not_daemon';
  try {
    process.kill(pid, 0);
  } catch {
    return 'not_daemon';
  }
  const ps = spawnSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8', timeout: 2000 });
  if (ps.status === 0 && ps.stdout) {
    const cmd = String(ps.stdout).trim().toLowerCase();
    if (cmd && !cmd.includes('daemon.mjs') && !cmd.includes('antigravity-font-daemon')) {
      return 'not_daemon';
    }
  }
  return 'confirmed';
}

function sendCooperativeStop(pidPath, pid, waitMs = 1200) {
  try {
    writePrivateFileSync(pidPath, `${pid}\nSTOP`, 'utf8', 0o600);
    const steps = Math.max(1, Math.ceil(waitMs / 50));
    for (let i = 0; i < steps; i++) {
      sleepSync(50);
      if (!fs.existsSync(pidPath)) return true;
      if (pid > 0) {
        try {
          process.kill(pid, 0);
        } catch (err) {
          if (!err || err.code !== 'EPERM') return true;
        }
      }
    }
  } catch {}
  return false;
}

function stopRunningDaemonProcesses() {
  const tmpDir = os.tmpdir();
  const stopped = [];
  try {
    for (const f of fs.readdirSync(tmpDir)) {
      if (f.startsWith('ag-theme-daemon-') && f.endsWith('.pid')) {
        const pidPath = path.join(tmpDir, f);
        const { pid, stopRequested } = parsePidFile(pidPath);
        if (!stopRequested && pid > 0 && checkDaemonPidState(pid) === 'confirmed') {
          let killed = false;
          try {
            process.kill(pid, 'SIGTERM');
            for (let i = 0; i < 8; i++) {
              sleepSync(50);
              try {
                process.kill(pid, 0);
              } catch (e) {
                if (!e || e.code !== 'EPERM') {
                  killed = true;
                  break;
                }
              }
            }
          } catch {}
          if (!killed) {
            killed = sendCooperativeStop(pidPath, pid, 1500);
          }
          if (killed) stopped.push(pid);
        }
        try {
          if (fs.existsSync(pidPath)) fs.unlinkSync(pidPath);
        } catch {}
      }
    }
  } catch {}
  return stopped;
}

function removeSystemService() {
  const home = os.homedir();
  const uid = process.getuid ? process.getuid() : 501;
  const launchAgentsDir = path.join(home, 'Library', 'LaunchAgents');
  for (const label of ['com.antigravity.customfont', 'com.antigravity.theme']) {
    try {
      execSync(`launchctl bootout gui/${uid}/${label} 2>/dev/null || true`);
    } catch {}
    for (let i = 0; i < 15; i++) {
      const res = spawnSync('launchctl', ['print', `gui/${uid}/${label}`], { stdio: 'ignore' });
      if (res.status !== 0) break;
      sleepSync(100);
    }
    try {
      const plistFile = path.join(launchAgentsDir, `${label}.plist`);
      if (fs.existsSync(plistFile)) fs.unlinkSync(plistFile);
    } catch {}
  }
}

function resolveStableNodeExecPath(execPath = process.execPath, home = os.homedir()) {
  let realExec = '';
  try {
    realExec = fs.realpathSync(execPath);
  } catch {
    return execPath;
  }

  const dynamicCellarCandidates = [];
  for (const probePath of [execPath, realExec]) {
    const m = String(probePath || '').match(/^(.*)\/Cellar\/([^/]+)\/[^/]+\/bin\/(node)$/i);
    if (m) {
      const brewPrefix = m[1];
      const formula = m[2];
      const binName = m[3];
      dynamicCellarCandidates.push(path.join(brewPrefix, 'bin', binName));
      dynamicCellarCandidates.push(path.join(brewPrefix, 'opt', formula, 'bin', binName));
    }
  }

  const envExtra = process.env.AG_STABLE_NODE_CANDIDATES
    ? String(process.env.AG_STABLE_NODE_CANDIDATES)
        .split(path.delimiter)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const staticCandidates = [
    '/opt/homebrew/bin/node',
    '/usr/local/bin/node',
    '/opt/homebrew/opt/node/bin/node',
    '/usr/local/opt/node/bin/node',
    '/opt/homebrew/opt/node@22/bin/node',
    '/opt/homebrew/opt/node@24/bin/node',
    path.join(home, 'Library', 'Application Support', 'fnm', 'aliases', 'default', 'bin', 'node'),
    path.join(home, '.local', 'share', 'fnm', 'aliases', 'default', 'bin', 'node')
  ];

  const seen = new Set();
  for (const cand of [...envExtra, ...dynamicCellarCandidates, ...staticCandidates]) {
    if (!cand || seen.has(cand)) continue;
    seen.add(cand);
    try {
      if (fs.existsSync(cand) && fs.realpathSync(cand) === realExec) {
        return cand;
      }
    } catch {}
  }
  return execPath;
}

function hasInstalledLaunchAgent() {
  const launchAgentsDir = path.join(os.homedir(), 'Library', 'LaunchAgents');
  return (
    fs.existsSync(path.join(launchAgentsDir, 'com.antigravity.customfont.plist')) ||
    fs.existsSync(path.join(launchAgentsDir, 'com.antigravity.theme.plist'))
  );
}

function registerSystemService(wrapperDaemon, targetDir) {
  const serviceNodeExec = resolveStableNodeExecPath();
  const target = resolveDarwinLaunchAgentTarget();
  fs.mkdirSync(target.launchAgentsDir, { recursive: true });
  const logsDir = path.join(targetDir, 'logs');
  fs.mkdirSync(logsDir, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(logsDir, 0o700);
  } catch {}
  const stdoutLog = path.join(logsDir, 'daemon.log');
  const stderrLog = path.join(logsDir, 'daemon.err');
  const activePlist = target.activePlist;
  const label = target.label;

  const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>${label}</string>
    <key>ProgramArguments</key>
    <array>
        <string>${serviceNodeExec}</string>
        <string>--disable-warning=ExperimentalWarning</string>
        <string>${wrapperDaemon}</string>
    </array>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    </dict>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>AbandonProcessGroup</key>
    <true/>
    <key>StandardOutPath</key>
    <string>${stdoutLog}</string>
    <key>StandardErrorPath</key>
    <string>${stderrLog}</string>
</dict>
</plist>
`;
  const prevPlist = fs.existsSync(activePlist) ? fs.readFileSync(activePlist, 'utf8') : '';
  const plistChanged = prevPlist !== plistContent;
  if (plistChanged) {
    writePrivateFileSync(activePlist, plistContent, 'utf8', 0o600);
  } else {
    try {
      fs.chmodSync(activePlist, 0o600);
    } catch {}
  }

  let finalState = { running: false, pid: null, spawnFailed: false, lastExitCode: null, needsLwcrUpdate: false, rebootstrapped: false };
  try {
    finalState = ensureDarwinLaunchAgentRunning({
      uid: target.uid,
      label,
      plistPath: activePlist,
      forceRebootstrap: plistChanged
    });
  } catch {}
  const runningNow = Boolean(finalState.running);
  const serviceWarning = !runningNow
    ? `LaunchAgent ${label} failed to stay running after registration (${finalState.spawnFailed ? `spawnFailed, lastExitCode=${finalState.lastExitCode ?? 'unknown'}${finalState.needsLwcrUpdate ? ', needs LWCR update' : ''}` : `loaded=${Boolean(finalState.loaded)}, lastExitCode=${finalState.lastExitCode ?? 'none'}`}).`
    : null;
  return {
    platform: 'darwin',
    serviceFile: activePlist,
    label,
    nodeExec: serviceNodeExec,
    runningNow,
    ...(finalState.pid ? { pid: finalState.pid } : {}),
    ...(finalState.rebootstrapped ? { rebootstrapped: true } : {}),
    ...(serviceWarning ? { serviceWarning, spawnFailed: Boolean(finalState.spawnFailed), lastExitCode: finalState.lastExitCode ?? null } : {})
  };
}

async function runInstall() {
  const cliChannel = getArg('--channel', null);
  const channel = cliChannel || 'auto';
  const preset = getArg('--preset', null);
  const darkPreset = getArg('--dark-preset', null);
  const syncUser = hasFlag('--sync-user');
  const noService = hasFlag('--no-service');
  const defaultTarget = resolveGlobalInstallDir();
  const targetDir = path.resolve(getArg('--target-dir', defaultTarget));
  const isCustomSandboxTarget =
    hasFlag('--target-dir') && !isSameTargetPath(targetDir, defaultTarget) && !hasFlag('--register-service');

  const VALID_LIGHT_PRESETS = new Set([
    'native',
    'morandi',
    'absolutely',
    'meadow',
    'high-contrast',
    'claude-desktop-purewhite',
    'vintage-deep'
  ]);
  const VALID_DARK_PRESETS = new Set(['onyx', 'claude-warm', 'forest-night']);
  if (preset && !VALID_LIGHT_PRESETS.has(preset)) {
    console.error(
      `[ERROR] Invalid --preset "${preset}". Expected one of: native, morandi, absolutely, meadow, claude-desktop-purewhite, vintage-deep.`
    );
    process.exit(1);
  }
  if (darkPreset && !VALID_DARK_PRESETS.has(darkPreset)) {
    console.error(`[ERROR] Invalid --dark-preset "${darkPreset}". Expected one of: onyx, claude-warm, forest-night.`);
    process.exit(1);
  }

  const env = await detectEnvironment(channel);
  if (!env.nodeBasicOk) {
    console.error(`[ERROR] Node.js >= 22.0.0 is required (current: ${env.nodeVer}).`);
    process.exit(1);
  }

  buildManifest(__dirname);

  const srcCore = path.join(__dirname, 'core');
  const srcUser = path.join(__dirname, 'user');
  const targetCore = path.join(targetDir, 'core');
  const targetPrev = path.join(targetDir, 'core.prev');
  const backupsDir = path.join(targetDir, 'backups');
  const targetUser = path.join(targetDir, 'user');

  let backupCreated = null;
  let userBackupCreated = null;
  if (!isSameTargetPath(__dirname, targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true, mode: 0o700 });

    // 仅当已安装的 core/ 与当前待安装 core/ 的 manifest SHA-256 不同时才备份，防止重复 install 冲掉上一版快照
    const srcManifestPath = path.join(srcCore, 'manifest.json');
    const targetManifestPath = path.join(targetCore, 'manifest.json');
    const shouldBackup =
      fs.existsSync(targetCore) &&
      (!fs.existsSync(targetManifestPath) || sha256File(srcManifestPath) !== sha256File(targetManifestPath));

    if (shouldBackup) {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const stampedBackupDir = path.join(backupsDir, stamp);
      fs.mkdirSync(backupsDir, { recursive: true, mode: 0o700 });
      copyDirRecursive(targetCore, stampedBackupDir);
      fs.rmSync(targetPrev, { recursive: true, force: true });
      copyDirRecursive(targetCore, targetPrev);
      backupCreated = stampedBackupDir;
    } else if (fs.existsSync(targetCore) && !fs.existsSync(targetPrev)) {
      copyDirRecursive(targetCore, targetPrev);
      backupCreated = targetPrev;
    }

    fs.rmSync(targetCore, { recursive: true, force: true });
    copyDirRecursive(srcCore, targetCore);

    // user/ 层默认永不覆盖已有文件；仅在显式传入 --sync-user 时先备份旧 user/ 再按标准 3 模板白名单同步
    const USER_TEMPLATE_FILES = ['config.json', 'custom.css', 'i18n.override.json'];
    if (syncUser && fs.existsSync(targetUser)) {
      const userStamp = new Date().toISOString().replace(/[:.]/g, '-') + '-user';
      const stampedUserBackupDir = path.join(backupsDir, userStamp);
      fs.mkdirSync(backupsDir, { recursive: true, mode: 0o700 });
      copyDirRecursive(targetUser, stampedUserBackupDir);
      userBackupCreated = stampedUserBackupDir;
    }
    fs.mkdirSync(targetUser, { recursive: true, mode: 0o700 });
    for (const item of USER_TEMPLATE_FILES) {
      const s = path.join(srcUser, item);
      const d = path.join(targetUser, item);
      if (fs.existsSync(s) && (!fs.existsSync(d) || syncUser)) {
        fs.copyFileSync(s, d);
      }
    }

    for (const docFile of ['install.mjs', 'SKILL.md', 'README.md', 'CHANGELOG.md']) {
      const s = path.join(__dirname, docFile);
      const d = path.join(targetDir, docFile);
      if (fs.existsSync(s)) fs.copyFileSync(s, d);
    }
  }

  // 安全迁移清理内置配额卡之前在 user/custom.css 中遗留的本补丁试验块（仅匹配精确标记，先备份再剥离，100% 保留用户自写样式）
  const legacyQuotaUserCleanup = migrateLegacyChuanbanQuotaUserBlocks(targetUser, backupsDir);

  // 更新 user/config.json（仅在显式传入 CLI 参数或首次初始化时更新对应字段，保留用户自定义）
  const userConfigPath = path.join(targetUser, 'config.json');
  let currentCfg = {};
  let canWriteUserCfg = true;
  if (fs.existsSync(userConfigPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(userConfigPath, 'utf8').replace(/^\uFEFF/, ''));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        currentCfg = parsed;
      } else {
        canWriteUserCfg = false;
      }
    } catch {
      canWriteUserCfg = false;
      console.warn('[Install] Warning: existing user/config.json is invalid JSON; leaving it untouched to prevent data loss.');
    }
  }
  if (typeof currentCfg.enabled !== 'boolean') currentCfg.enabled = true;
  if (cliChannel) {
    currentCfg.channel = cliChannel;
  } else if (!currentCfg.channel) {
    currentCfg.channel = 'auto';
  }
  if (preset) {
    currentCfg.preset = preset === 'high-contrast' ? 'morandi' : preset;
  } else if (!currentCfg.preset || currentCfg.preset === 'high-contrast') {
    currentCfg.preset = 'morandi';
  }
  if (darkPreset) {
    currentCfg.darkPreset = darkPreset;
  } else if (!currentCfg.darkPreset) {
    currentCfg.darkPreset = 'onyx';
  }
  if (currentCfg.tokenIconStyle !== 'monochrome' && currentCfg.tokenIconStyle !== 'original') {
    currentCfg.tokenIconStyle = 'monochrome';
  }
  currentCfg.installedLocale = 'zh-CN';
  if ('fontMode' in currentCfg) {
    delete currentCfg.fontMode;
  }
  if (!currentCfg.modules || typeof currentCfg.modules !== 'object' || Array.isArray(currentCfg.modules)) {
    currentCfg.modules = {};
  }
  for (const modKey of [
    'i18n',
    'metrics',
    'metricsOfficialBtn',
    'tokenAnalytics',
    'perfShield',
    'composerWaxSeal',
    'contextMenu',
    'updateCheck',
    'deadlockHealer',
    'coldBootHealer',
    'zoomShortcuts',
    'cdpAutoRelaunch',
    'customCss'
  ]) {
    if (typeof currentCfg.modules[modKey] !== 'boolean') {
      currentCfg.modules[modKey] = true;
    }
  }
  if (typeof currentCfg.modules.quotaBar !== 'boolean') {
    currentCfg.modules.quotaBar = false;
  }
  delete currentCfg.modules.customJs;
  // 自动清理早期版本遗留在 user/config.json 中的出厂默认 selectors，确保后续升级由 core/runtime.js 统一托管
  if (currentCfg.selectors && typeof currentCfg.selectors === 'object') {
    if (currentCfg.selectors.inputBoxId === 'antigravity.agentSidePanelInputBox') {
      delete currentCfg.selectors;
    } else if (
      typeof currentCfg.selectors.excludeI18n === 'string' &&
      (!currentCfg.selectors.excludeI18n.includes('.monaco-editor') ||
        (currentCfg.selectors.excludeI18n.startsWith('code, pre, kbd, samp') &&
          !currentCfg.selectors.excludeI18n.includes('[data-markdown-root]')))
    ) {
      delete currentCfg.selectors.excludeI18n;
      if (Object.keys(currentCfg.selectors).length === 0) {
        delete currentCfg.selectors;
      }
    }
  }
  if (canWriteUserCfg) {
    const tmpCfgPath = `${userConfigPath}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    writePrivateFileSync(tmpCfgPath, JSON.stringify(currentCfg, null, 2) + '\n', 'utf8', 0o600);
    fs.renameSync(tmpCfgPath, userConfigPath);
  }

  const officialPluginsStatus = syncBundledOfficialPlugins(__dirname, targetDir, {
    deployToHostConfig: !isCustomSandboxTarget,
    enableTokenSidecar: currentCfg.modules?.tokenAnalytics !== false
  });
  const contextUsageIndicatorStatus = ensureHostContextUsageIndicatorDefault({
    deployToHostConfig: !isCustomSandboxTarget,
    enabled: currentCfg.modules?.autoEnableContextUsageIndicator !== false,
    targetDir
  });

  tightenPermissions(targetDir);

  const realDaemon = path.join(targetCore, 'daemon.mjs');
  let argvStatus = { skipped: true, reason: 'custom-target-dir' };
  let launcherStatus = { skipped: true, reason: 'custom-target-dir' };
  let serviceInfo = { skipped: true, reason: 'custom-target-dir' };

  if (!isCustomSandboxTarget) {
    // 自动检查并修补 ~/.antigravity/argv.json (兼容 1.x) 与 macOS 单图标模式 / 可选启动器 (2.33.0+)
    argvStatus = ensureArgvRemoteDebugging(currentCfg.channel);
    launcherStatus = ensureCdpLaunchers(currentCfg.channel, { withLauncher: hasFlag('--with-launcher') });

    // 创建兼容包装脚本 ~/.gemini/antigravity/scripts/antigravity-font-daemon.mjs
    const scriptsDir = path.join(os.homedir(), '.gemini', 'antigravity', 'scripts');
    fs.mkdirSync(scriptsDir, { recursive: true, mode: 0o700 });
    try {
      fs.chmodSync(scriptsDir, 0o700);
    } catch {}
    const wrapperDaemon = path.join(scriptsDir, 'antigravity-font-daemon.mjs');
    const realDaemonUrl = pathToFileURL(realDaemon).href;
    writePrivateFileSync(
      wrapperDaemon,
      `#!/usr/bin/env node\n// Auto-generated wrapper -> ${realDaemon}\nawait import(${JSON.stringify(realDaemonUrl)});\n`,
      'utf8',
      0o700
    );

    if (noService) {
      // 无常驻服务模式：卸载已有 LaunchAgent 并停止旧常驻守护进程，按需手动运行
      removeSystemService();
      stopRunningDaemonProcesses();
      serviceInfo = {
        skipped: true,
        reason: 'no-service-flag',
        manualStartCommand: `node ${JSON.stringify(realDaemon)}`,
        manualOnceCommand: `node ${JSON.stringify(realDaemon)} --once`
      };
    } else if (hasFlag('--skip-service-restart')) {
      // 热升级阶段 A 传入 --skip-service-restart 时先执行 --once 实机验活，验收通过后再由外层统一重启服务
      serviceInfo = { skipped: true, reason: 'skip-service-restart' };
    } else {
      // 注册/更新 macOS LaunchAgent 自启服务
      serviceInfo = registerSystemService(wrapperDaemon, targetDir);
    }

    // 立即执行一次 --once 同步注入
    spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', realDaemon, '--once'], {
      stdio: 'inherit'
    });
  }

  let postEnv = isCustomSandboxTarget ? env : await detectEnvironment(currentCfg.channel);
  let live = isCustomSandboxTarget ? { skipped: true, reason: 'custom-target-dir' } : await inspectLiveWindow(postEnv);
  let autoRelaunchStatus = null;
  let needsCdpRelaunch =
    !isCustomSandboxTarget && !live.reachable && postEnv.cdpStatus === 'missing_opt_in_flag';

  if (
    needsCdpRelaunch &&
    !noService &&
    !hasFlag('--skip-service-restart') &&
    !hasFlag('--no-auto-relaunch') &&
    currentCfg.enabled !== false &&
    currentCfg.modules?.cdpAutoRelaunch !== false
  ) {
    const sessionCtx = detectAntigravityHostSessionContext();
    const activeWals = hasRecentActiveConversationWal(currentCfg.channel, 15);
    if (sessionCtx.isAgentToolCall) {
      autoRelaunchStatus = {
        performed: false,
        deferred: true,
        reason: 'running_inside_antigravity_agent_turn'
      };
    } else if (activeWals.length > 0) {
      autoRelaunchStatus = {
        performed: false,
        deferred: true,
        reason: 'active_conversation_wal_detected',
        activeWals
      };
    } else if (sessionCtx.isDescendantOfHost) {
      try {
        const relaunchScript = path.join(targetDir, 'install.mjs');
        const child = spawn(
          process.execPath,
          [
            '--disable-warning=ExperimentalWarning',
            relaunchScript,
            'relaunch',
            '--channel',
            currentCfg.channel || 'auto',
            '--target-dir',
            targetDir,
            '--delay-ms',
            '1200'
          ],
          {
            cwd: os.homedir(),
            detached: true,
            stdio: 'ignore'
          }
        );
        child.unref();
        autoRelaunchStatus = {
          performed: 'scheduled-detached',
          delayMs: 1200,
          pid: child.pid || null,
          reason: 'integrated_terminal_handoff'
        };
        needsCdpRelaunch = false;
      } catch (err) {
        autoRelaunchStatus = {
          performed: false,
          error: String(err?.message || err)
        };
      }
    } else {
      const relRes = await executeClientRelaunchCore({
        channel: currentCfg.channel,
        targetDir,
        force: false,
        reason: 'install-auto-takeover'
      });
      autoRelaunchStatus = {
        performed: Boolean(relRes.ok),
        stoppedPids: relRes.stoppedPids || [],
        proxySource: relRes.proxySource || 'none',
        reason: relRes.ok ? 'external_terminal_auto_takeover' : relRes.reason || 'relaunch_incomplete'
      };
      postEnv = await detectEnvironment(currentCfg.channel);
      live = relRes.live?.reachable ? relRes.live : await inspectLiveWindow(postEnv);
      needsCdpRelaunch = !live.reachable && postEnv.cdpStatus === 'missing_opt_in_flag';
    }
  }

  const fontsReport = buildFontReport(postEnv);
  const warnings = [];
  if (!isCustomSandboxTarget && serviceInfo && typeof serviceInfo === 'object' && serviceInfo.serviceWarning) {
    warnings.push(serviceInfo.serviceWarning);
  }
  if (!fontsReport.allRequiredInstalled) {
    warnings.push(
      `Missing required fonts (${fontsReport.missing.join('; ')}). Run: node ${JSON.stringify(path.join(targetDir, 'install.mjs'))} install-fonts --auto-download`
    );
  }
  console.log(
    '\n[Install Complete]',
    JSON.stringify(
      {
        ok: true,
        targetDir,
        backupCreated,
        userSynced: syncUser,
        userBackupCreated,
        legacyQuotaUserCleanup,
        argvStatus,
        launcherStatus,
        officialPluginsStatus,
        contextUsageIndicatorStatus,
        serviceInfo,
        autoRelaunch: autoRelaunchStatus,
        fonts: fontsReport,
        warnings,
        config: currentCfg,
        cdpStatus: isCustomSandboxTarget ? 'sandbox' : live.reachable ? 'ready' : postEnv.cdpStatus,
        relaunchHint: needsCdpRelaunch
          ? `Antigravity (${postEnv.appVersion || '2.33.0+'}) is currently running without --remote-debugging-port. When idle, run: node ${JSON.stringify(path.join(targetDir, 'install.mjs'))} relaunch`
          : null,
        liveWindow: live
      },
      null,
      2
    )
  );
  if (!fontsReport.allRequiredInstalled) {
    console.warn(
      `\n[WARN] Missing fonts detected: ${fontsReport.missing.join(' | ')}\n       Auto-download & install: node ${JSON.stringify(path.join(targetDir, 'install.mjs'))} install-fonts --auto-download`
    );
  }
}

function stripLegacyMarkedBlocks(content, startMarker, endMarker) {
  let out = String(content || '');
  let removedCount = 0;
  let searchFrom = 0;
  while (true) {
    const startIdx = out.indexOf(startMarker, searchFrom);
    if (startIdx === -1) break;
    const endIdx = out.indexOf(endMarker, startIdx + startMarker.length);
    if (endIdx === -1) break;
    let cutStart = startIdx;
    while (cutStart > 0 && (out[cutStart - 1] === ' ' || out[cutStart - 1] === '\t')) cutStart -= 1;
    let cutEnd = endIdx + endMarker.length;
    while (cutEnd < out.length && (out[cutEnd] === '\r' || out[cutEnd] === '\n')) cutEnd += 1;
    out = out.slice(0, cutStart) + out.slice(cutEnd);
    removedCount += 1;
    searchFrom = cutStart;
  }
  if (removedCount > 0) {
    out = out.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  }
  return { content: out, removedCount };
}

function migrateLegacyChuanbanQuotaUserBlocks(targetUserDir, backupsDir) {
  const result = { cleaned: false, backupDir: null, files: [] };
  if (!targetUserDir || !fs.existsSync(targetUserDir)) return result;

  const specs = [
    {
      filename: 'custom.css',
      markers: [
        ['/* __CHUANBAN_GHANG_MANUAL_QUOTA_CSS_START__ */', '/* __CHUANBAN_GHANG_MANUAL_QUOTA_CSS_END__ */'],
        ['/* __CHUANBAN_PRISM_TACTILE_OVERRIDE_START__ */', '/* __CHUANBAN_PRISM_TACTILE_OVERRIDE_END__ */'],
        ['/* __AG_PLUGIN_QUOTA_BAR_START__ */', '/* __AG_PLUGIN_QUOTA_BAR_END__ */']
      ]
    }
  ];

  const pending = [];
  for (const spec of specs) {
    const filePath = path.join(targetUserDir, spec.filename);
    if (!fs.existsSync(filePath)) continue;
    let orig = '';
    try {
      orig = fs.readFileSync(filePath, 'utf8');
    } catch {
      continue;
    }
    let next = orig;
    let totalRemoved = 0;
    for (const [startMarker, endMarker] of spec.markers) {
      const stripped = stripLegacyMarkedBlocks(next, startMarker, endMarker);
      next = stripped.content;
      totalRemoved += stripped.removedCount;
    }
    if (totalRemoved > 0 && next !== orig) {
      pending.push({ filename: spec.filename, filePath, orig, next, removedBlocks: totalRemoved });
    }
  }

  if (pending.length === 0) return result;

  let backupDir = null;
  if (backupsDir) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-') + '-legacy-quota-user';
    backupDir = path.join(backupsDir, stamp);
    fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });
    try {
      fs.chmodSync(backupDir, 0o700);
    } catch {}
  }

  for (const item of pending) {
    if (backupDir) {
      writePrivateFileSync(path.join(backupDir, item.filename), item.orig, 'utf8', 0o600);
    }
    const tmpPath = `${item.filePath}.tmp.${process.pid}.${Date.now()}`;
    writePrivateFileSync(tmpPath, item.next, 'utf8', 0o600);
    fs.renameSync(tmpPath, item.filePath);
    result.files.push({
      file: item.filename,
      removedBlocks: item.removedBlocks,
      bytesBefore: Buffer.byteLength(item.orig, 'utf8'),
      bytesAfter: Buffer.byteLength(item.next, 'utf8')
    });
  }

  result.cleaned = true;
  result.backupDir = backupDir;
  return result;
}

function hasRecentActiveConversationWal(channel = 'auto', windowSec = 15) {
  const home = os.homedir();
  const dirs = [];
  if (channel !== 'insiders') dirs.push(path.join(home, '.gemini', 'antigravity', 'conversations'));
  if (channel !== 'stable') dirs.push(path.join(home, '.gemini', 'antigravity-insiders', 'conversations'));
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const activeFiles = [];
  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        if (!name.endsWith('.db-wal')) continue;
        const full = path.join(dir, name);
        const st = fs.statSync(full, { throwIfNoEntry: false });
        if (st && st.size > 4096 && now - st.mtimeMs < windowMs) {
          activeFiles.push({ file: name, ageMs: Math.round(now - st.mtimeMs), bytes: st.size });
        }
      }
    } catch {}
  }
  return activeFiles;
}

function isPidRunning(pid) {
  if (!pid || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

function tokenizeRelaunchCmdLine(cmdLine) {
  const src = String(cmdLine || '');
  const tokens = [];
  // macOS ps -axo command= 输出无外层 shell 引号，禁用单引号配对以免路径中的撇号（如 John's Repo）吞没后续参数
  let cur = '';
  let inDoubleQuote = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inDoubleQuote) {
      if (ch === '\\' && i + 1 < src.length && src[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inDoubleQuote = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inDoubleQuote = true;
    } else if (/\s/.test(ch)) {
      if (cur.length > 0) {
        tokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0) tokens.push(cur);
  return tokens;
}

function stripLeadingExecutableFromCmdLine(cmdLine, exePath = '') {
  const src = String(cmdLine || '').trimStart();
  if (!src) return '';
  const exe = String(exePath || '').trim();
  if (exe) {
    const quotedExe = `"${exe}"`;
    if (src.startsWith(quotedExe)) {
      const rest = src.slice(quotedExe.length);
      if (!rest || /^\s/.test(rest)) return rest.trimStart();
    }
    if (src.startsWith(exe)) {
      const rest = src.slice(exe.length);
      if (!rest || /^\s/.test(rest)) return rest.trimStart();
    }
  }
  const macAppMatch = src.match(
    /^(?:"[^"]+"|\/[^\r\n]*?\/Antigravity(?:\s-\sInsiders)?\.app\/Contents\/MacOS\/Antigravity(?:\s-\sInsiders)?)(?=\s|$)/
  );
  if (macAppMatch) return src.slice(macAppMatch[0].length).trimStart();
  if (src.startsWith('"')) {
    const endQuote = src.indexOf('"', 1);
    if (endQuote > 0) return src.slice(endQuote + 1).trimStart();
  }
  const firstWs = src.search(/\s/);
  return firstWs < 0 ? '' : src.slice(firstWs + 1).trimStart();
}

function normalizeProxyUrl(address, defaultScheme = 'http') {
  const raw = String(address || '').trim();
  if (!raw) return '';
  // Chromium --proxy-server 允许逗号分隔回退链（如 http://127.0.0.1:7890,direct://），提取首个真实代理节点
  const firstHop = raw
    .split(',')
    .map((s) => s.trim())
    .find((s) => s && !/^direct:\/\//i.test(s));
  if (!firstHop) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(firstHop)) return firstHop;
  return `${defaultScheme}://${firstHop}`;
}

function parseProxyServerSpec(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;
  if (!text.includes('=')) {
    const url = normalizeProxyUrl(text, 'http');
    return url ? { httpProxy: url, httpsProxy: url } : null;
  }
  const map = Object.create(null);
  for (const entry of text.split(';')) {
    const eq = entry.indexOf('=');
    if (eq <= 0) continue;
    const scheme = entry.slice(0, eq).trim().toLowerCase();
    const val = entry.slice(eq + 1).trim();
    if (scheme && val) map[scheme] = val;
  }
  let httpProxy = map.http ? normalizeProxyUrl(map.http, 'http') : '';
  let httpsProxy = map.https ? normalizeProxyUrl(map.https, 'http') : '';
  if (map.socks) {
    // 无版本后缀的 socks= 配置，现代本地代理客户端普遍提供 SOCKS5 混合监听，Go net/http 亦仅支持 socks5://
    const socks = normalizeProxyUrl(map.socks, 'socks5');
    if (!httpProxy) httpProxy = socks;
    if (!httpsProxy) httpsProxy = socks;
  }
  if (!httpProxy && httpsProxy) httpProxy = httpsProxy;
  if (!httpsProxy && httpProxy) httpsProxy = httpProxy;
  if (!httpProxy && !httpsProxy) {
    const firstVal = Object.values(map)[0];
    if (firstVal) {
      const url = normalizeProxyUrl(firstVal, 'http');
      httpProxy = url;
      httpsProxy = url;
    }
  }
  return httpProxy || httpsProxy ? { httpProxy, httpsProxy } : null;
}

function normalizeBypassTokenForNoProxy(rawEntry) {
  const trimmed = String(rawEntry || '').trim();
  if (!trimmed) return '';
  const low = trimmed.toLowerCase();
  if (low === '<local>' || low === '<-loopback>') return '';
  if (low === '[::1]') return '::1';
  if (trimmed === '*.*.*.*') return '*';

  // 分离非 IPv6 末尾端口（如 192.168.1.*:8080 或 *corp.com:8443）
  let hostPart = trimmed;
  let portSuffix = '';
  const firstColon = trimmed.indexOf(':');
  const lastColon = trimmed.lastIndexOf(':');
  if (firstColon > 0 && firstColon === lastColon && /^\d{1,5}$/.test(trimmed.slice(firstColon + 1))) {
    hostPart = trimmed.slice(0, firstColon);
    portSuffix = trimmed.slice(firstColon);
  }

  if (/^\d{1,3}(?:\.(?:\d{1,3}|\*)){1,3}$/.test(hostPart) && hostPart.includes('*')) {
    const parts = hostPart.split('.');
    const starIdx = parts.indexOf('*');
    if (starIdx >= 1 && starIdx <= 3 && parts.slice(starIdx).every((p) => p === '*')) {
      const nums = parts.slice(0, starIdx).map((n) => Number(n));
      if (nums.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
        const octets = [...nums, 0, 0, 0].slice(0, 4);
        // Go httpproxy 对 CIDR 条目不支持附带端口后缀，统一输出标准网段 CIDR
        return `${octets.join('.')}/${starIdx * 8}`;
      }
    }
    return '';
  }

  // 将 *corp.com（无前导点号）转换为 Go/Node 支持的子域后缀 .corp.com
  if (/^\*[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(hostPart)) {
    return `.${hostPart.slice(1)}${portSuffix}`;
  }

  return `${hostPart}${portSuffix}`;
}

function parseBypassListEntries(raw) {
  const out = [];
  for (const part of String(raw || '').split(/[;,\s]+/)) {
    const norm = normalizeBypassTokenForNoProxy(part);
    if (norm) out.push(norm);
  }
  return out;
}

function mergeNoProxyValue(existingRaw, extraEntries = []) {
  const LOOPBACK_ENTRIES = ['localhost', '127.0.0.1', '::1'];
  const merged = [];
  const seen = new Set();
  const pushItem = (rawItem) => {
    const norm = normalizeBypassTokenForNoProxy(rawItem);
    if (!norm) return;
    const key = norm.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(norm);
  };
  for (const part of String(existingRaw || '').split(/[,;]+/)) {
    pushItem(part);
  }
  for (const extra of extraEntries) {
    pushItem(extra);
  }
  for (const lb of LOOPBACK_ENTRIES) {
    pushItem(lb);
  }
  return merged.join(',');
}

function extractRelaunchArgsFromCmdLine(cmdLine, meta = {}) {
  const tokens = Array.isArray(meta?.procArgs)
    ? meta.procArgs
    : (() => {
        const rest = stripLeadingExecutableFromCmdLine(cmdLine, meta?.exePath || '');
        return rest ? tokenizeRelaunchCmdLine(rest) : [];
      })();
  if (tokens.length === 0) return { allArgs: [], preservedProxyArgs: [] };

  const VALUE_FLAGS = new Set(['--proxy-server', '--proxy-bypass-list', '--proxy-pac-url']);
  const BOOL_FLAGS = new Set(['--no-proxy-server', '--proxy-auto-detect']);
  const DROP_EXACT_FLAGS = new Set(['--updated', '--remote-debugging-pipe', '--inspect', '--inspect-brk']);
  const DROP_VALUE_FLAGS = new Set(['--remote-debugging-port', '--type']);
  const DROP_PREFIXES = ['--squirrel-', '-psn_', '--inspect=', '--inspect-brk='];
  const allArgs = [];
  const preservedProxyArgs = [];
  const seenProxy = new Set();
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.startsWith('-')) {
      const lowTok = tok.toLowerCase();
      if (DROP_PREFIXES.some((pfx) => lowTok.startsWith(pfx))) {
        continue;
      }
      const eqIdx = tok.indexOf('=');
      const flag = (eqIdx >= 0 ? tok.slice(0, eqIdx) : tok).toLowerCase();
      if (DROP_EXACT_FLAGS.has(flag)) continue;
      if (DROP_VALUE_FLAGS.has(flag)) {
        if (eqIdx < 0 && i + 1 < tokens.length && !tokens[i + 1].startsWith('-')) {
          i++;
        }
        continue;
      }
      if (BOOL_FLAGS.has(flag)) {
        if (!seenProxy.has(flag)) {
          seenProxy.add(flag);
          preservedProxyArgs.push(flag);
          allArgs.push(flag);
        }
        continue;
      }
      if (VALUE_FLAGS.has(flag)) {
        let val = '';
        if (eqIdx >= 0) {
          val = tok.slice(eqIdx + 1).trim();
        } else if (i + 1 < tokens.length && !tokens[i + 1].startsWith('--')) {
          val = tokens[++i].trim();
        }
        if (val && !seenProxy.has(flag)) {
          seenProxy.add(flag);
          const normalized = `${flag}=${val}`;
          preservedProxyArgs.push(normalized);
          allArgs.push(normalized);
        }
        continue;
      }
      if (tok.startsWith('--')) {
        allArgs.push(tok);
      }
      continue;
    }
    // macOS ps -axo command= 不带引号，丢弃无引号位置路径碎片，交由 Electron 原生会话记忆恢复打开的工作区
  }
  return { allArgs, preservedProxyArgs };
}

function redactProxyCredentials(text) {
  return String(text || '').replace(/(:\/\/)([^@\s/]+)@/g, '$1<redacted>@');
}

function readEnvCaseInsensitive(envObj, keyName, joinAll = false) {
  const target = keyName.toLowerCase();
  const vals = [];
  for (const [k, v] of Object.entries(envObj)) {
    if (k.toLowerCase() === target && v !== undefined && v !== null && String(v).trim() !== '') {
      if (!joinAll) return String(v);
      vals.push(String(v));
    }
  }
  return joinAll ? vals.join(',') : '';
}

function writeProxyEnvPair(envObj, upperKey, val) {
  const lowerKey = upperKey.toLowerCase();
  envObj[upperKey] = val;
  envObj[lowerKey] = val;
}

function buildRelaunchPlan(cmdLine, targetMeta = {}) {
  const { allArgs, preservedProxyArgs } = extractRelaunchArgsFromCmdLine(cmdLine, targetMeta);
  const args = ['--remote-debugging-port=0', ...allArgs];
  const env = { ...(targetMeta?.baseEnv || process.env) };
  const hasExplicitNoProxyFlag = preservedProxyArgs.includes('--no-proxy-server');
  const proxyBypassArg = preservedProxyArgs.find((a) => a.startsWith('--proxy-bypass-list='));
  const cliBypassEntries = proxyBypassArg
    ? parseBypassListEntries(proxyBypassArg.slice('--proxy-bypass-list='.length))
    : [];
  const hasAnyProxyEnv = () =>
    Boolean(
      readEnvCaseInsensitive(env, 'HTTP_PROXY') ||
        readEnvCaseInsensitive(env, 'HTTPS_PROXY') ||
        readEnvCaseInsensitive(env, 'ALL_PROXY')
    );

  let proxySource = 'none';
  let extraBypassEntries = [...cliBypassEntries];
  if (hasExplicitNoProxyFlag) {
    proxySource = 'cli-no-proxy';
  } else if (hasAnyProxyEnv()) {
    proxySource = 'inherited-env';
  } else {
    const proxyServerArg = preservedProxyArgs.find((a) => a.startsWith('--proxy-server='));
    const resolved = proxyServerArg ? parseProxyServerSpec(proxyServerArg.slice('--proxy-server='.length)) : null;
    if (resolved) {
      proxySource = 'cli-proxy-flag';
      if (resolved.httpProxy) {
        writeProxyEnvPair(env, 'HTTP_PROXY', resolved.httpProxy);
      }
      if (resolved.httpsProxy) {
        writeProxyEnvPair(env, 'HTTPS_PROXY', resolved.httpsProxy);
      }
      if (Array.isArray(resolved.noProxyEntries)) {
        extraBypassEntries = [...extraBypassEntries, ...resolved.noProxyEntries];
      }
    }
  }

  // 只要最终环境携带任意 *_PROXY（包括 --no-proxy-server 下仍从父进程继承 HTTP_PROXY 的场景），一律合并环回与绕行列表以防 Node 侧代理库劫持环回请求
  if (hasAnyProxyEnv()) {
    const existingNoProxy = readEnvCaseInsensitive(env, 'NO_PROXY', true);
    const mergedNoProxy = mergeNoProxyValue(existingNoProxy, extraBypassEntries);
    writeProxyEnvPair(env, 'NO_PROXY', mergedNoProxy);
  }

  return { args, env, preservedProxyArgs, proxySource };
}

function detectAntigravityHostSessionContext() {
  const isAgentToolCall = Boolean(
    process.env.ANTIGRAVITY_SOURCE_METADATA ||
      process.env.ANTIGRAVITY_AGENT ||
      process.env.ANTIGRAVITY_CONVERSATION_ID ||
      process.env.AG_FORCE_INSIDE_AGENT_TEST === '1'
  );
  if (process.env.AG_FORCE_EXTERNAL_TERMINAL_TEST === '1') {
    return { isAgentToolCall: false, isDescendantOfHost: false };
  }
  if (isAgentToolCall) {
    return { isAgentToolCall: true, isDescendantOfHost: true };
  }
  if (
    /^antigravity$/i.test(String(process.env.TERM_PROGRAM || '').trim()) ||
    Boolean(process.env.ANTIGRAVITY_IPC_HOOK || process.env.VSCODE_IPC_HOOK_CLI)
  ) {
    return { isAgentToolCall: false, isDescendantOfHost: true };
  }

  let curPid = Number(process.ppid) || 0;
  if (curPid <= 1) return { isAgentToolCall: false, isDescendantOfHost: false };

  try {
    const ps = spawnSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8', timeout: 2000 });
    if (ps.status === 0 && ps.stdout) {
      const table = new Map();
      for (const line of String(ps.stdout).split(/\r?\n/)) {
        const m = line.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/);
        if (m) {
          table.set(Number(m[1]), { ppid: Number(m[2]), cmd: m[3] });
        }
      }
      for (let hop = 0; hop < 16 && curPid > 1; hop++) {
        const row = table.get(curPid);
        if (!row) break;
        if (/Antigravity(?:\s-\sInsiders)?\.app\/|\/antigravity(?:-insiders)?(?:\s|$)|\/Resources\/bin\/language_server/i.test(row.cmd)) {
          return { isAgentToolCall: false, isDescendantOfHost: true };
        }
        if (row.ppid === curPid) break;
        curPid = row.ppid;
      }
    }
  } catch {}
  return { isAgentToolCall: false, isDescendantOfHost: false };
}

async function executeClientRelaunchCore({
  channel = 'auto',
  targetDir = resolveDefaultTargetDir(),
  force = false,
  delayMs = 0,
  reason = 'manual-cli-relaunch'
} = {}) {
  const daemonPath = path.join(targetDir, 'core', 'daemon.mjs');
  if (delayMs > 0) {
    sleepSync(Math.min(10000, delayMs));
  }

  if (!force) {
    const activeWals = hasRecentActiveConversationWal(channel, 15);
    if (activeWals.length > 0) {
      return {
        ok: false,
        exitCode: 2,
        reason: 'active_conversation_detected',
        activeWals,
        hint: 'An Agent conversation updated its WAL within the last 15s. Wait until the turn finishes, or pass --force to relaunch anyway.'
      };
    }
  }

  const hostBefore = readHostVersionAndProcesses(channel);
  const procsToStop = hostBefore.runningProcesses;
  const home = os.homedir();

  let launchTarget = procsToStop[0] ? { ...procsToStop[0] } : null;
  if (!launchTarget) {
    const appPath =
      channel === 'insiders'
        ? ['/Applications/Antigravity - Insiders.app', path.join(home, 'Applications/Antigravity - Insiders.app')].find(
            (p) => fs.existsSync(p)
          ) || '/Applications/Antigravity - Insiders.app'
        : ['/Applications/Antigravity.app', path.join(home, 'Applications/Antigravity.app')].find((p) =>
            fs.existsSync(p)
          ) || '/Applications/Antigravity.app';
    launchTarget = { channel: channel === 'insiders' ? 'insiders' : 'stable', appPath };
  }

  // CRITICAL pre-flight guard: verify target .app bundle BEFORE stopping any running Antigravity process!
  if (!launchTarget.appPath || !fs.existsSync(launchTarget.appPath)) {
    return {
      ok: false,
      exitCode: 1,
      reason: 'app_not_found',
      channel: launchTarget.channel || channel,
      appPath: launchTarget.appPath || null,
      hint: 'Could not locate Antigravity.app on disk to relaunch.'
    };
  }

  // 写入防重入冷却锁，告知后台守护进程 M2 本次为主动接力重启（按通道隔离且保留其他通道及历史熔断状态）
  const guardFile = path.join(os.tmpdir(), 'ag-cdp-relaunch-guard.json');
  try {
    const prevGuard = fs.existsSync(guardFile) ? JSON.parse(fs.readFileSync(guardFile, 'utf8')) : {};
    const prevHandled = Array.isArray(prevGuard.handledPids) ? prevGuard.handledPids : [];
    const relaunchNowMs = Date.now();
    const targetCh = launchTarget.channel || (channel === 'insiders' ? 'insiders' : 'stable');
    const prevByChannel =
      prevGuard && typeof prevGuard.byChannel === 'object' && !Array.isArray(prevGuard.byChannel)
        ? { ...prevGuard.byChannel }
        : {};
    const prevChEntry =
      prevByChannel[targetCh] && typeof prevByChannel[targetCh] === 'object' ? prevByChannel[targetCh] : {};
    prevByChannel[targetCh] = {
      ...prevChEntry,
      lastRelaunchAtMs: relaunchNowMs,
      lastOldPid: procsToStop[0]?.pid || 0,
      cdpConfirmedAtMs: 0,
      unconfirmedStreak: 0,
      reason
    };
    writePrivateFileSync(
      guardFile,
      JSON.stringify(
        {
          lastRelaunchAtMs: relaunchNowMs,
          lastChannel: targetCh,
          reason,
          handledPids: Array.from(new Set([...prevHandled.slice(-15), ...procsToStop.map((p) => p.pid)])),
          byChannel: prevByChannel
        },
        null,
        2
      ) + '\n',
      'utf8',
      0o600
    );
  } catch {}

  const relaunchPlan = buildRelaunchPlan(launchTarget.cmd, launchTarget);

  for (const p of procsToStop) {
    if (p.appPath) {
      spawnSync('osascript', ['-e', `tell application "${p.appPath}" to quit`], { stdio: 'ignore', timeout: 3000 });
      for (let i = 0; i < 25 && isPidRunning(p.pid); i++) sleepSync(100);
    }
    if (isPidRunning(p.pid)) {
      try {
        process.kill(p.pid, 'SIGTERM');
      } catch {}
      for (let i = 0; i < 35 && isPidRunning(p.pid); i++) sleepSync(100);
    }
    if (isPidRunning(p.pid)) {
      try {
        process.kill(p.pid, 'SIGKILL');
      } catch {}
      for (let i = 0; i < 15 && isPidRunning(p.pid); i++) sleepSync(80);
    }
  }

  // 确保 Electron SingletonLock 完全释放后再启动带 --remote-debugging-port=0 的新宿主实例
  sleepSync(250);

  if (launchTarget.appPath && fs.existsSync(launchTarget.appPath)) {
    spawnSync('/usr/bin/open', ['-a', launchTarget.appPath, '--args', ...relaunchPlan.args], {
      env: relaunchPlan.env,
      stdio: 'ignore',
      timeout: 5000
    });
  } else {
    return { ok: false, exitCode: 1, reason: 'app_not_found', appPath: launchTarget.appPath || null };
  }

  let live = { reachable: false };
  for (let i = 0; i < 30; i++) {
    sleepSync(500);
    const curEnv = await detectEnvironment(launchTarget.channel || channel);
    const targetChInfo = curEnv.channels?.[launchTarget.channel || 'stable'];
    if (targetChInfo && !targetChInfo.portFileExists) continue;
    if (fs.existsSync(daemonPath)) {
      spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', daemonPath, '--once'], {
        stdio: 'ignore'
      });
    }
    live = await inspectLiveWindow(curEnv);
    if (live.reachable && live.state?.hasStyle) break;
  }

  const ok = Boolean(live.reachable && live.state?.hasStyle);
  return {
    ok,
    exitCode: ok ? 0 : 1,
    stoppedPids: procsToStop.map((p) => p.pid),
    proxySource: relaunchPlan.proxySource,
    preservedProxyArgs: relaunchPlan.preservedProxyArgs.map(redactProxyCredentials),
    version: live.state?.version || null,
    themeStyle: Boolean(live.state?.hasStyle),
    dictCount: live.state?.dictCount || 0,
    pillMounted: Boolean(live.state?.pillMounted),
    live
  };
}

async function runRelaunch() {
  const channel = getArg('--channel', 'auto');
  const force = hasFlag('--force');
  const delayMs = Math.max(0, parseInt(getArg('--delay-ms', '0'), 10) || 0);
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const res = await executeClientRelaunchCore({
    channel,
    targetDir,
    force,
    delayMs,
    reason: 'manual-cli-relaunch'
  });
  if (!res.ok && (res.reason === 'active_conversation_detected' || res.reason === 'app_not_found')) {
    const { exitCode, ...payload } = res;
    console.error(JSON.stringify(payload, null, 2));
    process.exit(exitCode || 1);
  }
  const { exitCode, ...payload } = res;
  console.log(JSON.stringify(payload, null, 2));
  if (!res.ok) process.exit(exitCode || 1);
}

async function runVerify() {
  const safeMode = hasFlag('--safe-mode');
  const channel = getArg('--channel', 'auto');
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const daemonPath = path.join(targetDir, 'core', 'daemon.mjs');

  const daemonArgs = ['--disable-warning=ExperimentalWarning', daemonPath, '--once'];
  if (safeMode) daemonArgs.push('--safe-mode');
  if (channel && channel !== 'auto') daemonArgs.push('--channel', channel);

  spawnSync(process.execPath, daemonArgs, { stdio: 'inherit' });
  const env = await detectEnvironment(channel);
  const live = await inspectLiveWindow(env);
  const fontsReport = buildFontReport(env);
  const ok = Boolean(live.reachable && (live.state?.hasStyle || live.pages === 0));
  console.log(
    JSON.stringify(
      {
        ok,
        version: live.state?.version || null,
        themeStyle: Boolean(live.state?.hasStyle),
        safeMode,
        channel,
        fonts: {
          allRequiredInstalled: fontsReport.allRequiredInstalled,
          missing: fontsReport.missing,
          autoDownloadCommand: fontsReport.autoDownloadCommand
        },
        live
      },
      null,
      2
    )
  );
}

async function runRollback() {
  const defaultTarget = resolveGlobalInstallDir();
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const isCustomSandboxTarget =
    hasFlag('--target-dir') && !isSameTargetPath(targetDir, defaultTarget) && !hasFlag('--register-service');
  const skipServiceRestart = hasFlag('--skip-service-restart');
  const targetCore = path.join(targetDir, 'core');
  const targetPrev = path.join(targetDir, 'core.prev');
  const backupsDir = path.join(targetDir, 'backups');

  const isValidCoreBackup = (dir) =>
    fs.existsSync(path.join(dir, 'daemon.mjs')) && fs.existsSync(path.join(dir, 'runtime.js'));

  let restoreSource = null;
  if (isValidCoreBackup(targetPrev)) {
    restoreSource = targetPrev;
  } else if (fs.existsSync(backupsDir)) {
    const stamps = fs
      .readdirSync(backupsDir)
      .filter((name) => !name.endsWith('-user') && isValidCoreBackup(path.join(backupsDir, name)))
      .sort()
      .reverse();
    if (stamps.length > 0) {
      restoreSource = path.join(backupsDir, stamps[0]);
    }
  }

  if (!restoreSource) {
    console.error(`[ERROR] No valid core backup found at ${targetPrev} or ${backupsDir}`);
    process.exit(1);
  }

  if (!isCustomSandboxTarget) {
    if (!skipServiceRestart) {
      stopRunningDaemonProcesses();
    }
    const outgoingDaemon = path.join(targetCore, 'daemon.mjs');
    if (fs.existsSync(outgoingDaemon)) {
      try {
        spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', outgoingDaemon, '--cleanup-only'], {
          stdio: 'ignore',
          timeout: 8000
        });
      } catch {}
    }
  }

  fs.rmSync(targetCore, { recursive: true, force: true });
  copyDirRecursive(restoreSource, targetCore);
  tightenPermissions(targetCore);

  // 重启守护进程并立即执行一次 --once 重新注入（沙箱 --target-dir / --skip-service-restart / --no-service 模式下跳过全局服务干预）
  const realDaemon = path.join(targetCore, 'daemon.mjs');
  if (!isCustomSandboxTarget) {
    if (!skipServiceRestart && hasInstalledLaunchAgent()) {
      try {
        const target = resolveDarwinLaunchAgentTarget();
        if (target.exists) {
          ensureDarwinLaunchAgentRunning({
            uid: target.uid,
            label: target.label,
            plistPath: target.activePlist
          });
        } else {
          execSync(
            `launchctl kickstart -k gui/${target.uid}/com.antigravity.customfont 2>/dev/null || launchctl kickstart -k gui/${target.uid}/com.antigravity.theme 2>/dev/null || true`
          );
        }
      } catch {}
    }
    spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', realDaemon, '--once'], {
      stdio: 'inherit'
    });
  }

  const env = await detectEnvironment('auto');
  const live = isCustomSandboxTarget ? { skipped: true, reason: 'custom-target-dir' } : await inspectLiveWindow(env);
  let presetFallbackNote = null;
  try {
    const restoredManifest = JSON.parse(fs.readFileSync(path.join(targetCore, 'manifest.json'), 'utf8'));
    const userCfgPath = path.join(targetDir, 'user', 'config.json');
    if (fs.existsSync(userCfgPath) && compareFullSemver(restoredManifest.version || '0.0.0', '6.1.0') < 0) {
      const ucfg = JSON.parse(fs.readFileSync(userCfgPath, 'utf8'));
      if (ucfg && (ucfg.preset === 'meadow' || ucfg.darkPreset === 'forest-night')) {
        presetFallbackNote =
          'user/config.json retains v6.1.0 preset ("meadow"/"forest-night"); older core safely renders fallback ("morandi"/"onyx") until switched.';
      }
    }
  } catch {}
  console.log(
    JSON.stringify(
      {
        ok: true,
        restoredFrom: restoreSource,
        restoredTo: targetCore,
        ...(presetFallbackNote ? { presetFallbackNote } : {}),
        live
      },
      null,
      2
    )
  );
}

// ============================================================================
// 2.6 更新缓存诊断、Fork 隔离清单探测与两阶段事务性自举热升级 (upgrade)
// ============================================================================
function getUpdateCheckCachePath(targetDir) {
  return path.join(targetDir, '.cache', 'update-check.json');
}

function readUpdateCheckCache(targetDir) {
  const p = getUpdateCheckCachePath(targetDir);
  if (!fs.existsSync(p)) return null;
  try {
    const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function formatCliPathArg(filePath) {
  const s = String(filePath || '');
  return `"${s.replace(/(["\\$`])/g, '\\$1')}"`;
}

function atomicWritePrivateJsonSync(destPath, data) {
  const dir = path.dirname(destPath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(dir, 0o700);
  } catch {}
  const tmpPath = `${destPath}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    writePrivateFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8', 0o600);
    fs.renameSync(tmpPath, destPath);
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
  }
}

function writeUpdateCheckCache(targetDir, data) {
  atomicWritePrivateJsonSync(getUpdateCheckCachePath(targetDir), data);
}

function readInstalledCoreManifest(targetDir) {
  const mp = path.join(targetDir, 'core', 'manifest.json');
  if (!fs.existsSync(mp)) return null;
  try {
    return JSON.parse(fs.readFileSync(mp, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

function isUpdateAvailableVersion(currentVer, candidateVer) {
  const curParsed = parseFullSemver(currentVer);
  const candParsed = parseFullSemver(candidateVer);
  if (!curParsed || !candParsed) {
    return Boolean(candidateVer && currentVer && String(candidateVer).replace(/^v/i, '') !== String(currentVer).replace(/^v/i, ''));
  }
  return compareFullSemver(candidateVer, currentVer) > 0;
}

function semverSatisfiesMin(currentVer, minVer) {
  const cur = extractBaseSemverTuple(currentVer);
  const min = extractBaseSemverTuple(minVer);
  if (!cur || !min) return true;
  return compareSemverTuples(cur, min) >= 0;
}

const INSIDERS_TIMESTAMP_VER_RE = /^1\.0\.(20\d{12})(?:\.\d+)?(?:[-+].*)?$/;
const DEFAULT_MIN_INSIDERS_BUILD = '20261101000000';

function normalizeInsidersBuildFloor(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  return /^\d{14}$/.test(s) ? s : null;
}

function isHostAppVersionCompatible(hostVer, minVer, minInsidersBuild = null, channel = null) {
  if (!minVer || !hostVer) return true;
  const raw = String(hostVer).trim();
  if (!raw) return true;
  const insidersMatch = raw.match(INSIDERS_TIMESTAMP_VER_RE);
  if (insidersMatch) {
    const floor = normalizeInsidersBuildFloor(minInsidersBuild) || DEFAULT_MIN_INSIDERS_BUILD;
    return insidersMatch[1] >= floor;
  }
  // Fail-open for unrecognized non-semver Insiders version schemes instead of comparing against Stable semver floor
  if (channel === 'insiders' && !/^(?:[2-9]|\d{2,})\.\d+/.test(raw)) {
    return true;
  }
  return semverSatisfiesMin(raw, minVer);
}

function evaluateHostAppCompatibility({
  channel = 'auto',
  channelVersions = null,
  activeChannels = [],
  fallbackVersion = null,
  minAntigravityVersion = null,
  minInsidersBuild = null
} = {}) {
  const normChannel = channel === 'stable' || channel === 'insiders' ? channel : 'auto';
  const versions = channelVersions && typeof channelVersions === 'object' ? channelVersions : {};
  const checkSingle = (ch, ver) => ({
    channel: ch,
    version: ver || null,
    compatible: isHostAppVersionCompatible(ver, minAntigravityVersion, minInsidersBuild, ch)
  });

  if (normChannel === 'stable' || normChannel === 'insiders') {
    const explicitVer = versions[normChannel] || null;
    if (explicitVer) return checkSingle(normChannel, explicitVer);
    const hasProbe = Object.prototype.hasOwnProperty.call(versions, normChannel);
    return checkSingle(normChannel, hasProbe ? null : fallbackVersion);
  }

  const installed = ['stable', 'insiders'].filter((ch) => Boolean(versions[ch]));
  if (installed.length === 0) {
    return checkSingle('auto', fallbackVersion);
  }
  const activeSet = new Set(Array.isArray(activeChannels) ? activeChannels : []);
  const running = installed.filter((ch) => activeSet.has(ch));
  const targetChannels = running.length > 0 ? running : installed;
  const checks = targetChannels.map((ch) => checkSingle(ch, versions[ch]));
  // Shared core/ must be safe for all targeted channels (all running channels, or all installed channels when idle)
  return checks.find((c) => !c.compatible) || checks[0];
}

function formatHostIncompatibleError(version, minAntigravityVersion, minInsidersBuild = null, targetVersion = null) {
  const raw = String(version || '').trim();
  const suffix = targetVersion ? ` for v${targetVersion}` : '';
  if (INSIDERS_TIMESTAMP_VER_RE.test(raw)) {
    const floor = normalizeInsidersBuildFloor(minInsidersBuild) || DEFAULT_MIN_INSIDERS_BUILD;
    return `Antigravity Insiders build >= ${floor} required${suffix} (current: ${raw})`;
  }
  return `Antigravity >= ${minAntigravityVersion} required${suffix} (current: ${raw || 'unknown'})`;
}

function resolveEffectiveUpdateChannel(targetDir) {
  const explicit = getArg('--channel', null);
  if (explicit === 'stable' || explicit === 'insiders' || explicit === 'auto') return explicit;
  try {
    const cfgPath = path.join(targetDir, 'user', 'config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, ''));
      if (cfg?.channel === 'stable' || cfg?.channel === 'insiders' || cfg?.channel === 'auto') {
        return cfg.channel;
      }
    }
  } catch {}
  return 'auto';
}

function buildDoctorUpdateSection(targetDir, env = null) {
  const manifest = readInstalledCoreManifest(targetDir);
  const current = manifest?.version ? String(manifest.version) : null;
  let updateCheckEnabled = true;
  const userCfgPath = path.join(targetDir, 'user', 'config.json');
  if (fs.existsSync(userCfgPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(userCfgPath, 'utf8').replace(/^\uFEFF/, ''));
      if (cfg?.modules && typeof cfg.modules.updateCheck === 'boolean') {
        updateCheckEnabled = cfg.modules.updateCheck;
      }
    } catch {}
  }
  const cache = readUpdateCheckCache(targetDir);
  const latest = cache?.latestVersion ? String(cache.latestVersion) : null;
  const dismissedVersion = cache?.dismissedVersion ? String(cache.dismissedVersion) : null;
  const minAntigravityVersion =
    typeof cache?.minAntigravityVersion === 'string' && cache.minAntigravityVersion.trim()
      ? cache.minAntigravityVersion.trim()
      : null;
  const minInsidersBuild = normalizeInsidersBuildFloor(cache?.minInsidersBuild);
  const minNodeVersion =
    typeof cache?.minNodeVersion === 'string' && cache.minNodeVersion.trim() ? cache.minNodeVersion.trim() : null;
  const hostEval = evaluateHostAppCompatibility({
    channel: env?.channel || resolveEffectiveUpdateChannel(targetDir),
    channelVersions: env?.channelVersions || null,
    activeChannels: Array.isArray(env?.runningProcesses) ? env.runningProcesses.map((p) => p.channel) : [],
    fallbackVersion: env?.appVersion || cache?.hostAppVersion || null,
    minAntigravityVersion,
    minInsidersBuild
  });
  const hostAppVersion = hostEval.version;
  const newer = Boolean(latest && current && isUpdateAvailableVersion(current, latest));
  const hostCompatible = hostEval.compatible;
  const nodeCompatible = !minNodeVersion || semverSatisfiesMin(process.versions.node, minNodeVersion);
  const available = Boolean(newer && hostCompatible && nodeCompatible);
  const dismissed = Boolean(available && dismissedVersion && dismissedVersion === latest);
  return {
    enabled: updateCheckEnabled,
    current,
    latest,
    available,
    incompatibleHost: Boolean(newer && !hostCompatible),
    incompatibleNode: Boolean(newer && !nodeCompatible),
    minAntigravityVersion,
    ...(minInsidersBuild ? { minInsidersBuild } : {}),
    minNodeVersion,
    hostAppVersion,
    dismissed,
    checkedAt: cache?.checkedAt || null,
    source: cache?.source || null,
    releaseUrl: cache?.releaseUrl || GITHUB_RELEASES_LATEST_URL,
    upgradeCommand: `node ${formatCliPathArg(path.join(targetDir, 'install.mjs'))} upgrade`
  };
}

function hasProcessProxyEnv() {
  return Boolean(
    process.env.HTTPS_PROXY ||
      process.env.https_proxy ||
      process.env.HTTP_PROXY ||
      process.env.http_proxy ||
      process.env.ALL_PROXY ||
      process.env.all_proxy
  );
}

function execFileAsync(bin, cmdArgs, { timeoutMs = 8000, maxBuffer = 512 * 1024, signal = null } = {}) {
  return new Promise((resolve) => {
    const opts = { encoding: 'utf8', maxBuffer, timeout: timeoutMs };
    if (signal) opts.signal = signal;
    execFile(bin, cmdArgs, opts, (err, stdout) => {
      const aborted = Boolean(
        signal?.aborted || (err && (err.name === 'AbortError' || err.code === 'ABORT_ERR'))
      );
      const code = err ? (typeof err.code === 'number' ? err.code : String(err.code || 'ERR')) : 0;
      if (err) resolve({ ok: false, aborted, code, error: err.message || String(err), stdout: String(stdout || '') });
      else resolve({ ok: true, aborted: false, code: 0, error: '', stdout: String(stdout || '') });
    });
  });
}

function combineAbortSignals(timeoutMs, externalSignal = null) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return externalSignal ? AbortSignal.any([timeoutSignal, externalSignal]) : timeoutSignal;
}

async function fetchTextWithProxyFallback(
  urlStr,
  { timeoutSec = 8, maxBytes = 256 * 1024, signal = null } = {}
) {
  if (signal?.aborted) return { ok: false, aborted: true, error: 'aborted' };
  const isLoopback = isLoopbackHttpUrl(urlStr);
  const hasEnvProxy = !isLoopback && hasProcessProxyEnv();

  let curlCode = null;
  let curlErrorMsg = '';
  try {
    const curlArgs = ['-fsSL', '--connect-timeout', '5', '--max-time', String(timeoutSec), '--max-filesize', String(maxBytes)];
    if (isLoopback) curlArgs.push('--noproxy', '*');
    curlArgs.push(urlStr);
    const cr = await execFileAsync('curl', curlArgs, {
      timeoutMs: (timeoutSec + 3) * 1000,
      maxBuffer: maxBytes + 64 * 1024,
      signal
    });
    if (cr.ok && typeof cr.stdout === 'string' && cr.stdout.trim()) {
      return { ok: true, text: cr.stdout, method: 'curl' };
    }
    if (cr.aborted || signal?.aborted) {
      return { ok: false, aborted: true, error: 'aborted' };
    }
    if (cr.code === 22) {
      return { ok: false, curlExitCode: 22, error: 'HTTP error (curl status 22)' };
    }
    curlCode = cr.code;
    curlErrorMsg = cr.error || (typeof cr.code === 'number' ? `curl failed with exit code ${cr.code}` : String(cr.code));
  } catch (e) {
    curlCode = e?.code || 'ERR';
    curlErrorMsg = String(e?.message || e);
  }

  if (hasEnvProxy && curlCode !== 'ENOENT') {
    return { ok: false, error: curlErrorMsg || `curl failed with exit code ${curlCode}` };
  }

  try {
    const res = await fetch(urlStr, {
      redirect: 'follow',
      signal: combineAbortSignals(timeoutSec * 1000, signal),
      headers: { Accept: 'application/json, text/plain;q=0.9, */*;q=0.8' }
    });
    if (!res.ok) {
      return { ok: false, httpStatus: res.status, error: `HTTP ${res.status}` };
    }
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      return { ok: false, error: 'response_too_large' };
    }
    return { ok: true, text, method: 'node-fetch' };
  } catch (err) {
    const aborted = Boolean(signal?.aborted || err?.name === 'AbortError');
    return { ok: false, ...(aborted ? { aborted: true } : {}), error: String(err?.message || err) };
  }
}

async function resolveGithubLatestTagFallback({
  timeoutSec = 8,
  signal = null,
  redirectUrlOverride = null,
  allowLoopbackOrigin = null
} = {}) {
  if (signal?.aborted) return { ok: false, aborted: true, error: 'aborted' };
  const targetLatestUrl = redirectUrlOverride || GITHUB_RELEASES_LATEST_URL;
  const isLoopback = isLoopbackHttpUrl(targetLatestUrl);
  const hasEnvProxy = !isLoopback && hasProcessProxyEnv();
  let headerTarget = '';
  let curlCode = null;
  try {
    const curlArgs = ['-sSI', '--connect-timeout', '5', '--max-time', String(timeoutSec)];
    if (isLoopback) curlArgs.push('--noproxy', '*');
    curlArgs.push(targetLatestUrl);
    const cr = await execFileAsync('curl', curlArgs, {
      timeoutMs: (timeoutSec + 3) * 1000,
      signal
    });
    if (cr.aborted || signal?.aborted) {
      return { ok: false, aborted: true, error: 'aborted' };
    }
    if (cr.ok && cr.stdout) {
      headerTarget = String(cr.stdout);
    }
    curlCode = cr.code;
  } catch (e) {
    curlCode = e?.code || 'ERR';
  }

  let match = String(headerTarget).match(/\/releases\/tag\/(v?\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?)/i);
  if (!match && (isLoopback || !hasEnvProxy || curlCode === 'ENOENT')) {
    try {
      const res = await fetch(targetLatestUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: combineAbortSignals(timeoutSec * 1000, signal)
      });
      headerTarget = res.headers?.get?.('location') || res.url || '';
      match = String(headerTarget).match(/\/releases\/tag\/(v?\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?)/i);
    } catch {}
  }

  if (!match) {
    return { ok: false, error: `Unable to resolve GitHub latest tag from ${targetLatestUrl}` };
  }
  const tag = match[1].startsWith('v') ? match[1] : `v${match[1]}`;
  const cleanVer = tag.replace(/^v/i, '');
  const baseRepoUrl = allowLoopbackOrigin ? `${allowLoopbackOrigin}/gh` : GITHUB_REPO_URL;
  return {
    ok: true,
    source: 'github-releases-redirect',
    manifest: {
      schemaVersion: 1,
      name: 'chuanban-antigravity-theme-patch',
      platform: 'darwin',
      channel: 'stable',
      version: cleanVer,
      releasedAt: null,
      minNodeVersion: '22.0.0',
      changelog: [],
      coreUpdateBundle: {
        filename: `core-update-v${cleanVer}.zip`,
        sha256: null,
        mirrors: [
          { id: 'github-release', url: `${baseRepoUrl}/releases/download/${tag}/core-update-v${cleanVer}.zip` },
          { id: 'github-release-full', url: `${baseRepoUrl}/releases/download/${tag}/chuanban-antigravity-theme-patch-v${cleanVer}.zip` }
        ]
      },
      fullReleaseUrl: `${GITHUB_REPO_URL}/releases/tag/${tag}`
    }
  };
}

function pickBestManifestResult(results) {
  let best = null;
  for (const item of results) {
    if (!item || !item.manifest || typeof item.manifest.version !== 'string') continue;
    if (!best) {
      best = item;
      continue;
    }
    const cmp = compareFullSemver(item.manifest.version, best.manifest.version);
    if (cmp > 0) {
      best = item;
    } else if (cmp === 0) {
      const tCur = Date.parse(item.manifest.releasedAt || '') || 0;
      const tBest = Date.parse(best.manifest.releasedAt || '') || 0;
      if (tCur > tBest) {
        best = item;
      }
    }
  }
  return best;
}

async function fetchRemoteUpdateMetadata({
  manifestUrlOverride = null,
  requestedVersion = null,
  preferredMirror = null,
  currentVersion = null,
  targetDir = null
} = {}) {
  const loopbackCfg = !manifestUrlOverride && !requestedVersion ? readActiveLoopbackUpdateTestConfig(targetDir) : null;
  const allowLoopbackOrigin = manifestUrlOverride && isLoopbackHttpUrl(manifestUrlOverride)
    ? new URL(manifestUrlOverride).origin
    : loopbackCfg?.origin || null;

  if (requestedVersion) {
    const m = String(requestedVersion).trim().match(/^v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?)$/i);
    if (!m) {
      return { ok: false, error: `Invalid --version "${requestedVersion}". Expected format like 6.1.3, v6.1.3, or 6.1.3-rc.1.` };
    }
    const cleanVer = m[1];
    const tag = `v${cleanVer}`;
    if (!manifestUrlOverride) {
      return {
        ok: true,
        allowLoopbackOrigin: null,
        source: 'explicit-version-tag',
        manifest: {
          schemaVersion: 1,
          name: 'chuanban-antigravity-theme-patch',
          platform: 'darwin',
          channel: 'stable',
          version: cleanVer,
          minNodeVersion: '22.0.0',
          changelog: [],
          coreUpdateBundle: {
            filename: `core-update-v${cleanVer}.zip`,
            sha256: null,
            mirrors: [
              { id: 'github-release', url: `${GITHUB_REPO_URL}/releases/download/${tag}/core-update-v${cleanVer}.zip` },
              { id: 'github-release-full', url: `${GITHUB_REPO_URL}/releases/download/${tag}/chuanban-antigravity-theme-patch-v${cleanVer}.zip` }
            ]
          },
          fullReleaseUrl: `${GITHUB_REPO_URL}/releases/tag/${tag}`
        }
      };
    }
  }

  const baseManifestMirrors = loopbackCfg
    ? [{ id: 'github-release', url: loopbackCfg.ghManifestUrl }]
    : UPDATE_MANIFEST_MIRRORS;

  const candidateMirrors = manifestUrlOverride
    ? [{ id: 'custom-manifest', url: manifestUrlOverride }]
    : resolveAssetMirrors({ mirrors: baseManifestMirrors, url: baseManifestMirrors[0].url }, { preferredMirror });

  const errors = [];
  if (manifestUrlOverride) {
    const m = candidateMirrors[0];
    if (!isAllowedUpdateUrl(m.url, { allowLoopbackOrigin })) {
      errors.push({ mirror: m.id, url: m.url, error: 'blocked_untrusted_manifest_url' });
      return { ok: false, errors, error: 'Failed to fetch update manifest from custom URL' };
    }
    const res = await fetchTextWithProxyFallback(withManifestCacheBust(m.url), { timeoutSec: 6, maxBytes: 256 * 1024 });
    if (!res.ok) {
      errors.push({ mirror: m.id, url: m.url, error: res.error || `HTTP ${res.httpStatus || 0}` });
      return { ok: false, errors, error: 'Failed to fetch update manifest from custom URL' };
    }
    try {
      const parsed = JSON.parse(String(res.text).replace(/^\uFEFF/, ''));
      if (parsed && typeof parsed === 'object' && typeof parsed.version === 'string' && parsed.coreUpdateBundle) {
        return { ok: true, allowLoopbackOrigin, source: m.id, manifest: parsed, errors };
      }
      errors.push({ mirror: m.id, url: m.url, error: 'invalid_manifest_schema' });
    } catch (parseErr) {
      errors.push({ mirror: m.id, url: m.url, error: `invalid_json: ${parseErr?.message || parseErr}` });
    }
    return { ok: false, errors, error: 'Failed to parse custom update manifest' };
  }

  const ac = new AbortController();
  const probeManifestMirror = async (m) => {
    if (!isAllowedUpdateUrl(m.url, { allowLoopbackOrigin })) {
      errors.push({ mirror: m.id, url: m.url, error: 'blocked_untrusted_manifest_url' });
      return null;
    }
    const res = await fetchTextWithProxyFallback(withManifestCacheBust(m.url), {
      timeoutSec: 6,
      maxBytes: 256 * 1024,
      signal: ac.signal
    });
    if (!res.ok) {
      if (!res.aborted) {
        errors.push({ mirror: m.id, url: m.url, error: res.error || `HTTP ${res.httpStatus || 0}` });
      }
      return null;
    }
    try {
      const parsed = JSON.parse(String(res.text).replace(/^\uFEFF/, ''));
      if (parsed && typeof parsed === 'object' && typeof parsed.version === 'string' && parsed.coreUpdateBundle) {
        return { ok: true, allowLoopbackOrigin, source: m.id, manifest: parsed };
      }
      errors.push({ mirror: m.id, url: m.url, error: 'invalid_manifest_schema' });
    } catch (parseErr) {
      errors.push({ mirror: m.id, url: m.url, error: `invalid_json: ${parseErr?.message || parseErr}` });
    }
    return null;
  };

  try {
    const collected = [];
    for (const m of candidateMirrors) {
      const res = await probeManifestMirror(m);
      if (res) {
        collected.push(res);
        if (!currentVersion || isUpdateAvailableVersion(currentVersion, res.manifest.version)) {
          break;
        }
      }
    }
    const winner = pickBestManifestResult(collected);
    if (winner) {
      return { ...winner, errors };
    }

    const ghFallback = await resolveGithubLatestTagFallback({
      timeoutSec: 6,
      redirectUrlOverride: loopbackCfg?.ghLatestRedirectUrl || null,
      allowLoopbackOrigin
    }).catch(() => null);
    if (ghFallback && ghFallback.ok) {
      return {
        ok: true,
        allowLoopbackOrigin,
        source: ghFallback.source,
        manifest: ghFallback.manifest,
        errors
      };
    }
    if (ghFallback && ghFallback.error && !ghFallback.aborted) {
      errors.push({ mirror: 'github-releases-redirect', error: ghFallback.error });
    }
    return { ok: false, errors, error: 'Failed to fetch update manifest from fork GitHub Releases' };
  } finally {
    ac.abort();
  }
}

function inspectZipEntriesSafe(zipPath) {
  const r = spawnSync('unzip', ['-Z1', zipPath], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
  if (r.status !== 0) return { ok: false, reason: 'zip_list_failed', error: (r.stderr || '').trim().slice(0, 240) };
  const entries = String(r.stdout || '').split(/\r?\n/).filter(Boolean);
  for (const entry of entries) {
    if (entry.includes('\0') || entry.startsWith('/') || entry.startsWith('\\') || /^[a-zA-Z]:/.test(entry)) {
      return { ok: false, reason: 'unsafe_zip_entry_path', entry };
    }
    const parts = entry.split(/[\\/]+/);
    if (parts.some((p) => p === '..')) {
      return { ok: false, reason: 'zip_slip_traversal_detected', entry };
    }
  }
  const meta = spawnSync('unzip', ['-Z', zipPath], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
  if (meta.status !== 0) return { ok: false, reason: 'zip_meta_list_failed', error: (meta.stderr || '').trim().slice(0, 240) };
  for (const line of String(meta.stdout || '').split(/\r?\n/)) {
    if (/^l[rwxstST-]{9}\s+/.test(line)) {
      return { ok: false, reason: 'symlink_entry_in_zip_blocked', entry: line.trim().slice(0, 240) };
    }
  }
  return { ok: true, count: entries.length };
}

function inspectExtractedTreeSafe(rootDir) {
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.lstatSync(full);
      if (st.isSymbolicLink()) {
        return { ok: false, reason: 'symlink_detected_in_archive', entry: path.relative(rootDir, full) };
      }
      if (st.isDirectory()) {
        const sub = walk(full);
        if (!sub.ok) return sub;
      }
    }
    return { ok: true };
  };
  try {
    if (!fs.existsSync(rootDir)) return { ok: false, reason: 'extracted_dir_missing' };
    return walk(rootDir);
  } catch (err) {
    return { ok: false, reason: 'extracted_tree_scan_error', error: String(err?.message || err) };
  }
}

function locateStagedBundleRoot(unpackedDir) {
  const isRoot = (dir) =>
    fs.existsSync(path.join(dir, 'install.mjs')) &&
    fs.existsSync(path.join(dir, 'core', 'manifest.json')) &&
    fs.existsSync(path.join(dir, 'core', 'daemon.mjs'));
  if (isRoot(unpackedDir)) return unpackedDir;
  for (const child of fs.readdirSync(unpackedDir, { withFileTypes: true })) {
    if (!child.isDirectory()) continue;
    const candidate = path.join(unpackedDir, child.name);
    if (isRoot(candidate)) return candidate;
  }
  return null;
}

function isUpgradeLockPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

function acquireUpgradeLock(targetDir) {
  const cacheDir = path.join(targetDir, '.cache');
  const lockPath = path.join(cacheDir, 'upgrade.lock');
  fs.mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(cacheDir, 0o700);
  } catch {}
  const startedAt = new Date().toISOString();
  const buildPayload = (phase) => `${JSON.stringify({ pid: process.pid, phase, startedAt })}\n`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(lockPath, 'wx', 0o600);
      try {
        fs.writeFileSync(fd, buildPayload('download'), 'utf8');
      } finally {
        fs.closeSync(fd);
      }
      try {
        fs.chmodSync(lockPath, 0o600);
      } catch {}
      let released = false;
      const setPhase = (nextPhase) => {
        if (released) return;
        const tmpLock = `${lockPath}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        try {
          writePrivateFileSync(tmpLock, buildPayload(nextPhase), 'utf8', 0o600);
          fs.renameSync(tmpLock, lockPath);
        } catch {
          try {
            if (fs.existsSync(tmpLock)) fs.unlinkSync(tmpLock);
          } catch {}
        }
      };
      const release = () => {
        if (released) return;
        released = true;
        try {
          if (!fs.existsSync(lockPath)) return;
          const raw = fs.readFileSync(lockPath, 'utf8');
          const parsed = JSON.parse(raw);
          if (Number(parsed?.pid) === process.pid) {
            fs.unlinkSync(lockPath);
          }
        } catch {}
      };
      return { ok: true, lockPath, setPhase, release };
    } catch (err) {
      if (!err || err.code !== 'EEXIST') {
        return { ok: false, error: `Failed to acquire upgrade lock: ${err?.message || err}` };
      }
      let holderPid = 0;
      let holderStartedAt = null;
      let stale = false;
      try {
        const st = fs.statSync(lockPath);
        const ageMs = Date.now() - st.mtimeMs;
        try {
          const parsed = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
          holderPid = Number(parsed?.pid) || 0;
          holderStartedAt = typeof parsed?.startedAt === 'string' ? parsed.startedAt : null;
        } catch {
          holderPid = 0;
        }
        if (holderPid > 0) {
          const alive = isUpgradeLockPidAlive(holderPid);
          stale = !alive || ageMs > 15 * 60 * 1000;
        } else {
          stale = ageMs > 10000;
        }
      } catch {
        stale = true;
      }
      if (!stale || attempt > 0) {
        return {
          ok: false,
          pid: holderPid || null,
          startedAt: holderStartedAt,
          error: holderPid
            ? `Another upgrade process is already running (PID ${holderPid})`
            : 'Another upgrade process is already running'
        };
      }
      try {
        fs.unlinkSync(lockPath);
      } catch {}
    }
  }
  return { ok: false, error: 'Another upgrade process is already running' };
}

async function runUpgrade() {
  const checkOnly = hasFlag('--check') || hasFlag('--dry-run');
  const force = hasFlag('--force');
  const requestedVersion = getArg('--version', null);
  const preferredMirror = getArg('--mirror', null);
  const manifestUrlOverride = getArg('--manifest-url', null);
  const defaultTarget = resolveGlobalInstallDir();
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const isCustomSandboxTarget =
    hasFlag('--target-dir') && !isSameTargetPath(targetDir, defaultTarget) && !hasFlag('--register-service');
  const shouldManageService =
    !isCustomSandboxTarget && !hasFlag('--no-service') && (hasFlag('--register-service') || hasInstalledLaunchAgent());

  const currentManifest = readInstalledCoreManifest(targetDir);
  if (!currentManifest || !currentManifest.version) {
    console.error(`[ERROR] No valid installation found at ${targetDir} (missing core/manifest.json). Run "node install.mjs install" first.`);
    process.exit(1);
  }
  const fromVersion = String(currentManifest.version);
  const preUpgradeManifestPath = path.join(targetDir, 'core', 'manifest.json');
  const preUpgradeManifestSha = fs.existsSync(preUpgradeManifestPath) ? sha256File(preUpgradeManifestPath) : null;
  const existingCache = readUpdateCheckCache(targetDir) || {};

  const remote = await fetchRemoteUpdateMetadata({
    manifestUrlOverride,
    requestedVersion,
    preferredMirror,
    currentVersion: fromVersion,
    targetDir
  });
  if (!remote.ok || !remote.manifest) {
    console.error(JSON.stringify({ ok: false, currentVersion: fromVersion, error: remote.error, errors: remote.errors || [] }, null, 2));
    process.exit(1);
  }

  const remoteManifest = remote.manifest;
  if (
    remoteManifest.name &&
    currentManifest.name &&
    String(remoteManifest.name).trim() !== String(currentManifest.name).trim()
  ) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          step: 'package_mismatch',
          expectedName: currentManifest.name,
          actualName: remoteManifest.name,
          error: `Remote update package name mismatch: expected "${currentManifest.name}", got "${remoteManifest.name}"`
        },
        null,
        2
      )
    );
    process.exit(1);
  }
  if (remoteManifest.platform && String(remoteManifest.platform).trim() !== 'darwin') {
    console.error(
      JSON.stringify(
        {
          ok: false,
          step: 'platform_mismatch',
          expectedPlatform: 'darwin',
          actualPlatform: remoteManifest.platform,
          error: `Remote update manifest platform mismatch: expected "darwin", got "${remoteManifest.platform}"`
        },
        null,
        2
      )
    );
    process.exit(1);
  }
  const toVersion = String(remoteManifest.version || '').replace(/^v/i, '');
  const MIN_HOT_UPGRADE_TARGET_VERSION = '6.0.7';
  if (requestedVersion && !semverSatisfiesMin(toVersion, MIN_HOT_UPGRADE_TARGET_VERSION) && !force) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          step: 'downgrade_unsupported',
          requestedVersion: toVersion,
          minSupportedTargetVersion: MIN_HOT_UPGRADE_TARGET_VERSION,
          error: `Target v${toVersion} predates two-phase hot upgrade (< v${MIN_HOT_UPGRADE_TARGET_VERSION}). Use "node install.mjs rollback" or full repository "install" instead.`
        },
        null,
        2
      )
    );
    process.exit(1);
  }
  const semverNewer = isUpdateAvailableVersion(fromVersion, toVersion);
  const requiredMinAgVersion =
    typeof remoteManifest.minAntigravityVersion === 'string' && remoteManifest.minAntigravityVersion.trim()
      ? remoteManifest.minAntigravityVersion.trim()
      : null;
  const requiredMinInsidersBuild = normalizeInsidersBuildFloor(remoteManifest.minInsidersBuild);
  const requiredMinNodeVersion =
    typeof remoteManifest.minNodeVersion === 'string' && remoteManifest.minNodeVersion.trim()
      ? remoteManifest.minNodeVersion.trim()
      : '22.0.0';

  const effectiveChannel = resolveEffectiveUpdateChannel(targetDir);
  const hostEnv = requiredMinAgVersion || !checkOnly ? await detectEnvironment(effectiveChannel) : null;
  const activeHostChannels = Array.isArray(hostEnv?.runningProcesses)
    ? hostEnv.runningProcesses.map((p) => p.channel)
    : [];
  const hostEval = evaluateHostAppCompatibility({
    channel: effectiveChannel,
    channelVersions: hostEnv?.channelVersions || null,
    activeChannels: activeHostChannels,
    fallbackVersion: hostEnv?.appVersion || null,
    minAntigravityVersion: requiredMinAgVersion,
    minInsidersBuild: requiredMinInsidersBuild
  });
  const hostAppVersion = hostEval.version;
  const hostVersionCompatible = hostEval.compatible;
  const nodeVersionCompatible = semverSatisfiesMin(process.versions.node, requiredMinNodeVersion);
  const incompatibleHost = Boolean(semverNewer && !hostVersionCompatible);
  const incompatibleNode = Boolean(semverNewer && !nodeVersionCompatible);
  const updateAvailable = Boolean(semverNewer && hostVersionCompatible && nodeVersionCompatible);

  const candidateReleaseUrl = remoteManifest.fullReleaseUrl || `${GITHUB_REPO_URL}/releases/tag/v${toVersion}`;
  const releaseUrl = isAllowedUpdateUrl(candidateReleaseUrl, { allowLoopbackOrigin: remote.allowLoopbackOrigin })
    ? candidateReleaseUrl
    : `${GITHUB_REPO_URL}/releases/tag/v${toVersion}`;

  const preUpgradeCacheSnapshot = {
    checkedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    source: remote.source,
    currentVersion: fromVersion,
    latestVersion: toVersion,
    updateAvailable,
    minAntigravityVersion: requiredMinAgVersion,
    ...(requiredMinInsidersBuild ? { minInsidersBuild: requiredMinInsidersBuild } : {}),
    minNodeVersion: requiredMinNodeVersion,
    hostAppVersion,
    incompatibleHost,
    incompatibleNode,
    dismissedVersion: checkOnly || !updateAvailable ? null : existingCache.dismissedVersion || null,
    changelog: Array.isArray(remoteManifest.changelog) ? remoteManifest.changelog : [],
    bundleBytes: Number(remoteManifest.coreUpdateBundle?.bytes || 0) || null,
    releaseUrl
  };
  writeUpdateCheckCache(targetDir, preUpgradeCacheSnapshot);

  if (checkOnly) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          checkOnly: true,
          targetDir,
          channel: effectiveChannel,
          currentVersion: fromVersion,
          latestVersion: toVersion,
          updateAvailable,
          incompatibleHost,
          incompatibleNode,
          hostAppVersion,
          minAntigravityVersion: requiredMinAgVersion,
          ...(requiredMinInsidersBuild ? { minInsidersBuild: requiredMinInsidersBuild } : {}),
          minNodeVersion: requiredMinNodeVersion,
          upgraded: false,
          source: remote.source,
          changelog: remoteManifest.changelog || [],
          releaseUrl
        },
        null,
        2
      )
    );
    return;
  }

  if ((semverNewer || requestedVersion || force) && !hostVersionCompatible && !force) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          step: 'antigravity_version',
          currentVersion: fromVersion,
          latestVersion: toVersion,
          hostAppVersion,
          minAntigravityVersion: requiredMinAgVersion,
          ...(requiredMinInsidersBuild ? { minInsidersBuild: requiredMinInsidersBuild } : {}),
          error: formatHostIncompatibleError(hostAppVersion, requiredMinAgVersion, requiredMinInsidersBuild, toVersion)
        },
        null,
        2
      )
    );
    process.exit(1);
  }

  if ((semverNewer || requestedVersion || force) && !nodeVersionCompatible && !force) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          step: 'node_version',
          currentVersion: fromVersion,
          latestVersion: toVersion,
          minNodeVersion: requiredMinNodeVersion,
          error: `Node.js >= ${requiredMinNodeVersion} required for v${toVersion} (current: ${process.versions.node})`
        },
        null,
        2
      )
    );
    process.exit(1);
  }

  if (!updateAvailable && !force && !requestedVersion) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          checkOnly: false,
          targetDir,
          currentVersion: fromVersion,
          latestVersion: toVersion,
          updateAvailable: false,
          hostAppVersion,
          minAntigravityVersion: requiredMinAgVersion,
          upgraded: false,
          source: remote.source,
          changelog: remoteManifest.changelog || [],
          releaseUrl
        },
        null,
        2
      )
    );
    return;
  }

  const candidateBundles = [];
  for (const b of [remoteManifest.coreUpdateBundle, remoteManifest.fullBundle]) {
    if (!b || !Array.isArray(b.mirrors) || b.mirrors.length === 0) continue;
    if (candidateBundles.some((x) => x.filename && b.filename && x.filename === b.filename)) continue;
    const trusted = b.mirrors.filter(
      (m) => m && m.url && isAllowedUpdateUrl(m.url, { allowLoopbackOrigin: remote.allowLoopbackOrigin })
    );
    if (trusted.length > 0) {
      candidateBundles.push({ spec: b, trustedMirrors: trusted });
    }
  }
  if (candidateBundles.length === 0) {
    const rawMirrors = [
      ...(remoteManifest.coreUpdateBundle?.mirrors || []),
      ...(remoteManifest.fullBundle?.mirrors || [])
    ];
    if (rawMirrors.length === 0) {
      console.error('[ERROR] Remote manifest has no downloadable update bundle mirrors.');
      process.exit(1);
    }
    console.error(
      JSON.stringify(
        {
          ok: false,
          error: 'No trusted update bundle URL matched fork GitHub Release allowlist',
          rejectedUrls: rawMirrors.map((m) => m?.url).filter(Boolean)
        },
        null,
        2
      )
    );
    process.exit(1);
  }

  const lock = acquireUpgradeLock(targetDir);
  if (!lock.ok) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          step: 'lock',
          error: lock.error,
          ...(lock.pid ? { holderPid: lock.pid } : {}),
          ...(lock.startedAt ? { holderStartedAt: lock.startedAt } : {})
        },
        null,
        2
      )
    );
    process.exit(1);
  }
  const releaseLockOnce = () => {
    lock.release();
  };
  process.once('exit', releaseLockOnce);

  const stagingRoot = path.join(targetDir, '.cache', 'staging', `upgrade-v${toVersion}-${process.pid}-${Date.now()}`);
  const unpackedDir = path.join(stagingRoot, 'unpacked');
  const cleanupStaging = () => {
    try {
      fs.rmSync(stagingRoot, { recursive: true, force: true });
    } catch {}
  };

  let backupInstallScriptPath = null;
  const restoreInstallScriptBackup = () => {
    if (backupInstallScriptPath && fs.existsSync(backupInstallScriptPath)) {
      try {
        fs.copyFileSync(backupInstallScriptPath, path.join(targetDir, 'install.mjs'));
        fs.chmodSync(path.join(targetDir, 'install.mjs'), 0o700);
      } catch {}
    }
  };

  const writeLastUpgradeResult = (payload) => {
    atomicWritePrivateJsonSync(path.join(targetDir, '.cache', 'last-upgrade-result.json'), payload);
  };

  const extractHandoffStderrSummary = (rawStderr) => {
    const text = String(rawStderr || '').trim();
    if (!text) return '';
    const lastBrace = text.lastIndexOf('}');
    if (lastBrace >= 0) {
      let openPos = text.lastIndexOf('\n{', lastBrace);
      openPos = openPos >= 0 ? openPos + 1 : text.startsWith('{') ? 0 : -1;
      if (openPos >= 0) {
        try {
          const parsed = JSON.parse(text.slice(openPos, lastBrace + 1));
          const jsonMsg =
            (typeof parsed?.error === 'string' && parsed.error.trim()) ||
            (typeof parsed?.reason === 'string' && parsed.reason.trim()) ||
            '';
          if (jsonMsg) return jsonMsg;
        } catch {}
      }
    }
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      if (/^(?:\[ERROR\]|[A-Za-z]*Error(?:\s*\[[A-Z0-9_]+\])?:)/.test(lines[i])) return lines[i];
    }
    for (let i = lines.length - 1; i >= 0; i--) {
      if (
        !/^at\s+/.test(lines[i]) &&
        !/^Node\.js\s+v\d/i.test(lines[i]) &&
        lines[i] !== '^' &&
        !/^[{}[\],]+$/.test(lines[i])
      ) {
        return lines[i];
      }
    }
    return lines[lines.length - 1] || '';
  };

  let handoffAttempted = false;
  let wrotePostUpgradeCache = false;
  const rollbackCoreAndInstallScriptIfModified = () => {
    restoreInstallScriptBackup();
    if (!handoffAttempted) return true;
    let rollbackOk = false;
    try {
      const postIntegrityNow = verifyCoreIntegrity(targetDir);
      const installedNow = readInstalledCoreManifest(targetDir)?.version || null;
      const postManifestSha = fs.existsSync(preUpgradeManifestPath) ? sha256File(preUpgradeManifestPath) : null;
      const coreWasModified =
        !postIntegrityNow.ok ||
        installedNow !== fromVersion ||
        (preUpgradeManifestSha && postManifestSha !== preUpgradeManifestSha);
      if (!coreWasModified) return true;
      const rbTarget = path.join(targetDir, 'install.mjs');
      const rbArgs = [rbTarget, 'rollback', '--target-dir', targetDir];
      if (!isCustomSandboxTarget) {
        rbArgs.push('--skip-service-restart');
        if (shouldManageService) rbArgs.push('--register-service');
      }
      const rbRes = spawnSync(process.execPath, rbArgs, { encoding: 'utf8' });
      rollbackOk = rbRes.status === 0;
    } catch {}
    return rollbackOk;
  };
  try {
    fs.mkdirSync(stagingRoot, { recursive: true, mode: 0o700 });
    try {
      fs.chmodSync(stagingRoot, 0o700);
    } catch {}
    const failPreHandoff = (step, errorMsg, extra = {}) => {
      writeLastUpgradeResult({
        ts: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        ok: false,
        fromVersion,
        attemptedVersion: toVersion,
        rolledBack: false,
        error: String(errorMsg || step).slice(0, 180)
      });
      cleanupStaging();
      releaseLockOnce();
      console.error(JSON.stringify({ ok: false, step, error: errorMsg, ...extra }, null, 2));
      process.exit(1);
    };

    let dlRes = null;
    const bundleFailures = [];
    for (let bIdx = 0; bIdx < candidateBundles.length; bIdx++) {
      const { spec: bundleSpec, trustedMirrors } = candidateBundles[bIdx];
      const downloadAssetSpec = {
        id: bIdx === 0 ? `core-update-v${toVersion}` : `full-bundle-v${toVersion}`,
        filename: bundleSpec.filename || `core-update-v${toVersion}.zip`,
        url: trustedMirrors[0].url,
        mirrors: trustedMirrors,
        kind: 'zip',
        minBytes: 32 * 1024,
        sha256: bundleSpec.sha256 || null,
        timeoutSec: 60
      };
      const curDl = await downloadFontAsset(downloadAssetSpec, stagingRoot, {
        force: true,
        preferredMirror
      });
      if (curDl.ok && curDl.filePath) {
        dlRes = curDl;
        break;
      }
      bundleFailures.push(curDl);
      if (bIdx + 1 < candidateBundles.length) {
        console.error(
          `[Upgrade] Primary bundle "${downloadAssetSpec.filename}" failed verification, falling back to verified full bundle...`
        );
      }
    }
    if (!dlRes || !dlRes.ok || !dlRes.filePath) {
      const lastFailure = bundleFailures[bundleFailures.length - 1] || {};
      const attemptReasons = (bundleFailures[0]?.attempts || lastFailure.attempts || [])
        .map((a) => `${a.mirror || 'mirror'}: ${a.reason || a.error || 'failed'}`)
        .join(', ');
      const dlErrMsg = attemptReasons
        ? `Failed to download verified update package (${attemptReasons})`
        : 'Failed to download verified update package';
      failPreHandoff('download', dlErrMsg, {
        details: bundleFailures.length === 1 ? bundleFailures[0] : bundleFailures
      });
    }

    const zipCheck = inspectZipEntriesSafe(dlRes.filePath);
    if (!zipCheck.ok) {
      failPreHandoff('zip_security_check', zipCheck.error || zipCheck.reason || 'Unsafe zip archive', zipCheck);
    }

    const extractRes = extractZipArchive(dlRes.filePath, unpackedDir);
    if (!extractRes.ok) {
      failPreHandoff('extract', extractRes.error || 'Failed to extract update archive', extractRes);
    }

    const treeCheck = inspectExtractedTreeSafe(unpackedDir);
    if (!treeCheck.ok) {
      failPreHandoff('extracted_tree_security_check', treeCheck.error || treeCheck.reason || 'Unsafe extracted tree', treeCheck);
    }

    const stagedRoot = locateStagedBundleRoot(unpackedDir);
    if (!stagedRoot) {
      failPreHandoff('locate_bundle', 'Extracted archive does not contain install.mjs + core/');
    }

    const stagedIntegrity = verifyCoreIntegrity(stagedRoot);
    const stagedManifest = readInstalledCoreManifest(stagedRoot);
    if (!stagedIntegrity.ok || !stagedManifest || !stagedManifest.name) {
      failPreHandoff('staged_integrity', 'Staged package failed core manifest SHA-256 verification', { stagedIntegrity });
    }
    if (String(stagedManifest.platform || '').trim() !== 'darwin') {
      failPreHandoff(
        'platform_mismatch',
        `Staged update package platform mismatch: expected "darwin", got "${stagedManifest.platform || 'unspecified'}"`,
        { expectedPlatform: 'darwin', actualPlatform: stagedManifest.platform || null }
      );
    }
    if (
      currentManifest.name &&
      String(stagedManifest.name).trim() !== String(currentManifest.name).trim()
    ) {
      failPreHandoff(
        'package_mismatch',
        `Staged update package name mismatch: expected "${currentManifest.name}", got "${stagedManifest.name}"`,
        { expectedName: currentManifest.name, actualName: stagedManifest.name }
      );
    }
    if (String(stagedManifest.version).replace(/^v/i, '') !== toVersion) {
      failPreHandoff(
        'version_mismatch',
        `Staged package version mismatch: expected "${toVersion}", got "${stagedManifest.version}"`,
        { expected: toVersion, actual: stagedManifest.version }
      );
    }
    if (!semverSatisfiesMin(process.versions.node, stagedManifest.minNodeVersion || '22.0.0') && !force) {
      cleanupStaging();
      console.error(
        JSON.stringify(
          {
            ok: false,
            step: 'node_version',
            error: `Node.js >= ${stagedManifest.minNodeVersion} required for v${toVersion} (current: ${process.versions.node})`
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    const stagedMinAgVersion =
      typeof stagedManifest.minAntigravityVersion === 'string' && stagedManifest.minAntigravityVersion.trim()
        ? stagedManifest.minAntigravityVersion.trim()
        : requiredMinAgVersion;
    const stagedMinInsidersBuild =
      normalizeInsidersBuildFloor(stagedManifest.minInsidersBuild) || requiredMinInsidersBuild;
    const stagedHostEval = evaluateHostAppCompatibility({
      channel: effectiveChannel,
      channelVersions: hostEnv?.channelVersions || null,
      activeChannels: activeHostChannels,
      fallbackVersion: hostAppVersion,
      minAntigravityVersion: stagedMinAgVersion,
      minInsidersBuild: stagedMinInsidersBuild
    });
    if (!stagedHostEval.compatible && !force) {
      cleanupStaging();
      console.error(
        JSON.stringify(
          {
            ok: false,
            step: 'antigravity_version',
            hostAppVersion: stagedHostEval.version,
            minAntigravityVersion: stagedMinAgVersion,
            ...(stagedMinInsidersBuild ? { minInsidersBuild: stagedMinInsidersBuild } : {}),
            error: formatHostIncompatibleError(
              stagedHostEval.version,
              stagedMinAgVersion,
              stagedMinInsidersBuild,
              toVersion
            )
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    let patchEnabledExpected = true;
    try {
      const userCfgPath = path.join(targetDir, 'user', 'config.json');
      if (fs.existsSync(userCfgPath)) {
        const userCfgBefore = JSON.parse(fs.readFileSync(userCfgPath, 'utf8'));
        patchEnabledExpected = userCfgBefore?.enabled !== false;
      }
    } catch {}

    let preUpgradeLiveReachable = false;
    if (!isCustomSandboxTarget) {
      const preEnv = hostEnv || (await detectEnvironment('auto'));
      const preLive = await inspectLiveWindow(preEnv);
      preUpgradeLiveReachable = Boolean(preLive.reachable);
    }

    const currentInstallScript = path.join(targetDir, 'install.mjs');
    if (fs.existsSync(currentInstallScript)) {
      const backupsDir = path.join(targetDir, 'backups');
      fs.mkdirSync(backupsDir, { recursive: true, mode: 0o700 });
      backupInstallScriptPath = path.join(backupsDir, 'install.mjs.prev');
      fs.copyFileSync(currentInstallScript, backupInstallScriptPath);
      try {
        fs.chmodSync(backupInstallScriptPath, 0o600);
      } catch {}
    }

    // 进入本地替换提交阶段：通知守护进程看门狗严禁中途 SIGKILL，同时挂起旧守护进程 2.5s sync 抢注
    lock.setPhase?.('commit');

    // 阶段 A（Bootstrap Handoff）：由暂存区新版 install.mjs 替换 core/ 并执行 --once 单次重注，暂不重启后台服务（防止提前杀死父守护进程）
    const handoffArgs = [path.join(stagedRoot, 'install.mjs'), 'install', '--target-dir', targetDir];
    if (!isCustomSandboxTarget) {
      if (shouldManageService) {
        handoffArgs.push('--register-service', '--skip-service-restart');
      } else {
        handoffArgs.push('--no-service');
      }
    }
    handoffAttempted = true;
    const handoffRes = spawnSync(process.execPath, handoffArgs, {
      cwd: stagedRoot,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024
    });

    // 阶段 B：校验磁盘 core/ SHA-256 与全部已打开实机宿主页真实注入版本号
    const postIntegrity = verifyCoreIntegrity(targetDir);
    let postLiveOk = true;
    let postLiveReport = null;
    let postLiveReason = null;
    if (!isCustomSandboxTarget && preUpgradeLiveReachable && handoffRes.status === 0 && postIntegrity.ok) {
      const postEnv = await detectEnvironment('auto');
      postLiveReport = await inspectLiveWindow(postEnv);
      if (!postLiveReport.reachable) {
        postLiveOk = false;
        postLiveReason = 'Live Antigravity CDP window became unreachable after staging';
      } else {
        const pagesToVerify =
          Array.isArray(postLiveReport.hostPages) && postLiveReport.hostPages.length > 0
            ? postLiveReport.hostPages
            : postLiveReport.state
              ? [{ targetId: postLiveReport.targetId, title: postLiveReport.title, state: postLiveReport.state }]
              : [];
        const escapedLiveTargetVer = toVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const exactLiveVerRe = new RegExp(`-v${escapedLiveTargetVer}(?:-en)?-(?:stable|insiders)-[0-9a-f]{8}(?:-disabled)?$`, 'i');
        for (const hp of pagesToVerify) {
          const liveVer = String(hp.state?.version || '');
          const hasTargetVer = exactLiveVerRe.test(liveVer);
          if (!hasTargetVer) {
            postLiveOk = false;
            postLiveReason = `Live window (${hp.targetId || 'page'}) runtime did not advance to v${toVersion} (reported: ${liveVer || 'none'})`;
            break;
          }
          if (patchEnabledExpected) {
            if (!hp.state?.hasStyle || liveVer.endsWith('-disabled')) {
              postLiveOk = false;
              postLiveReason = `Live window (${hp.targetId || 'page'}) missing active theme style after upgrade`;
              break;
            }
          } else if (!liveVer.endsWith('-disabled')) {
            postLiveOk = false;
            postLiveReason = `Expected disabled runtime marker for v${toVersion} on ${hp.targetId || 'page'} (got: ${liveVer})`;
            break;
          }
        }
      }
    }

    if (handoffRes.status !== 0 || !postIntegrity.ok || !postLiveOk) {
      writeUpdateCheckCache(targetDir, preUpgradeCacheSnapshot);
      wrotePostUpgradeCache = false;
      const rollbackOk = rollbackCoreAndInstallScriptIfModified();
      const handoffSpawnErr = handoffRes.error ? String(handoffRes.error.message || handoffRes.error) : '';
      const failSummary =
        postLiveReason ||
        (handoffRes.status !== 0 ? extractHandoffStderrSummary(handoffRes.stderr) : '') ||
        handoffSpawnErr ||
        (!postIntegrity.ok ? 'Post-install core integrity verification failed' : '') ||
        extractHandoffStderrSummary(handoffRes.stderr) ||
        `Handoff exited with code ${handoffRes.status}`;
      writeLastUpgradeResult({
        ts: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        ok: false,
        fromVersion,
        attemptedVersion: toVersion,
        rolledBack: rollbackOk,
        error: String(failSummary).slice(0, 180)
      });
      cleanupStaging();
      releaseLockOnce();
      console.error(
        JSON.stringify(
          {
            ok: false,
            upgraded: false,
            rolledBack: rollbackOk,
            fromVersion,
            attemptedVersion: toVersion,
            error: failSummary,
            handoffExitCode: handoffRes.status,
            postIntegrity,
            postLiveOk,
            postLiveReport,
            stderr: String(handoffRes.stderr || '').trim().slice(0, 600)
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    // 阶段 C：验收全部通过后先切锁至 service_handoff 放行新守护进程启动，落盘完成态缓存，按需重启 LaunchAgent 服务，最后释放升级锁
    lock.setPhase?.('service_handoff');
    const upgradedIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    writeUpdateCheckCache(targetDir, {
      checkedAt: upgradedIso,
      upgradedAt: upgradedIso,
      source: dlRes.mirror || remote.source,
      currentVersion: toVersion,
      latestVersion: toVersion,
      updateAvailable: false,
      minAntigravityVersion: stagedMinAgVersion || null,
      ...(stagedMinInsidersBuild ? { minInsidersBuild: stagedMinInsidersBuild } : {}),
      minNodeVersion: stagedManifest.minNodeVersion || requiredMinNodeVersion || null,
      hostAppVersion,
      incompatibleHost: false,
      incompatibleNode: false,
      dismissedVersion: null,
      changelog: Array.isArray(remoteManifest.changelog) ? remoteManifest.changelog : [],
      bundleBytes: dlRes.bytes,
      releaseUrl
    });
    wrotePostUpgradeCache = true;

    let serviceInfo = {
      skipped: true,
      reason: isCustomSandboxTarget ? 'custom-target-dir' : 'no-service-mode'
    };
    if (shouldManageService) {
      const wrapperDaemon = path.join(os.homedir(), '.gemini', 'antigravity', 'scripts', 'antigravity-font-daemon.mjs');
      serviceInfo = registerSystemService(wrapperDaemon, targetDir);
    }

    writeLastUpgradeResult({
      ts: upgradedIso,
      ok: true,
      fromVersion,
      toVersion,
      upgradedAt: upgradedIso
    });

    cleanupStaging();
    releaseLockOnce();
    console.log(
      JSON.stringify(
        {
          ok: true,
          upgraded: true,
          fromVersion,
          toVersion,
          targetDir,
          mirror: dlRes.mirror || remote.source,
          bundleBytes: dlRes.bytes,
          coreIntegrity: postIntegrity,
          serviceInfo,
          userPreserved: true,
          clientRestarted: false,
          ...(postLiveReport ? { liveWindow: postLiveReport } : {})
        },
        null,
        2
      )
    );
  } catch (err) {
    if (wrotePostUpgradeCache) {
      writeUpdateCheckCache(targetDir, preUpgradeCacheSnapshot);
    }
    const rolledBack = rollbackCoreAndInstallScriptIfModified();
    const errMsg = String(err?.message || err);
    writeLastUpgradeResult({
      ts: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      ok: false,
      fromVersion,
      attemptedVersion: toVersion,
      rolledBack,
      error: errMsg.slice(0, 180)
    });
    cleanupStaging();
    releaseLockOnce();
    console.error(JSON.stringify({ ok: false, rolledBack, error: errMsg }, null, 2));
    process.exit(1);
  }
}

function sha256FileChunked(filePath) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.allocUnsafe(256 * 1024);
  try {
    let bytesRead = 0;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(bytesRead === buf.length ? buf : buf.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function validateDownloadedBinary(filePath, { kind = 'font', minBytes = 1024, sha256 = null } = {}) {
  try {
    if (!fs.existsSync(filePath)) return { ok: false, reason: 'file_missing', bytes: 0 };
    const st = fs.statSync(filePath);
    const bytes = st.size;
    const fd = fs.openSync(filePath, 'r');
    const head = Buffer.alloc(Math.min(512, Math.max(0, bytes)));
    try {
      if (head.length > 0) fs.readSync(fd, head, 0, head.length, 0);
    } finally {
      fs.closeSync(fd);
    }
    const asciiPrefix = head.toString('utf8').trimStart().toLowerCase();
    if (asciiPrefix.startsWith('<!doctype') || asciiPrefix.startsWith('<html') || asciiPrefix.startsWith('<?xml')) {
      const isQuotaExceeded = /quota exceeded|too many users have viewed or downloaded/i.test(asciiPrefix);
      return {
        ok: false,
        reason: isQuotaExceeded ? 'quota_exceeded_html' : 'html_interstitial_or_quota_exceeded',
        bytes,
        circuitBreakMirror: true
      };
    }
    if (bytes < minBytes) {
      return { ok: false, reason: 'file_too_small', bytes, minBytes };
    }
    if (kind === 'zip') {
      const isZip = head.length >= 4 && head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
      if (!isZip) return { ok: false, reason: 'invalid_zip_magic', bytes };
    } else if (kind === 'font') {
      const tag = head.length >= 4 ? head.subarray(0, 4).toString('ascii') : '';
      const isTtf = head.length >= 4 && head[0] === 0x00 && head[1] === 0x01 && head[2] === 0x00 && head[3] === 0x00;
      const isValidFont = isTtf || tag === 'OTTO' || tag === 'true' || tag === 'ttcf';
      if (!isValidFont) return { ok: false, reason: 'invalid_font_magic', bytes };
    }
    if (sha256) {
      const actualSha = sha256FileChunked(filePath);
      if (actualSha.toLowerCase() !== String(sha256).toLowerCase()) {
        return {
          ok: false,
          reason: 'sha256_mismatch',
          bytes,
          expectedSha256: String(sha256).toLowerCase(),
          actualSha256: actualSha
        };
      }
      return { ok: true, bytes, sha256: actualSha };
    }
    return { ok: true, bytes };
  } catch (err) {
    return { ok: false, reason: 'validation_error', error: String(err?.message || err), bytes: 0 };
  }
}

function resolveAssetMirrors(asset, { preferredMirror = null, mirrorOrder = null } = {}) {
  const baseMirrors =
    Array.isArray(asset.mirrors) && asset.mirrors.length > 0
      ? asset.mirrors.map((m) => ({ id: m.id || 'default', url: m.url }))
      : [{ id: 'default', url: asset.url }];

  if (Array.isArray(mirrorOrder) && mirrorOrder.length > 0) {
    const ordered = [];
    const seen = new Set();
    for (const id of mirrorOrder) {
      const found = baseMirrors.find((m) => m.id === id);
      if (found && !seen.has(found.id)) {
        ordered.push(found);
        seen.add(found.id);
      }
    }
    for (const m of baseMirrors) {
      if (!seen.has(m.id)) {
        ordered.push(m);
        seen.add(m.id);
      }
    }
    return ordered;
  }

  if (preferredMirror) {
    const exact = baseMirrors.filter((m) => m.id === preferredMirror);
    if (exact.length > 0) {
      const rest = baseMirrors.filter((m) => m.id !== preferredMirror);
      return [...exact, ...rest];
    }
  }
  return baseMirrors;
}

function shouldCircuitBreakMirror(attempt) {
  if (!attempt) return false;
  if (attempt.circuitBreakMirror) return true;
  if (attempt.reason === 'quota_exceeded_html' || attempt.reason === 'html_interstitial_or_quota_exceeded') return true;
  if (attempt.reason === 'sha256_mismatch') return true;
  const httpStatus = Number(attempt.httpStatus || 0);
  if ([401, 403, 404, 410, 429, 451].includes(httpStatus)) return true;
  const errStr = String(attempt.error || '');
  if (/\b(403|404|410|429)\b/.test(errStr) && /requested URL returned error|status code/i.test(errStr)) return true;
  return false;
}

async function downloadFontAsset(
  asset,
  downloadDir,
  { force = false, preferredMirror = null, mirrorOrder = null } = {}
) {
  fs.mkdirSync(downloadDir, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(downloadDir, 0o700);
  } catch {}
  const finalPath = path.join(downloadDir, asset.filename);
  if (!force && fs.existsSync(finalPath)) {
    const cachedCheck = validateDownloadedBinary(finalPath, asset);
    if (cachedCheck.ok) {
      return {
        ok: true,
        id: asset.id,
        filename: asset.filename,
        filePath: finalPath,
        cached: true,
        bytes: cachedCheck.bytes,
        ...(cachedCheck.sha256 ? { sha256: cachedCheck.sha256 } : {}),
        method: 'cache'
      };
    }
  }

  const partPath = `${finalPath}.part-${process.pid}-${Date.now()}`;
  const cleanupPart = () => {
    try {
      if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
    } catch {}
  };
  const timeoutSec = asset.timeoutSec || 300;
  const mirrors = resolveAssetMirrors(asset, { preferredMirror, mirrorOrder });
  const attempts = [];

  for (const mirror of mirrors) {
    let mirrorCircuitBroken = false;
    const recordAttemptAndCheckBreak = (entry) => {
      const fullEntry = { mirror: mirror.id, url: mirror.url, ...entry };
      attempts.push(fullEntry);
      if (shouldCircuitBreakMirror(fullEntry)) {
        mirrorCircuitBroken = true;
        process.stderr.write(
          `[Fonts] Mirror "${mirror.id}" rejected ${asset.filename} (${fullEntry.reason || fullEntry.httpStatus || fullEntry.error || 'blocked'}), switching to next mirror...\n`
        );
      }
    };

    // Strategy 1: macOS 内置 curl（原生支持 HTTP_PROXY / HTTPS_PROXY / ALL_PROXY）
    try {
      const isLoopbackMirror = isLoopbackHttpUrl(mirror.url);
      const curlArgs = [
        '-fSL',
        '--retry',
        '1',
        '--retry-delay',
        '2',
        '--connect-timeout',
        '15',
        '--max-time',
        String(timeoutSec)
      ];
      if (isLoopbackMirror) curlArgs.push('--noproxy', '*');
      curlArgs.push('-o', partPath, mirror.url);
      const r = spawnSync('curl', curlArgs, {
        stdio: ['ignore', 'ignore', 'pipe'],
        encoding: 'utf8',
        timeout: (timeoutSec + 15) * 1000
      });
      if (r.status === 0 && !r.error) {
        const chk = validateDownloadedBinary(partPath, asset);
        if (chk.ok) {
          fs.renameSync(partPath, finalPath);
          return {
            ok: true,
            id: asset.id,
            filename: asset.filename,
            filePath: finalPath,
            cached: false,
            bytes: chk.bytes,
            ...(chk.sha256 ? { sha256: chk.sha256 } : {}),
            mirror: mirror.id,
            url: mirror.url,
            method: 'curl',
            ...(attempts.length > 0 ? { failoverAttempts: attempts } : {})
          };
        }
        recordAttemptAndCheckBreak({ method: 'curl', ok: false, ...chk });
      } else {
        recordAttemptAndCheckBreak({
          method: 'curl',
          ok: false,
          status: r.status,
          error: String(r.error?.message || r.stderr || '').trim().slice(0, 240)
        });
      }
    } catch (err) {
      recordAttemptAndCheckBreak({ method: 'curl', ok: false, error: String(err?.message || err).slice(0, 240) });
    }
    cleanupPart();
    if (mirrorCircuitBroken) continue;

    // Strategy 2: Node 22+ 原生 fetch 流式下载兜底
    try {
      const res = await fetch(mirror.url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutSec * 1000)
      });
      if (!res.ok || !res.body) {
        recordAttemptAndCheckBreak({ method: 'node-fetch', ok: false, httpStatus: res.status });
      } else {
        await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(partPath, { mode: 0o600 }));
        const chk = validateDownloadedBinary(partPath, asset);
        if (chk.ok) {
          fs.renameSync(partPath, finalPath);
          return {
            ok: true,
            id: asset.id,
            filename: asset.filename,
            filePath: finalPath,
            cached: false,
            bytes: chk.bytes,
            ...(chk.sha256 ? { sha256: chk.sha256 } : {}),
            mirror: mirror.id,
            url: mirror.url,
            method: 'node-fetch',
            ...(attempts.length > 0 ? { failoverAttempts: attempts } : {})
          };
        }
        recordAttemptAndCheckBreak({ method: 'node-fetch', ok: false, ...chk });
      }
    } catch (err) {
      recordAttemptAndCheckBreak({ method: 'node-fetch', ok: false, error: String(err?.message || err).slice(0, 240) });
    }
    cleanupPart();
  }

  return {
    ok: false,
    id: asset.id,
    filename: asset.filename,
    url: mirrors[0]?.url || asset.url,
    mirrors: mirrors.map((m) => ({ id: m.id, url: m.url })),
    manualUrl: asset.viewUrl || mirrors[0]?.url || GOOGLE_DRIVE_URL,
    attempts
  };
}

function extractZipArchive(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true, mode: 0o700 });
  const uz = spawnSync('unzip', ['-oq', zipPath, '-d', destDir], { encoding: 'utf8', timeout: 120000 });
  if (uz.status === 0 && !uz.error) return { ok: true, method: 'unzip' };
  const dt = spawnSync('ditto', ['-xk', zipPath, destDir], { encoding: 'utf8', timeout: 120000 });
  if (dt.status === 0 && !dt.error) return { ok: true, method: 'ditto' };
  return {
    ok: false,
    error: String(uz.stderr || dt.stderr || uz.error?.message || 'Failed to extract zip archive').trim().slice(0, 240)
  };
}

function selectMissingFontAssets(env, { includeAll = false, useSuperTtc = false } = {}) {
  const assets = [];
  if (includeAll || !env.hasAnthropicSerifFont || !env.hasAnthropicSerifRegular) {
    if (includeAll || !env.hasAnthropicSerifFont || (!env.hasAnthropicSerifRegular && env.hasAnthropicSerifBold)) {
      assets.push(FONT_DOWNLOAD_CATALOG.anthropicSerifRegular);
    }
  }
  if (includeAll || !env.hasAnthropicSerifFont || !env.hasAnthropicSerifBold) {
    if (includeAll || !env.hasAnthropicSerifFont || (env.hasAnthropicSerifRegular && !env.hasAnthropicSerifBold)) {
      assets.push(FONT_DOWNLOAD_CATALOG.anthropicSerifBold);
    }
  }
  if (includeAll || !env.hasAnthropicMonoFont) {
    assets.push(FONT_DOWNLOAD_CATALOG.anthropicMonoRegular);
  }
  if (includeAll || !env.hasSarasaFont) {
    assets.push(useSuperTtc ? FONT_DOWNLOAD_CATALOG.sarasaSuperTtc : FONT_DOWNLOAD_CATALOG.sarasaSplitScZip);
  }
  return assets;
}

async function downloadFontsBatch({
  downloadDir,
  includeAll = false,
  force = false,
  useSuperTtc = false,
  preferredMirror = null,
  mirrorOrder = null
} = {}) {
  const env = await detectEnvironment('auto');
  const assets = selectMissingFontAssets(env, { includeAll, useSuperTtc });
  const targetDownloadDir = path.resolve(downloadDir || path.join(os.tmpdir(), 'chuanban-ag-fonts-cache'));
  fs.mkdirSync(targetDownloadDir, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(targetDownloadDir, 0o700);
  } catch {}
  const results = [];
  for (const asset of assets) {
    process.stderr.write(`[Fonts] Downloading ${asset.filename} ...\n`);
    const r = await downloadFontAsset(asset, targetDownloadDir, { force, preferredMirror, mirrorOrder });
    results.push(r);
  }
  const failed = results.filter((r) => !r.ok);
  return {
    ok: failed.length === 0,
    downloadDir: targetDownloadDir,
    requestedCount: assets.length,
    downloadedCount: results.filter((r) => r.ok && !r.cached).length,
    cachedCount: results.filter((r) => r.ok && r.cached).length,
    failedCount: failed.length,
    results,
    manualFallbackHint:
      failed.length > 0
        ? `Automatic download failed for ${failed.map((f) => f.filename).join(', ')} (likely terminal network/proxy restriction). In Mainland China (no proxy / slow download), open the Feishu domestic mirror page in browser: ${FEISHU_FONT_MIRROR_URL} (landing page: ${FEISHU_LANDING_URL}) and download the font files to one folder; or use Cloudflare R2 (${R2_SARASA_SPLIT_URL}), GitHub Release (${GITHUB_SARASA_SPLIT_URL}), or Google Drive (${GOOGLE_DRIVE_URL}). Then run: node install.mjs install-fonts --from "<downloaded-folder-or-zip>"`
        : null
  };
}

function parseMirrorOrderArg() {
  const raw = getArg('--mirror-order', null);
  if (!raw) return null;
  const list = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length > 0 ? list : null;
}

async function runDownloadFontsCmd() {
  const downloadDir = getArg('--dir', path.join(os.tmpdir(), 'chuanban-ag-fonts-cache'));
  const includeAll = hasFlag('--all');
  const force = hasFlag('--force');
  const useSuperTtc = hasFlag('--super-ttc');
  const preferredMirror = getArg('--mirror', null);
  const mirrorOrder = parseMirrorOrderArg();
  const summary = await downloadFontsBatch({
    downloadDir,
    includeAll,
    force,
    useSuperTtc,
    preferredMirror,
    mirrorOrder
  });
  console.log(JSON.stringify(summary, null, 2));
  if (!summary.ok) process.exitCode = 1;
}

async function runInstallFonts() {
  const autoDownload = hasFlag('--auto-download');
  const fromArg = getArg('--from', null);

  if (!autoDownload && !fromArg) {
    console.error(
      'Usage:\n  node install.mjs install-fonts --auto-download [--dir <cache-dir>] [--all] [--force] [--super-ttc] [--mirror <id>] [--mirror-order <csv>]\n  node install.mjs install-fonts --from <font-folder-or-zip-path>'
    );
    process.exit(1);
  }
  if (fromArg && !fs.existsSync(fromArg)) {
    console.error(`[ERROR] --from path does not exist: ${fromArg}`);
    process.exit(1);
  }

  let downloadSummary = null;
  const sourceInputs = [];
  if (fromArg) sourceInputs.push(path.resolve(fromArg));
  if (autoDownload) {
    downloadSummary = await downloadFontsBatch({
      downloadDir: getArg('--dir', null),
      includeAll: hasFlag('--all'),
      force: hasFlag('--force'),
      useSuperTtc: hasFlag('--super-ttc'),
      preferredMirror: getArg('--mirror', null),
      mirrorOrder: parseMirrorOrderArg()
    });
    if (downloadSummary.requestedCount > 0) {
      for (const r of downloadSummary.results) {
        if (r.ok && r.filePath && fs.existsSync(r.filePath)) {
          sourceInputs.push(r.filePath);
        }
      }
    }
    if (downloadSummary.requestedCount === 0 && sourceInputs.length === 0) {
      const postEnv = await detectEnvironment('auto');
      console.log(
        JSON.stringify(
          {
            ok: true,
            alreadyInstalled: true,
            platform: 'darwin',
            downloadSummary,
            postCheck: buildFontReport(postEnv)
          },
          null,
          2
        )
      );
      return;
    }
  }

  const home = os.homedir();
  const destDir = path.join(home, 'Library', 'Fonts');

  fs.mkdirSync(destDir, { recursive: true });
  const installed = [];
  const skipped = [];
  const extractedArchives = [];
  const archiveExtractErrors = [];
  const tempExtractDirs = [];
  const fontFileQueue = [];
  const seenSourceFiles = new Set();

  const collectFontsFromDir = (dir, depth = 0, ignoreSymlinks = false) => {
    for (const entry of fs.readdirSync(dir)) {
      if (entry === '.' || entry === '..' || entry.includes('/') || entry.includes('\\')) continue;
      const full = path.join(dir, entry);
      let st;
      try {
        st = ignoreSymlinks ? fs.lstatSync(full) : fs.statSync(full);
      } catch {
        continue;
      }
      if (ignoreSymlinks && st.isSymbolicLink()) continue;
      if (st.isDirectory()) {
        if (entry === '__MACOSX') continue;
        collectFontsFromDir(full, depth + 1, ignoreSymlinks);
      } else if (/\.(ttf|otf|ttc)$/i.test(entry)) {
        const key = canonicalPath(full).toLowerCase();
        if (!seenSourceFiles.has(key)) {
          seenSourceFiles.add(key);
          fontFileQueue.push({ full, entry });
        }
      } else if (depth <= 2 && /\.zip$/i.test(entry) && /sarasa|anthropic|font/i.test(entry)) {
        const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-font-zip-'));
        try {
          fs.chmodSync(stageDir, 0o700);
        } catch {}
        tempExtractDirs.push(stageDir);
        const ex = extractZipArchive(full, stageDir);
        if (ex.ok) {
          extractedArchives.push({ archive: full, method: ex.method });
          collectFontsFromDir(stageDir, depth + 1, true);
        } else {
          archiveExtractErrors.push({ archive: full, error: ex.error });
        }
      }
    }
  };

  try {
    for (const src of sourceInputs) {
      const st = fs.statSync(src);
      if (st.isFile()) {
        if (/\.zip$/i.test(src)) {
          const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-font-zip-'));
          try {
            fs.chmodSync(stageDir, 0o700);
          } catch {}
          tempExtractDirs.push(stageDir);
          const ex = extractZipArchive(src, stageDir);
          if (ex.ok) {
            extractedArchives.push({ archive: src, method: ex.method });
            collectFontsFromDir(stageDir, 0, true);
          } else {
            archiveExtractErrors.push({ archive: src, error: ex.error });
          }
        } else if (/\.(ttf|otf|ttc)$/i.test(src)) {
          const key = canonicalPath(src).toLowerCase();
          if (!seenSourceFiles.has(key)) {
            seenSourceFiles.add(key);
            fontFileQueue.push({ full: src, entry: path.basename(src) });
          }
        }
      } else if (st.isDirectory()) {
        collectFontsFromDir(src, 0, false);
      }
    }

    const seenDestPaths = new Set();
    for (const { full, entry } of fontFileQueue) {
      const destPath = path.join(destDir, entry);
      const destKey = canonicalPath(destPath).toLowerCase();
      if (seenDestPaths.has(destKey)) continue;
      seenDestPaths.add(destKey);
      if (isSameTargetPath(full, destPath)) {
        skipped.push(destPath);
      } else {
        fs.copyFileSync(full, destPath);
        installed.push(destPath);
      }
    }
  } finally {
    for (const d of tempExtractDirs) {
      try {
        fs.rmSync(d, { recursive: true, force: true });
      } catch {}
    }
  }

  const allTargetFontPaths = Array.from(new Set([...installed, ...skipped]));
  const postEnv = await detectEnvironment('auto');
  const postCheck = buildFontReport(postEnv);

  const noFontsFound = allTargetFontPaths.length === 0;
  const downloadFailed = Boolean(downloadSummary && !downloadSummary.ok);
  const ok = !noFontsFound && !downloadFailed;
  const failureReason = downloadFailed
    ? 'font_download_failed'
    : noFontsFound
    ? 'no_font_files_found'
    : null;

  console.log(
    JSON.stringify(
      {
        ok,
        ...(failureReason ? { reason: failureReason } : {}),
        platform: 'darwin',
        destDir,
        installedCount: installed.length,
        skippedCount: skipped.length,
        ...(extractedArchives.length > 0 ? { extractedArchives } : {}),
        ...(archiveExtractErrors.length > 0 ? { archiveExtractErrors } : {}),
        ...(downloadSummary ? { downloadSummary } : {}),
        installed,
        skipped,
        postCheck
      },
      null,
      2
    )
  );
  if (!ok) {
    process.exitCode = 1;
  }
}

async function runUninstall() {
  const home = os.homedir();
  const defaultTarget = resolveGlobalInstallDir();
  const targetDir = path.resolve(getArg('--target-dir', resolveDefaultTargetDir()));
  const isCustomSandboxTarget =
    hasFlag('--target-dir') && !isSameTargetPath(targetDir, defaultTarget) && !hasFlag('--register-service');
  const userConfigPath = path.join(targetDir, 'user', 'config.json');
  const realDaemon = path.join(targetDir, 'core', 'daemon.mjs');

  if (isCustomSandboxTarget) {
    const localCacheDir = path.join(targetDir, '.cache');
    try {
      if (fs.existsSync(localCacheDir)) fs.rmSync(localCacheDir, { recursive: true, force: true });
    } catch {}
    console.log(`[Uninstall] Cleaned custom sandbox target (${targetDir}); global daemon and services were left untouched.`);
    return;
  }

  // 1. 先移除 macOS LaunchAgent 开机自启服务（防止 KeepAlive 自动拉起），再彻底终止残留后台守护进程，消除与 --once 还原注入的并发竞态
  removeSystemService();
  stopRunningDaemonProcesses();
  removeCdpLaunchers();
  removeBundledOfficialPlugins();
  rollbackHostContextUsageIndicatorDefault(targetDir);
  try {
    const cacheDir = path.join(targetDir, '.cache');
    if (fs.existsSync(cacheDir)) fs.rmSync(cacheDir, { recursive: true, force: true });
  } catch {}

  // 2. 在无后台守护进程干扰的纯净状态下，向打开的窗口发送一次禁用还原载荷，即时卸载样式并恢复英文原貌
  if (fs.existsSync(userConfigPath) && fs.existsSync(realDaemon)) {
    try {
      const origRaw = fs.readFileSync(userConfigPath, 'utf8');
      const cfg = JSON.parse(origRaw.replace(/^\uFEFF/, ''));
      cfg.enabled = false;
      writePrivateFileSync(userConfigPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8', 0o600);
      spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', realDaemon, '--once'], {
        stdio: 'ignore'
      });
      writePrivateFileSync(userConfigPath, origRaw, 'utf8', 0o600);
    } catch {}
  }
  console.log('[Uninstall] Stopped daemon, removed LaunchAgent, CDP launchers & bundled official plugins, and unloaded live styles. User config in ~/.gemini/antigravity/theme-patch/user/ is preserved.');
}

function assertMacOS() {
  if (process.platform !== 'darwin') {
    console.error(`[ERROR] This project only supports macOS (darwin). Current platform: ${process.platform}`);
    process.exit(1);
  }
}

// ============================================================================
// 4. 路由分发
// ============================================================================
switch (subcommand) {
  case 'build-manifest': {
    const m = buildManifest(__dirname);
    console.log('Built core/manifest.json:', m.version, 'files:', Object.keys(m.files).length);
    break;
  }
  case 'pack': {
    const packed = buildDistZip(__dirname, { updateBundleOnly: hasFlag('--update-bundle') });
    console.log(
      'Packed & verified dist archive:',
      packed.zipPath,
      `| core-update: ${packed.updateZipPath} (${packed.updateBytes}B)`,
      `| latest.json: ${packed.latestJsonPath}`,
      `(verified ${packed.filesVerified} core files)`
    );
    break;
  }
  case 'doctor':
    assertMacOS();
    await runDoctor();
    break;
  case 'token-analytics':
    assertMacOS();
    await runTokenAnalyticsStandalone();
    break;
  case 'install':
    assertMacOS();
    await runInstall();
    break;
  case 'upgrade':
    assertMacOS();
    await runUpgrade();
    break;
  case 'relaunch':
    assertMacOS();
    await runRelaunch();
    break;
  case 'download-fonts':
    assertMacOS();
    await runDownloadFontsCmd();
    break;
  case 'install-fonts':
    assertMacOS();
    await runInstallFonts();
    break;
  case 'verify':
    assertMacOS();
    await runVerify();
    break;
  case 'rollback':
    assertMacOS();
    await runRollback();
    break;
  case 'uninstall':
    assertMacOS();
    await runUninstall();
    break;
  default:
    console.log(`Usage (macOS only):
  node install.mjs install         [--channel auto|stable|insiders] [--preset native|morandi|absolutely|meadow|claude-desktop-purewhite|vintage-deep] [--dark-preset onyx|claude-warm|forest-night] [--sync-user] [--with-launcher] [--no-service] [--no-auto-relaunch]
  node install.mjs upgrade         [--check] [--channel auto|stable|insiders] [--dry-run] [--version <vX.Y.Z>] [--force] [--manifest-url <url>]
  node install.mjs relaunch        [--channel auto|stable|insiders] [--force]
  node install.mjs download-fonts  [--dir <download-dir>] [--all] [--force] [--super-ttc] [--mirror <cloudflare-r2|github-release|google-drive>] [--mirror-order <csv>]
  node install.mjs install-fonts   --auto-download [--dir <download-dir>] [--all] [--force] [--super-ttc] [--mirror <cloudflare-r2|github-release|google-drive>] [--mirror-order <csv>]
  node install.mjs install-fonts   --from <font-folder-or-zip-path>
  node install.mjs doctor          [--channel auto|stable|insiders]
  node install.mjs token-analytics [--port <port>] [--no-open]
  node install.mjs verify          [--safe-mode] [--channel auto|stable|insiders]
  node install.mjs rollback
  node install.mjs uninstall
  node install.mjs build-manifest
  node install.mjs pack            [--update-bundle]`);
    break;
}
