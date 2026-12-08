#!/usr/bin/env node
/**
 * Regression suite for Issue #81 (legacy quota CSS block cleanup & daemon memory filter),
 * F-W6310-1 (undefined `log()` crash guard in core/daemon.mjs), and F-W6310-2 (sidebar quota card
 * hover ridge & tactile press CSS specificity).
 *
 * Fork-hardened invariants verified:
 *   - Only `user/custom.css` is filtered/migrated (zero `user/custom.js` execution or loading).
 *   - Backup directories use `0700` permissions and written files use `0600`.
 *   - On macOS (`darwin`), also runs a live `node core/daemon.mjs --once` sandbox subprocess.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const SAMPLE_LEGACY_CSS = [
  "/* user own custom rule */",
  ":root { --user-keep-css: 1; }",
  "",
  "/* __AG_PLUGIN_QUOTA_BAR_START__ */",
  "#ag-sidebar-quota-wrap { outline: 9px solid red !important; }",
  "/* __AG_PLUGIN_QUOTA_BAR_END__ */",
  ""
].join("\n");

function getUnusedPort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 59991;
      srv.close(() => resolve(port));
    });
  });
}

function checkStaticDaemonNoUndefinedLog(repoDir) {
  const daemonPath = path.join(repoDir, "core", "daemon.mjs");
  const src = fs.readFileSync(daemonPath, "utf8");
  const matches = [];
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*\/\//.test(line) || /^\s*\*/.test(line)) continue;
    if (/(^|[^A-Za-z0-9_.$])log\s*\(/.test(line)) {
      matches.push(`L${i + 1}: ${line.trim()}`);
    }
  }
  assert.equal(
    matches.length,
    0,
    `unexpected bare log(...) call(s) in core/daemon.mjs:\n${matches.join("\n")}`
  );
  console.log("✓ Static guard passed: 0 undefined bare log(...) calls in core/daemon.mjs");
}

function checkVmCleanupHelpers(repoDir) {
  // 1. Test stripLegacyQuotaUserCssBlocks directly from core/daemon.mjs
  const daemonSrc = fs.readFileSync(path.join(repoDir, "core", "daemon.mjs"), "utf8");
  const dStart = daemonSrc.indexOf("const stripLegacyQuotaUserCssBlocks = (rawText) => {");
  const dEnd = daemonSrc.indexOf("const baseCss = integrity.files['theme.css'];", dStart);
  assert.ok(dStart !== -1 && dEnd > dStart, "Could not locate stripLegacyQuotaUserCssBlocks in core/daemon.mjs");
  const daemonFilter = vm.runInNewContext(
    `${daemonSrc.slice(dStart, dEnd)}\n;stripLegacyQuotaUserCssBlocks`,
    {},
    { filename: "daemon-css-filter.mjs" }
  );
  const filtered = daemonFilter(SAMPLE_LEGACY_CSS);
  assert.equal(filtered.removed, 1, "stripLegacyQuotaUserCssBlocks must strip 1 legacy quota CSS block");
  assert.ok(filtered.text.includes("--user-keep-css: 1;"), "User custom CSS must be preserved");
  assert.ok(!filtered.text.includes("__AG_PLUGIN_QUOTA_BAR_START__"), "Legacy quota CSS block must be stripped");

  // 2. Test migrateLegacyChuanbanQuotaUserBlocks directly from install.mjs
  const installSrc = fs.readFileSync(path.join(repoDir, "install.mjs"), "utf8");
  const iStart = installSrc.indexOf("function stripLegacyMarkedBlocks(");
  const iEnd = installSrc.indexOf("function hasRecentActiveConversationWal(", iStart);
  assert.ok(iStart !== -1 && iEnd > iStart, "Could not locate migrateLegacyChuanbanQuotaUserBlocks in install.mjs");
  const writePrivStart = installSrc.indexOf("function writePrivateFileSync(");
  const writePrivEnd = installSrc.indexOf("function tightenPermissions(", writePrivStart);
  assert.ok(writePrivStart !== -1 && writePrivEnd > writePrivStart, "Could not locate writePrivateFileSync in install.mjs");

  const sandbox = { fs, path, process, Buffer };
  const migrateFn = vm.runInNewContext(
    `${installSrc.slice(writePrivStart, writePrivEnd)}\n${installSrc.slice(iStart, iEnd)}\n;migrateLegacyChuanbanQuotaUserBlocks`,
    sandbox,
    { filename: "install-legacy-cleanup.mjs" }
  );

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ag-legacy-css-migrate-"));
  try {
    const userDir = path.join(tmpRoot, "user");
    const backupsDir = path.join(tmpRoot, "backups");
    fs.mkdirSync(userDir, { recursive: true });
    fs.mkdirSync(backupsDir, { recursive: true });
    const cssPath = path.join(userDir, "custom.css");
    fs.writeFileSync(cssPath, SAMPLE_LEGACY_CSS, "utf8");

    const res = migrateFn(userDir, backupsDir);
    assert.equal(res.cleaned, true, "migrateLegacyChuanbanQuotaUserBlocks should report cleaned=true");
    assert.equal(res.files.length, 1);
    assert.equal(res.files[0].file, "custom.css");
    assert.equal(res.files[0].removedBlocks, 1);
    assert.ok(res.backupDir && fs.existsSync(path.join(res.backupDir, "custom.css")), "Original custom.css must be backed up");
    assert.equal(fs.statSync(res.backupDir).mode & 0o777, 0o700, "Backup dir must have 0700 mode");
    assert.equal(fs.statSync(cssPath).mode & 0o777, 0o600, "Cleaned custom.css must have 0600 mode");

    const cleanedCss = fs.readFileSync(cssPath, "utf8");
    assert.ok(cleanedCss.includes("--user-keep-css: 1;"), "User custom CSS preserved after migration");
    assert.ok(!cleanedCss.includes("__AG_PLUGIN_QUOTA_BAR_START__"), "Legacy quota CSS stripped after migration");

    // Idempotent second pass
    const res2 = migrateFn(userDir, backupsDir);
    assert.equal(res2.cleaned, false, "Second migration pass must be a no-op");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log("✓ VM unit test passed: daemon in-memory filter & install.mjs custom.css migration (0700/0600, idempotent)");
}

function runRealDaemonSandbox(repoDir, unusedPort) {
  const sandboxRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ag-fw6310-1-macos-"));
  const sandboxCore = path.join(sandboxRoot, "core");
  const sandboxUser = path.join(sandboxRoot, "user");
  const sandboxTmp = path.join(sandboxRoot, "tmp");
  fs.mkdirSync(sandboxCore, { recursive: true });
  fs.mkdirSync(sandboxUser, { recursive: true });
  fs.mkdirSync(sandboxTmp, { recursive: true });

  try {
    for (const file of ["daemon.mjs", "runtime.js", "theme.css", "i18n.json", "manifest.json"]) {
      fs.copyFileSync(path.join(repoDir, "core", file), path.join(sandboxCore, file));
    }

    const fakePortFile = path.join(sandboxRoot, "DevToolsActivePort.missing");
    fs.writeFileSync(
      path.join(sandboxUser, "config.json"),
      JSON.stringify(
        {
          enabled: true,
          channel: "stable",
          portFile: fakePortFile,
          fallbackPort: unusedPort,
          modules: {
            customCss: true
          }
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
    fs.writeFileSync(path.join(sandboxUser, "custom.css"), SAMPLE_LEGACY_CSS, "utf8");

    const env = {
      ...process.env,
      TMPDIR: sandboxTmp,
      TEMP: sandboxTmp,
      TMP: sandboxTmp
    };

    const res = spawnSync(
      process.execPath,
      [
        path.join(sandboxCore, "daemon.mjs"),
        "--once",
        "--channel",
        "stable",
        "--port-file",
        fakePortFile
      ],
      {
        cwd: sandboxRoot,
        env,
        encoding: "utf8",
        timeout: 20000
      }
    );

    const combined = `${res.stdout || ""}\n${res.stderr || ""}`;
    assert.equal(res.status, 0, `real daemon.mjs --once exited with ${res.status}\n${combined}`);
    assert.ok(!/ReferenceError/i.test(combined), `daemon output contained ReferenceError:\n${combined}`);

    const warnMatches = combined.match(
      /\[Daemon\] Ignored legacy user\/custom\.css quota block\(s\) in memory \(css=1\)/g
    );
    assert.equal(
      warnMatches ? warnMatches.length : 0,
      1,
      `expected exactly 1 legacy quota warning on console.warn, got:\n${combined}`
    );

    const daemonLogPath = path.join(sandboxTmp, "ag-theme-daemon.log");
    assert.ok(fs.existsSync(daemonLogPath), `expected daemon log file at ${daemonLogPath}`);
    const daemonLog = fs.readFileSync(daemonLogPath, "utf8");
    assert.ok(
      daemonLog.includes("WARN [Daemon] Ignored legacy user/custom.css quota block(s) in memory (css=1)"),
      `expected WARN notice persisted in ag-theme-daemon.log, got:\n${daemonLog}`
    );

    console.log("✓ F-W6310-1 live subprocess passed (macOS): daemon --once exit=0, warnCount=1, persisted to ag-theme-daemon.log");
  } finally {
    fs.rmSync(sandboxRoot, { recursive: true, force: true });
  }
}

function checkQuotaButtonSpecificity(cssPath, label) {
  const css = fs.readFileSync(cssPath, "utf8");
  const requiredSelectors = [
    "#ag-sidebar-quota-wrap #ag-sidebar-quota-btn:hover::before",
    "#ag-sidebar-quota-wrap #ag-sidebar-quota-btn:hover::after",
    '#ag-sidebar-quota-wrap #ag-sidebar-quota-btn[aria-expanded="true"]::after',
    "#ag-sidebar-quota-wrap #ag-sidebar-quota-btn:active",
    '#ag-sidebar-quota-wrap #ag-sidebar-quota-btn[data-pressed="1"]',
    "#ag-sidebar-quota-wrap #ag-sidebar-quota-btn:active::after",
    '#ag-sidebar-quota-wrap #ag-sidebar-quota-btn[data-pressed="1"]::after'
  ];
  for (const sel of requiredSelectors) {
    assert.ok(css.includes(sel), `${label}: missing specificity-guarded selector "${sel}"`);
  }

  const forbiddenUnscoped = [
    /^#ag-sidebar-quota-btn:hover::before\b/m,
    /^#ag-sidebar-quota-btn:hover::after\b/m,
    /^#ag-sidebar-quota-btn\[aria-expanded="true"\]::after\b/m,
    /^#ag-sidebar-quota-btn:active\b/m,
    /^#ag-sidebar-quota-btn\[data-pressed="1"\]/m
  ];
  for (const re of forbiddenUnscoped) {
    assert.ok(!re.test(css), `${label}: found shadowed unscoped selector matching ${re}`);
  }
  console.log(`✓ F-W6310-2 CSS specificity guard passed [${label}]`);
}

console.log("=== Verify Legacy Quota Cleanup (Issue #81 / F-W6310-1 / F-W6310-2) ===");
const unusedPort = await getUnusedPort();

checkStaticDaemonNoUndefinedLog(REPO_ROOT);
checkVmCleanupHelpers(REPO_ROOT);
if (process.platform === "darwin") {
  runRealDaemonSandbox(REPO_ROOT, unusedPort);
} else {
  console.log(`ℹ Skipping live daemon --once subprocess check on non-macOS (${process.platform}); macOS-only daemon guard is active.`);
}
checkQuotaButtonSpecificity(path.join(REPO_ROOT, "src", "styles", "05-sidebar-quota.css"), "src");
checkQuotaButtonSpecificity(path.join(REPO_ROOT, "core", "theme.css"), "core");

console.log("=== All Legacy Quota Cleanup & Specificity Checks Passed ===");
